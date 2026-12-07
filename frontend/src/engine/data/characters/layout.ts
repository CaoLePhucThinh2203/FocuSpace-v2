/**
 * Vị trí 3 hình nhân vật trong phòng (PRD v6.5, FR-PAGE-09) và các mốc phòng (mép bàn, ván xích đu…) dùng chung cho
 * engine (chỗ vẽ) và Xưởng vẽ (đường mốc nét đứt trên lưới vẽ). Toạ độ phòng theo hệ logic 320×180.
 */
import type { ItemArt } from "../types";

export type CharacterPart = "study" | "garden" | "bed";
/** Độ dài thân người nằm dưới chăn ở Phòng ngủ (PRD v6.8, AC-12.10); không ghi = mặc định Ngắn (PRD v6.9). */
export type BedLength = "short" | "medium" | "long";
export type CharacterSet = Record<CharacterPart, ItemArt> & { bedLength?: BedLength };

/** 3 mức độ dài thân: tỉ lệ co phần thân từ vai về phía chân (đầu, vai giữ nguyên). */
export const BED_LENGTHS: Record<BedLength, { label: string; scale: number }> = {
  short: { label: "Ngắn", scale: 0.7 },
  medium: { label: "Trung", scale: 0.85 },
  long: { label: "Dài", scale: 1 },
};
export const isBedLength = (x: unknown): x is BedLength => typeof x === "string" && Object.hasOwn(BED_LENGTHS, x);
export const DEFAULT_BED_LENGTH: BedLength = "short";
export const bedLengthOf = (set: CharacterSet): BedLength => set.bedLength ?? DEFAULT_BED_LENGTH;

interface PartSpec {
  type: string;
  label: string;
  width: number;
  height: number;
  states: readonly string[];
  /** study, garden: góc trên trái trong phòng. bed: tâm xoay (hình xoay 90° theo chiều kim đồng hồ quanh điểm này). */
  x: number;
  y: number;
}

export const CHARACTER_PARTS: Record<CharacterPart, PartSpec> = {
  study: { type: "character-study", label: "Phòng học (đầu + thân)", width: 38, height: 44, states: ["open", "blink"], x: 141, y: 71 },
  garden: { type: "character-garden", label: "Sân vườn (đầu + thân + chân)", width: 38, height: 68, states: ["open", "blink"], x: 141, y: 85 },
  bed: { type: "character-bed", label: "Phòng ngủ (đầu ngủ)", width: 26, height: 24, states: ["sleep"], x: 288, y: 89 },
};
export const PART_NAMES = Object.keys(CHARACTER_PARTS) as CharacterPart[];

/** Góc trên trái hình đầu ngủ so với tâm xoay, trong hệ đã xoay: hình nằm giữa quanh tâm, lệch xuống 1. */
export function bedOffset(w: number, h: number): { x: number; y: number } {
  return { x: -Math.floor(w / 2), y: -Math.floor(h / 2) + 1 };
}

/**
 * Pixel phòng (X, Y) → ô (gx, gy) trên lưới vẽ của phần nhân vật. Phòng ngủ: engine dời gốc tới tâm xoay rồi xoay +90°
 * (x' = −y, y' = x), nên xoay ngược −90°: đỉnh lưới (gy 0) quay về đầu giường bên phải, cạnh dưới lưới về phía chăn.
 */
export function roomToGrid(part: CharacterPart, X: number, Y: number, size = CHARACTER_PARTS[part]): [number, number] {
  const p = CHARACTER_PARTS[part];
  if (part !== "bed") return [X - p.x, Y - p.y];
  const o = bedOffset(size.width, size.height);
  return [Y - p.y - o.x, p.x - 1 - X - o.y];
}

export interface Guide { label: string; x: number; y: number; w: number; h: number }

/** Mốc phòng (hình chữ nhật pixel phòng) mà hình nhân vật cần khớp. */
const ROOM_GUIDES: Record<CharacterPart, Guide[]> = {
  study: [
    { label: "Mặt bàn (hình vẽ đè lên bàn)", x: 92, y: 114, w: 136, h: 4 },
    { label: "Sách trên bàn", x: 148, y: 109, w: 24, h: 6 },
    { label: "Trang sách lật (engine vẽ đè)", x: 152, y: 105, w: 15, h: 6 },
  ],
  garden: [
    { label: "Ván xích đu", x: 136, y: 130, w: 48, h: 4 },
    { label: "Thanh ngang ghế bãi biển", x: 140, y: 140, w: 40, h: 4 },
    { label: "Sách trên tay", x: 148, y: 121, w: 24, h: 7 },
    { label: "Trang sách lật (engine vẽ đè)", x: 152, y: 117, w: 15, h: 6 },
  ],
  bed: [
    { label: "Gối", x: 272, y: 90, w: 28, h: 10 },
    { label: "Mép chăn", x: 278, y: 76, w: 1, h: 26 },
  ],
};

/** Mốc phòng đổi sang ô lưới vẽ của phần nhân vật, cắt theo khung lưới (mốc nằm ngoài lưới bị bỏ). */
export function partGuides(part: CharacterPart, size = CHARACTER_PARTS[part]): Guide[] {
  return ROOM_GUIDES[part].flatMap((g) => {
    const [ax, ay] = roomToGrid(part, g.x, g.y, size);
    const [bx, by] = roomToGrid(part, g.x + g.w - 1, g.y + g.h - 1, size);
    const x0 = Math.max(0, Math.min(ax, bx)), x1 = Math.min(size.width - 1, Math.max(ax, bx));
    const y0 = Math.max(0, Math.min(ay, by)), y1 = Math.min(size.height - 1, Math.max(ay, by));
    return x0 > x1 || y0 > y1 ? [] : [{ label: g.label, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }];
  });
}

/** Mốc phòng theo toạ độ phòng (khung "Như trong phòng" ở Xưởng vẽ). */
export function roomGuides(part: CharacterPart): Guide[] {
  return ROOM_GUIDES[part];
}
