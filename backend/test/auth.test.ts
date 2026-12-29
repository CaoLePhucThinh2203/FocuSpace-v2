import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { flatToV4 } from "@focuspace/shared";
import { app, db, makeUser, PASSWORD, refreshCookie, resetData } from "./setup/db";

const login = (email: string, password = PASSWORD) => request(app).post("/api/v1/auth/login").send({ email, password });
const refresh = (rt?: string) => {
  const r = request(app).post("/api/v1/auth/refresh");
  return rt ? r.set("Cookie", `fs_rt=${rt}`) : r;
};

describe("Auth, /me (L2, L7–L8) — integration", () => {
  beforeEach(resetData);

  it("register 201 + cookie fs_rt httpOnly; email trùng (không phân biệt hoa thường) trả 409 EMAIL_TAKEN", async () => {
    const r = await request(app).post("/api/v1/auth/register").send({ email: "Linh@Example.com", password: "12345678", displayName: "Linh" });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ expiresIn: 900, user: { email: "linh@example.com", displayName: "Linh" } });
    expect(typeof r.body.accessToken).toBe("string");
    const cookie = ([] as string[]).concat(r.headers["set-cookie"] ?? []).find((c) => c.startsWith("fs_rt="))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    const dup = await request(app).post("/api/v1/auth/register").send({ email: "LINH@example.com", password: "12345678", displayName: "Khác" });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("register mật khẩu 7 ký tự trả 400 (BR-08)", async () => {
    const r = await request(app).post("/api/v1/auth/register").send({ email: "a@example.com", password: "1234567", displayName: "A" });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("login sai trả 401 INVALID_CREDENTIALS (AC-08.4); đúng thì 200 và ghi lần đăng nhập cuối", async () => {
    const { user } = await makeUser("sai@example.com");
    const bad = await login("sai@example.com", "khong-dung-123");
    expect(bad.status).toBe(401);
    expect(bad.body.error).toEqual({ code: "INVALID_CREDENTIALS", message: "Email hoặc mật khẩu không đúng." });
    const ok = await login("sai@example.com");
    expect(ok.status).toBe(200);
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).lastLoginAt).not.toBeNull();
  });

  it("login lần 11 trong 15 phút trả 429 RATE_LIMITED (AC-08.3, BR-09)", async () => {
    await makeUser("gioihan@example.com");
    for (let i = 0; i < 10; i++) expect((await login("gioihan@example.com", "sai-" + i + "xxxx")).status).toBe(401);
    const r = await login("gioihan@example.com");
    expect(r.status).toBe(429);
    expect(r.body.error).toEqual({ code: "RATE_LIMITED", message: "Bạn thử quá nhiều lần. Vui lòng đợi rồi thử lại." });
  });

  it("refresh xoay vòng; dùng lại token cũ thì thu hồi cả family", async () => {
    await makeUser("xoay@example.com");
    const rt1 = refreshCookie((await login("xoay@example.com")).headers["set-cookie"])!;
    const r2 = await refresh(rt1);
    expect(r2.status).toBe(200);
    const rt2 = refreshCookie(r2.headers["set-cookie"])!;
    expect(rt2).not.toBe(rt1);
    const reuse = await refresh(rt1);
    expect(reuse.status).toBe(401);
    expect(reuse.body.error.code).toBe("INVALID_REFRESH_TOKEN");
    expect((await refresh(rt2)).status).toBe(401);   // cả chuỗi đã bị thu hồi
  });

  it("refresh không có cookie trả 401", async () => {
    expect((await refresh()).status).toBe(401);
  });

  it("logout 204, xóa cookie; refresh token đó không dùng lại được", async () => {
    await makeUser("ra@example.com");
    const rt = refreshCookie((await login("ra@example.com")).headers["set-cookie"])!;
    const out = await request(app).post("/api/v1/auth/logout").set("Cookie", `fs_rt=${rt}`);
    expect(out.status).toBe(204);
    expect(String(out.headers["set-cookie"])).toMatch(/fs_rt=;/);
    expect((await refresh(rt)).status).toBe(401);
  });

  it("GET /me trả thông tin; PATCH /me tên rỗng hoặc > 40 ký tự trả 400, tên hợp lệ thì đổi (AC-11.1)", async () => {
    const { auth } = await makeUser("me@example.com");
    expect((await request(app).get("/api/v1/me").set("Authorization", auth)).body).toMatchObject({ email: "me@example.com", displayName: "Linh" });
    expect((await request(app).patch("/api/v1/me").set("Authorization", auth).send({ displayName: "   " })).status).toBe(400);
    expect((await request(app).patch("/api/v1/me").set("Authorization", auth).send({ displayName: "x".repeat(41) })).status).toBe(400);
    const ok = await request(app).patch("/api/v1/me").set("Authorization", auth).send({ displayName: "Linh Mới" });
    expect(ok.status).toBe(200);
    expect(ok.body.displayName).toBe("Linh Mới");
  });

  it("DELETE /me sai mật khẩu 401; đúng thì xóa cascade, usage_sessions.user_id = NULL (AC-11.3)", async () => {
    const { user, auth } = await makeUser("xoa@example.com");
    await db.roomStateRow.create({ data: { userId: user.id, schemaVer: 4, data: flatToV4({}) as object, revision: 1, updatedFrom: "dev", updatedAt: new Date() } });
    const sid = randomUUID();
    await db.usageSession.create({ data: { id: sid, clientId: "cl-x", userId: user.id, startedAt: new Date(), interactionCount: 0, visitedStudy: true, visitedBed: false, visitedOut: false, sleepTimerSet: false, sleepTimerCompleted: false } });
    const bad = await request(app).delete("/api/v1/me").set("Authorization", auth).send({ password: "khong-dung-123" });
    expect(bad.status).toBe(401);
    expect(bad.body.error.message).toBe("Mật khẩu không đúng.");
    expect((await request(app).delete("/api/v1/me").set("Authorization", auth).send({ password: PASSWORD })).status).toBe(204);
    expect(await db.user.count()).toBe(0);
    expect(await db.roomStateRow.count()).toBe(0);
    expect((await db.usageSession.findUniqueOrThrow({ where: { id: sid } })).userId).toBeNull();
  });
});
