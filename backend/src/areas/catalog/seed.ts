import { ITEM_TYPES, SCENES } from "@focuspace/shared";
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

/** Seeder bảng scenes (N4): upsert nên chạy nhiều lần vẫn 5 dòng; dời tạm sort_order (duy nhất) như seeder đồ vật để đổi thứ tự được. */
export async function seedScenes(db: Db) {
  await db.$transaction(async (tx) => {
    await tx.scene.updateMany({ where: { code: { in: SCENES.map((s) => s.code) } }, data: { sortOrder: { increment: 1000 } } });
    for (const s of SCENES) {
      const data = { name: s.name, description: s.description, isDefault: s.isDefault, sortOrder: s.sortOrder };
      await tx.scene.upsert({ where: { code: s.code }, update: data, create: { code: s.code, ...data } });
    }
  }, { timeout: 30_000 });
  return SCENES.length;
}
