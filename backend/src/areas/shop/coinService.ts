import type { Prisma } from "@prisma/client";
import { DAILY_COIN_CAP, coinsForFocus } from "@focuspace/shared";

const DAY = 864e5;
const VN_OFFSET = 7 * 36e5;            // ngày tính mức tối đa theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè)
const CLOCK_SKEW_MS = 5 * 60_000;      // đồng hồ máy người dùng lệch
const LATE_MS = 7 * DAY;               // học lúc mất mạng: gửi muộn tối đa 7 ngày

export interface FocusRun { id: string; plannedSec: number; startedAt: Date; endedAt: Date }

/** Khóa dòng người dùng tới hết transaction: hai lần cộng / mua cùng lúc phải xếp hàng, số dư không bị tính sai. */
export async function khoaVi(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
}

export async function soDu(tx: Prisma.TransactionClient, userId: string): Promise<number> {
  return (await tx.coinEntry.aggregate({ where: { userId }, _sum: { amount: true } }))._sum.amount ?? 0;
}

/**
 * Cộng coin cho các phiên Focus hoàn thành (BR-15). Số liệu do trình duyệt gửi nên chỉ cộng khi hợp lý:
 * đủ thời gian đã đặt, không ở tương lai, không quá cũ, không chồng lên phiên đã cộng, không quá mức tối đa mỗi ngày.
 * Mỗi phiên chỉ cộng một lần dù gửi trùng.
 */
export async function congCoin(tx: Prisma.TransactionClient, userId: string, runs: FocusRun[], now = Date.now()): Promise<void> {
  const ok = runs.filter((r) => {
    const start = +r.startedAt, end = +r.endedAt;
    return coinsForFocus(r.plannedSec) > 0 && end - start >= r.plannedSec * 1000 - 2000 && end <= now + CLOCK_SKEW_MS && start >= now - LATE_MS;
  });
  if (!ok.length) return;
  await khoaVi(tx, userId);
  for (const r of ok.sort((a, b) => +a.endedAt - +b.endedAt)) {
    const later = await tx.coinEntry.findMany({ where: { userId, reason: "focus", occurredAt: { gt: r.startedAt } }, select: { refId: true } });
    if (later.some((e) => e.refId === r.id)) continue;
    if (later.length && await tx.pomodoroSession.count({ where: { id: { in: later.map((e) => e.refId) }, startedAt: { lt: r.endedAt } } })) continue;

    const day = new Date(Math.floor((+r.endedAt + VN_OFFSET) / DAY) * DAY - VN_OFFSET);
    const today = await tx.coinEntry.aggregate({
      where: { userId, reason: "focus", occurredAt: { gte: day, lt: new Date(+day + DAY) } }, _sum: { amount: true },
    });
    const amount = Math.min(coinsForFocus(r.plannedSec), DAILY_COIN_CAP - (today._sum.amount ?? 0));
    if (amount > 0) await tx.coinEntry.create({ data: { userId, amount, reason: "focus", refId: r.id, occurredAt: r.endedAt } });
  }
}
