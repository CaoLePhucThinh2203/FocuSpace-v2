import type { Db } from "../../lib/prisma";
import { ApiError, notFound } from "../../lib/errors";
import { khoaVi, soDu } from "./coinService";

/** ShopService (Tính năng N, API 4.15–4.16): ví coin và mua đồ vật. */
export function shopService(db: Db) {
  async function layVi(userId: string) {
    const [balance, items] = await Promise.all([
      soDu(db, userId),
      db.userItem.findMany({ where: { userId }, select: { itemCode: true }, orderBy: { itemCode: "asc" } }),
    ]);
    return { balance, owned: items.map((i) => i.itemCode) };
  }
  return {
    layVi,
    /** Kiểm tra số dư, trừ coin và giao đồ trong một transaction; bấm hai lần không bị trừ hai lần. */
    async muaDoVat(userId: string, code: string) {
      await db.$transaction(async (tx) => {
        const item = await tx.itemType.findUnique({ where: { code } });
        if (!item) throw notFound("ITEM_NOT_FOUND", "Không có đồ vật này.");
        await khoaVi(tx, userId);
        if (item.price === 0 || await tx.userItem.findUnique({ where: { userId_itemCode: { userId, itemCode: code } } }))
          throw new ApiError(409, "ALREADY_OWNED", "Bạn đã có món này.");
        if (await soDu(tx, userId) < item.price) throw new ApiError(409, "NOT_ENOUGH_COINS", "Bạn chưa đủ coin để mua món này.");
        await tx.coinEntry.create({ data: { userId, amount: -item.price, reason: "purchase", refId: code, occurredAt: new Date() } });
        await tx.userItem.create({ data: { userId, itemCode: code } });
      });
      return layVi(userId);
    },
  };
}
