/**
 * Hằng số Căn phòng (đơn vị: pixel logic 320×180) và danh mục đồ vật mà engine dùng.
 * Kích thước phòng, điểm nghe, công thức Spatial Audio, tên / cỡ / âm lượng đồ vật, khung cảnh lấy từ shared/ (dùng chung với server
 * và trang Thư viện); file này chỉ giữ phần riêng của engine.
 */
import { BED_CODES, ITEM_TYPES, ROOM_W, SCENES as SHARED_SCENES, STUDY_CODES, type ItemGroup } from "@focuspace/shared";
import type { OutScene } from "../data/rooms/out";

export { D_MAX, DESK, LISTENERS, ROOM_H as H, ROOM_W as W, STORAGE_KEY, clamp, spatial, type RoomId } from "@focuspace/shared";
export interface Point { x: number; y: number }
export interface Spatial { d: number; gain: number; pan: number; bg?: boolean }

export const W_HALF = ROOM_W / 2;
export const POMO_KEY = "focuspace.pomo.v1";

/** Phần riêng của engine cho từng đồ vật: hp = lọc bớt âm trầm, gain = hệ số giảm mức, bg = âm nền nghe đều hai tai */
interface EngineSpec { hp?: boolean; gain?: number; bg?: boolean; floorOnly?: boolean }
const ENGINE_SPEC: Record<string, EngineSpec> = {
  tv: { hp: true },
  cat: { gain: 1 / 15 },        // rù rù: 1/5 mức trước 16/11 (bản gốc 1/3)
  diffuser: { gain: 1 / 10 },   // còn 1/10 (16/11)
  vinyl: { bg: true }, musicbox: { bg: true }, radio: { bg: true }, clock: { bg: true },
  bigplant: { floorOnly: true },
};
export interface ItemType extends EngineSpec {
  group: ItemGroup;
  name: string; sub?: string;
  w: number; h: number;
  sound: boolean; vol?: number;
  deskOnly: boolean;   // chỉ trượt dọc mặt bàn (đèn bàn, ly cà phê)
  fixed: boolean;      // không xoá được
}
export const TYPES: Record<string, ItemType> = Object.fromEntries(ITEM_TYPES.map(t => [t.code, {
  group: t.group, name: t.name, sub: t.description ?? undefined, w: t.width, h: t.height,
  sound: t.group === "sound", vol: t.defaultVol ?? undefined, deskOnly: t.group === "desk", fixed: !t.removable,
  ...ENGINE_SPEC[t.code],
}]));
export const STUDY_TYPES = new Set(STUDY_CODES);
export const BED_ITEM_TYPES = new Set(BED_CODES);
export const CAT_COATS = [{ n: "Cam" }, { n: "Xám tro" }, { n: "Kem" }];   // màu lông mèo (Cam = màu gốc prototype); bảng màu ở engine/data/items/cat.ts, biến thể "1", "2"
export type TrayKind = "sound" | "decor" | "mixer" | "scene";
export const TRAYS: Record<"sound" | "decor", { title: string; note: string }> = {
  sound: { title: "Đồ vật phát âm thanh", note: "Kéo vào phòng. Bấm vào đồ vật để chỉnh âm lượng." },
  decor: { title: "Đồ vật trang trí",     note: "Không phát âm thanh." },
};
interface Choice { id: string; label: string; sub?: string }
export const WEATHERS: Choice[] = [
  { id: "clear", label: "Trời quang" },
  { id: "rain",  label: "Mưa rơi" },
  { id: "storm", label: "Sấm giông" },
  { id: "sunset", label: "Hoàng hôn" },
];
export const BED_WEATHERS: Choice[] = [
  { id: "stars", label: "Đêm sao",  sub: "Tiếng dế mèn" },
  { id: "rain",  label: "Mưa đêm",  sub: "Tiếng mưa trên mái" },
  { id: "wind",  label: "Tuyết rơi", sub: "Tiếng gió nhẹ" },
];
/* Khung cảnh phía sau lưng ở sân vườn (mỗi cảnh có âm thanh nền riêng) */
export const SCENES: (Choice & { id: OutScene; sub: string })[] = SHARED_SCENES.map(s => ({ id: s.code as OutScene, label: s.name, sub: s.description }));
export const SCENE_IDS: OutScene[] = SCENES.map(s => s.id);
export const ART_N = 10;   // số tranh nhỏ ngẫu nhiên của vật phẩm Khung ảnh
/* Kệ sách phòng học (bản lưu cũ): 3 ngăn, đáy mỗi ngăn (y logic) và tâm x */
export const SHELF_SLOTS = [{ bottom: 40, cx: 247 }, { bottom: 66, cx: 236 }, { bottom: 92, cx: 253 }];   // giá 3 tầng lệch nhau
/* Ngăn đặt đồ của phòng ngủ (bản lưu cũ): giá treo tường (s0-s2) và ngăn trên tủ đầu giường (c) */
export const SLOTS: Record<string, { cx: number; bottom: number }> = {
  s0: { cx: 40, bottom: 40 }, s1: { cx: 70, bottom: 66 }, s2: { cx: 40, bottom: 92 }, c: { cx: 294, bottom: 146 },
};
export const CURT_T: Record<string, number> = { open: 0, half: 0.5, closed: 1 };
