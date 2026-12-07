import { SCENES } from "@focuspace/shared";
import type { Db } from "../../lib/prisma";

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
