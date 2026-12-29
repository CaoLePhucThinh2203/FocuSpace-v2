import { z } from "zod";
import type { Db } from "../../lib/prisma";
import { congCoin, type FocusRun } from "../shop/coinService";

/** Lô số liệu POST /telemetry/batch (API 4.11): schema kiểm tra đầu vào, kiểu Batch suy ra từ đây. */
export const batchSchema = z.object({
  clientId: z.string().min(1).max(64),
  sessions: z.array(z.object({
    id: z.string().uuid(), startedAt: z.string().datetime(), endedAt: z.string().datetime().nullish(),
    setupMs: z.number().int().min(0).nullish(), interactionCount: z.number().int().min(0),
    visited: z.array(z.enum(["study", "bed", "out"])), sleepTimerSet: z.boolean(), sleepTimerCompleted: z.boolean(),
  })).max(50),
  pomodoros: z.array(z.object({
    id: z.string().uuid(), sessionId: z.string().uuid(), mode: z.enum(["focus", "break"]), plannedSec: z.number().int().positive(),
    startedAt: z.string().datetime(), endedAt: z.string().datetime().nullish(), outcome: z.enum(["completed", "reset", "abandoned"]),
  })).max(200),
  errors: z.array(z.object({
    sessionId: z.string().uuid(), kind: z.enum(["audio_context_create", "audio_context_resume", "storage_write"]),
    message: z.string().max(500).nullish(), occurredAt: z.string().datetime(),
  })).max(100),
});

export type Batch = z.infer<typeof batchSchema>;

/** TelemetryService (Class C3): nhận lô số liệu, upsert theo id nên gửi trùng không nhân đôi (API 4.11). */
export function telemetryService(db: Db) {
  return {
    async nhanLo(b: Batch, userId?: string) {
      await db.$transaction(async (tx) => {
        for (const s of b.sessions) {
          const data = {
            clientId: b.clientId, startedAt: new Date(s.startedAt), endedAt: s.endedAt ? new Date(s.endedAt) : null,
            setupMs: s.setupMs ?? null, interactionCount: s.interactionCount,
            visitedStudy: s.visited.includes("study"), visitedBed: s.visited.includes("bed"), visitedOut: s.visited.includes("out"),
            sleepTimerSet: s.sleepTimerSet, sleepTimerCompleted: s.sleepTimerCompleted,
            ...(userId ? { userId } : {}),
          };
          await tx.usageSession.upsert({ where: { id: s.id }, update: data, create: { id: s.id, ...data } });
        }
        for (const p of b.pomodoros) {
          const data = {
            usageSessionId: p.sessionId, mode: p.mode, plannedSec: p.plannedSec, startedAt: new Date(p.startedAt),
            endedAt: p.endedAt ? new Date(p.endedAt) : null, outcome: p.outcome,
          };
          await tx.pomodoroSession.upsert({ where: { id: p.id }, update: data, create: { id: p.id, ...data } });
        }
        // Coin (BR-15) cộng cho chủ của phiên sử dụng: access token chỉ sống 15 phút, thường đã hết hạn khi xong một phiên Focus.
        const runs = b.pomodoros.filter((p) => p.mode === "focus" && p.outcome === "completed" && p.endedAt);
        if (runs.length) {
          const owners = new Map((await tx.usageSession.findMany({
            where: { id: { in: runs.map((p) => p.sessionId) }, userId: { not: null } }, select: { id: true, userId: true },
          })).map((s) => [s.id, s.userId!]));
          const byUser = new Map<string, FocusRun[]>();
          for (const p of runs) {
            const owner = owners.get(p.sessionId);
            if (!owner) continue;
            byUser.set(owner, [...(byUser.get(owner) ?? []), { id: p.id, plannedSec: p.plannedSec, startedAt: new Date(p.startedAt), endedAt: new Date(p.endedAt!) }]);
          }
          for (const [owner, list] of byUser) await congCoin(tx, owner, list);
        }
        for (const e of b.errors) {
          await tx.clientError.upsert({
            where: { usageSessionId_kind_occurredAt: { usageSessionId: e.sessionId, kind: e.kind, occurredAt: new Date(e.occurredAt) } },
            update: {},
            create: { usageSessionId: e.sessionId, kind: e.kind, message: e.message ?? null, occurredAt: new Date(e.occurredAt) },
          });
        }
      });
      return { sessions: b.sessions.length, pomodoros: b.pomodoros.length, errors: b.errors.length };
    },
  };
}
