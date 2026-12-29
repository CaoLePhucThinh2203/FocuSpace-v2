import { ITEM_TYPES } from "@focuspace/shared";
import type { Db } from "../../lib/prisma";

/**
 * Seeder bảng item_types (H6): upsert nên chạy nhiều lần vẫn 18 dòng.
 * sort_order là duy nhất: trước khi ghi, dời tạm thứ tự các dòng đã có ra ngoài dải 1..n để chèn đồ vật mới vào giữa
 * danh mục (vd. catsit trước lamp, PRD v6.6) không đụng dòng cũ. Cả lần nạp nằm trong một transaction.
 */
export async function seedItemTypes(db: Db) {
  await db.$transaction(async (tx) => {
    await tx.itemType.updateMany({ where: { code: { in: ITEM_TYPES.map((t) => t.code) } }, data: { sortOrder: { increment: 1000 } } });
    for (const t of ITEM_TYPES) {
      const data = {
        name: t.name, description: t.description, itemGroup: t.group, width: t.width, height: t.height,
        inStudy: t.inStudy, inBed: t.inBed, defaultVol: t.defaultVol, removable: t.removable, price: t.price, sortOrder: t.sortOrder,
      };
      await tx.itemType.upsert({ where: { code: t.code }, update: data, create: { code: t.code, ...data } });
    }
  }, { timeout: 30_000 });
  return ITEM_TYPES.length;
}
