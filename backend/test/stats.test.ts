import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app, db, makeUser, resetData } from "./setup/db";

describe("GET /me/stats (L9, UC.10) — integration", () => {
  beforeEach(resetData);

  const MIN = 60_000, DAY = 864e5;
  async function seedStats(userId: string) {
    const now = Date.now();
    const sid = randomUUID(), old = randomUUID();
    await db.usageSession.create({ data: { id: sid, clientId: "cl-s", userId, startedAt: new Date(now - 2 * 60 * MIN), interactionCount: 3, visitedStudy: true, visitedBed: false, visitedOut: false, sleepTimerSet: false, sleepTimerCompleted: false } });
    await db.usageSession.create({ data: { id: old, clientId: "cl-s", userId, startedAt: new Date(now - 40 * DAY), interactionCount: 1, visitedStudy: true, visitedBed: false, visitedOut: false, sleepTimerSet: false, sleepTimerCompleted: false } });
    const pom = (usageSessionId: string, mode: string, start: number, mins: number, outcome: string) =>
      db.pomodoroSession.create({ data: { id: randomUUID(), usageSessionId, mode, plannedSec: mins * 60, startedAt: new Date(start), endedAt: new Date(start + mins * MIN), outcome } });
    await pom(sid, "focus", now - 100 * MIN, 25, "completed");
    await pom(sid, "focus", now - 70 * MIN, 25, "completed");
    await pom(sid, "break", now - 45 * MIN, 5, "completed");     // nghỉ không tính phút tập trung
    await pom(sid, "focus", now - 30 * MIN, 10, "reset");
    await pom(old, "focus", now - 40 * DAY, 25, "completed");    // ngoài 7 và 30 ngày
  }

  it("7 ngày: đúng phút tập trung, số Focus hoàn thành, tỷ lệ, số phiên; daily đủ 7 ngày kể cả 0 (AC-10.1)", async () => {
    const { user, auth } = await makeUser("tk@example.com");
    await seedStats(user.id);
    const r = await request(app).get("/api/v1/me/stats?range=7d&tz=Asia/Ho_Chi_Minh").set("Authorization", auth);
    expect(r.status).toBe(200);
    expect(r.body.totals).toEqual({ focusMinutes: 60, pomodoroCompleted: 2, pomodoroStarted: 3, completionRate: 0.67, sessions: 1 });
    expect(r.body.daily).toHaveLength(7);
    expect(r.body.daily.reduce((a: number, d: { focusMinutes: number }) => a + d.focusMinutes, 0)).toBe(60);
    expect(r.body.recent.map((p: { mode: string; outcome: string }) => `${p.mode}:${p.outcome}`)).toEqual(["focus:reset", "break:completed", "focus:completed", "focus:completed"]);
  });

  it("30 ngày và Tất cả theo đúng khoảng (AC-10.2)", async () => {
    const { user, auth } = await makeUser("tk2@example.com");
    await seedStats(user.id);
    const m30 = await request(app).get("/api/v1/me/stats?range=30d").set("Authorization", auth);
    expect(m30.body.totals.pomodoroCompleted).toBe(2);
    expect(m30.body.daily).toHaveLength(30);
    const all = await request(app).get("/api/v1/me/stats?range=all").set("Authorization", auth);
    expect(all.body.totals).toMatchObject({ focusMinutes: 85, pomodoroCompleted: 3, sessions: 2 });
  });

  it("chỉ thấy số liệu của chính mình (BR-11); chưa đăng nhập 401; múi giờ sai 400", async () => {
    const a = await makeUser("a@example.com");
    const b = await makeUser("b@example.com");
    await seedStats(a.user.id);
    const rb = await request(app).get("/api/v1/me/stats?range=all").set("Authorization", b.auth);
    expect(rb.body.totals).toMatchObject({ focusMinutes: 0, pomodoroCompleted: 0, sessions: 0 });
    expect((await request(app).get("/api/v1/me/stats")).status).toBe(401);
    expect((await request(app).get("/api/v1/me/stats?tz=Sao/Hoa").set("Authorization", a.auth)).status).toBe(400);
  });
});
