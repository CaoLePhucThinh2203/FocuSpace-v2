import { ITEM_TYPES, type ItemType, type RoomId } from "@focuspace/shared";

/** Đồ bán ở cửa hàng (BR-14), rẻ trước */
export const GOODS: ItemType[] = ITEM_TYPES.filter((t) => t.price > 0).sort((a, b) => a.price - b.price || a.sortOrder - b.sortOrder);

/** Chỗ bày thử từng món trong phòng mặc định: góc trên trái, hệ 320×180, phải hợp lệ theo BR-04 (showcase.test.ts) */
export type ShowRoom = Exclude<RoomId, "out">;
export const SHOW_SPOT: Record<string, Partial<Record<ShowRoom, [number, number]>>> = {
  cactus: { study: [232, 26], bed: [22, 26] }, frame: { study: [222, 54], bed: [60, 54] }, catbed: { bed: [96, 128] },
  tv: { study: [40, 114] }, fan: { bed: [18, 70] }, catsit: { study: [36, 120], bed: [70, 114] },
  vinyl: { bed: [56, 50] }, musicbox: { bed: [32, 24] },
};
export const roomsOf = (t: ItemType): ShowRoom[] => [...(t.inStudy ? ["study" as const] : []), ...(t.inBed ? ["bed" as const] : [])];

/** Tâm ngang nhìn thấy của hình khi khác tâm ô vẽ: mèo ngồi có thân nằm bên trái, bên phải chừa chỗ cho đuôi vẫy */
const CENTER_X: Record<string, number> = { catsit: 12 };
export const centerX = (t: ItemType): number => CENTER_X[t.code] ?? t.width / 2;
