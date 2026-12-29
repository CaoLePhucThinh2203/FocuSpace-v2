import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { app, db, makeUser, resetData } from "./setup/db";

const MIN = 60_000;
/** Một phiên Focus kết thúc cách đây `agoMin` phút. */
function focus(sessionId: string, agoMin: number, plannedMin = 25, over: Record<string, unknown> = {}) {
  const end = Date.now() - agoMin * MIN;
  return {
    id: randomUUID(), sessionId, mode: "focus", plannedSec: plannedMin * 60,
    startedAt: new Date(end - plannedMin * MIN).toISOString(), endedAt: new Date(end).toISOString(), outcome: "completed", ...over,
  };
}
const batch = (sid: string, pomodoros: unknown[]) => ({
  clientId: "cl-" + sid.slice(0, 8),
  sessions: [{ id: sid, startedAt: new Date(Date.now() - 300 * MIN).toISOString(), endedAt: null, setupMs: null, interactionCount: 0, visited: ["study"], sleepTimerSet: false, sleepTimerCompleted: false }],
  pomodoros, errors: [],
});
const send = (b: object, auth?: string) => {
  const r = request(app).post("/api/v1/telemetry/batch");
  return (auth ? r.set("Authorization", auth) : r).send(b).expect(202);
};
const wallet = async (auth: string) => (await request(app).get("/api/v1/me/wallet").set("Authorization", auth).expect(200)).body;
const buy = (auth: string, code: string) => request(app).post("/api/v1/me/items").set("Authorization", auth).send({ code });
const give = (userId: string, amount: number) =>
  db.coinEntry.create({ data: { userId, amount, reason: "focus", refId: randomUUID(), occurredAt: new Date(Date.now() - 3 * 864e5) } });

describe("Cửa hàng coin (Tính năng N) — integration", () => {
  beforeEach(resetData);

  it("AC-13.1 Focus 25 phút hoàn thành được 25 coin; gửi trùng lô không cộng thêm", async () => {
    const { auth } = await makeUser();
    const b = batch(randomUUID(), []); const sid = b.sessions[0].id;
    b.pomodoros = [focus(sid, 1)];
    await send(b, auth); await send(b, auth);
    expect(await wallet(auth)).toEqual({ balance: 25, owned: [] });
  });

  it("access token hết hạn giữa phiên: vẫn cộng cho chủ phiên sử dụng", async () => {
    const { auth } = await makeUser();
    const sid = randomUUID();
    await send(batch(sid, []), auth);
    await send(batch(sid, [focus(sid, 0)]));   // không kèm token
    expect((await wallet(auth)).balance).toBe(25);
  });

  it("không cộng: phiên nghỉ, bỏ dở, dưới 10 phút, chưa đủ giờ, ở tương lai, quá 7 ngày, khách", async () => {
    const { auth } = await makeUser();
    const sid = randomUUID();
    await send(batch(sid, [
      focus(sid, 1, 25, { mode: "break" }), focus(sid, 40, 25, { outcome: "abandoned" }), focus(sid, 80, 9),
      focus(sid, 120, 25, { startedAt: new Date(Date.now() - 121 * MIN).toISOString() }), focus(sid, -60), focus(sid, 8 * 24 * 60),
    ]), auth);
    const guest = randomUUID();
    await send(batch(guest, [focus(guest, 1)]));
    expect((await wallet(auth)).balance).toBe(0);
    expect(await db.coinEntry.count()).toBe(0);
  });

  it("tạm dừng lâu: chỉ tính thời lượng đã đặt", async () => {
    const { auth } = await makeUser();
    const sid = randomUUID();
    await send(batch(sid, [focus(sid, 1, 25, { startedAt: new Date(Date.now() - 200 * MIN).toISOString() })]), auth);
    expect((await wallet(auth)).balance).toBe(25);
  });

  it("hai phiên chồng giờ nhau chỉ cộng một", async () => {
    const { auth } = await makeUser();
    const sid = randomUUID();
    await send(batch(sid, [focus(sid, 10), focus(sid, 1)]), auth);
    expect((await wallet(auth)).balance).toBe(25);
  });

  it("tối đa 240 coin mỗi ngày", async () => {
    const { user, auth } = await makeUser();
    const sid = randomUUID();
    const f = focus(sid, 0);
    await db.coinEntry.create({ data: { userId: user.id, amount: 230, reason: "focus", refId: randomUUID(), occurredAt: new Date(f.endedAt) } });
    await send(batch(sid, [f]), auth);
    expect((await wallet(auth)).balance).toBe(240);
  });

  it("AC-13.2 mua Tivi: trừ 150 coin, có trong danh sách đã mua; mua lại trả 409", async () => {
    const { user, auth } = await makeUser();
    await give(user.id, 200);
    const r = await buy(auth, "tv");
    expect(r.status).toBe(201);
    expect(r.body).toEqual({ balance: 50, owned: ["tv"] });
    const again = await buy(auth, "tv");
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("ALREADY_OWNED");
    expect((await wallet(auth)).balance).toBe(50);
  });

  it("AC-13.3 thiếu coin trả 409 NOT_ENOUGH_COINS, không trừ gì", async () => {
    const { user, auth } = await makeUser();
    await give(user.id, 149);
    const r = await buy(auth, "tv");
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("NOT_ENOUGH_COINS");
    expect(await wallet(auth)).toEqual({ balance: 149, owned: [] });
  });

  it("bấm mua nhiều lần cùng lúc: chỉ một lần thành công, số dư không âm", async () => {
    const { user, auth } = await makeUser();
    await give(user.id, 300);
    const rs = await Promise.all(["tv", "tv", "fan", "vinyl", "catsit"].map((c) => buy(auth, c)));
    const spent = (await wallet(auth)).balance;
    expect(spent).toBeGreaterThanOrEqual(0);
    expect(rs.filter((r) => r.status === 201).length).toBe((await wallet(auth)).owned.length);
    expect(await db.coinEntry.count({ where: { refId: "tv" } })).toBeLessThanOrEqual(1);
  });

  it("đồ miễn phí 409, mã lạ 404, chưa đăng nhập 401", async () => {
    const { auth } = await makeUser();
    expect((await buy(auth, "cat")).body.error.code).toBe("ALREADY_OWNED");
    expect((await buy(auth, "khong-co")).status).toBe(404);
    expect((await request(app).get("/api/v1/me/wallet")).status).toBe(401);
    expect((await request(app).post("/api/v1/me/items").send({ code: "tv" })).status).toBe(401);
  });

  it("BR-16 tài khoản có trước cửa hàng được giữ 8 đồ (câu INSERT trong migration)", async () => {
    const { auth } = await makeUser();
    const sql = readFileSync(new URL("../prisma/migrations/20261229090000_shop/migration.sql", import.meta.url), "utf8");
    await db.$executeRawUnsafe(sql.slice(sql.indexOf('INSERT INTO "user_items"')));
    expect((await wallet(auth)).owned).toEqual(["cactus", "catbed", "catsit", "fan", "frame", "musicbox", "tv", "vinyl"]);
  });

  it("xóa tài khoản thì xóa cả ví và đồ đã mua", async () => {
    const { user, auth } = await makeUser();
    await give(user.id, 200); await buy(auth, "tv");
    await db.user.delete({ where: { id: user.id } });
    expect([await db.coinEntry.count(), await db.userItem.count()]).toEqual([0, 0]);
  });
});
