/**
 * Hằng số Căn phòng (đơn vị: pixel logic 320×180) và công thức Spatial Audio (PRD 5.2).
 * Chép từ engine cũ (roomEngine.js, đã xoá ở Bước 4e), khối "HẰNG SỐ PHÒNG" và "CÔNG THỨC SPATIAL AUDIO" (Bước 4e).
 */
import type { OutScene } from "../data/rooms/out";

export type RoomId = "study" | "bed" | "out";
export interface Point { x: number; y: number }

export const W = 320, H = 180;
/** Audio Listener: tâm nhân vật (phòng học) / chiếc gối (phòng ngủ) / người ngồi xích đu (sân vườn) */
export const LISTENERS: Record<RoomId, Point> = { study: { x: 160, y: 100 }, bed: { x: 286, y: 92 }, out: { x: 160, y: 100 } };
export const D_MAX = Math.hypot(W, H);         // đường chéo phòng
export const W_HALF = W / 2;
export const DESK = { x0: 92, x1: 228, top: 115, front: 158 }; // bàn hộp: mặt bàn y=115, thân bàn tới y=158
export const STORAGE_KEY = "focuspace.room.v4";   // v6: khóa lưu mới để lần mở đầu thấy bàn học chỉ có đèn + ly cà phê
export const POMO_KEY = "focuspace.pomo.v1";

export interface ItemType {
  group: "sound" | "decor" | "desk";
  name: string; sub?: string;
  w: number; h: number;
  sound?: boolean; hp?: boolean; vol?: number; gain?: number; bg?: boolean;
  deskOnly?: boolean; fixed?: boolean; floorOnly?: boolean; bedOnly?: boolean;
}
export const TYPES: Record<string, ItemType> = {
  /* Đồ vật phát âm thanh (di chuyển tự do, có Spatial Audio) */
  tv:        { group: "sound", name: "Tivi cũ",     sub: "Tiếng rè nhiễu sóng", w: 26, h: 26, sound: true, hp: true,  vol: 0.35 },
  cat:       { group: "sound", name: "Mèo ngủ",    sub: "Tiếng mèo rù rù",      w: 24, h: 13, sound: true, hp: false, vol: 0.6, gain: 1 / 15 },   // rù rù: 1/5 mức trước 16/11 (bản gốc 1/3)
  /* Đồ trang trí (không âm thanh) */
  plant:  { group: "decor", name: "Chậu cây",    w: 12, h: 16 },
  cactus: { group: "decor", name: "Xương rồng",  w: 10, h: 14 },
  books:  { group: "decor", name: "Chồng sách",  w: 14, h: 10 },
  frame:  { group: "decor", name: "Khung ảnh",   w: 14, h: 12 },
  candle: { group: "decor", name: "Nến",         w: 6,  h: 12 },
  catsit: { group: "decor", name: "Mèo ngồi",    w: 32, h: 28 },   // Mèo ngồi vẫy đuôi (bộ Mochi), không phát âm thanh, PRD v6.6
  /* Đồ trên bàn: chỉ kéo dọc mặt bàn, không xóa được */
  lamp: { group: "desk", name: "Đèn bàn",     sub: "Chiếu sáng bàn học", w: 20, h: 24, deskOnly: true, fixed: true },
  cup:  { group: "desk", name: "Ly cà phê",   sub: "Đồ trang trí trên bàn", w: 12, h: 14, deskOnly: true, fixed: true },
  /* Đồ vật phòng ngủ (phát âm thanh, di chuyển tự do) */
  diffuser: { group: "sound", name: "Máy xông tinh dầu", sub: "Tiếng bọt nước",    w: 14, h: 16, sound: true, hp: false, vol: 0.4, gain: 1 / 10 },   // còn 1/10 (16/11)
  vinyl:    { group: "sound", name: "Đĩa than",          sub: "Nhạc chậm, có tiếng rè đĩa",    w: 26, h: 16, sound: true, hp: false, vol: 0.5, bg: true },
  musicbox: { group: "sound", name: "Hộp nhạc",          sub: "Nhạc chuông nhẹ",      w: 14, h: 16, sound: true, hp: false, vol: 0.45, bg: true },
  fan:      { group: "sound", name: "Quạt bàn",          sub: "Tiếng quạt gió",          w: 18, h: 22, sound: true, hp: false, vol: 0.35 },
  radio:    { group: "sound", name: "Radio",             sub: "Nhạc Lo-fi",              w: 20, h: 12, sound: true, hp: false, vol: 0.5, bg: true },
  clock:    { group: "sound", name: "Đồng hồ Pomodoro",  sub: "Đếm giờ học, có tiếng tích tắc", w: 24, h: 12, sound: true, hp: false, vol: 0.4, bg: true },
  bigplant: { group: "decor", name: "Chậu cây lớn",      w: 24, h: 50, floorOnly: true },
  catbed:   { group: "decor", name: "Giường mèo",        w: 30, h: 10, bedOnly: true },
};
export const STUDY_TYPES = new Set(["tv", "cat", "clock", "bigplant", "plant", "cactus", "books", "frame", "candle", "catsit", "lamp", "cup"]);
export const BED_ITEM_TYPES = new Set(["catbed", "radio", "diffuser", "vinyl", "musicbox", "fan", "cat", "clock", "bigplant", "plant", "cactus", "books", "frame", "candle", "catsit"]);
export const CAT_COATS = [{ n: "Cam" }, { n: "Xám tro" }, { n: "Kem" }];   // màu lông mèo (Cam = màu gốc prototype); bảng màu ở engine/data/items/cat.ts, biến thể "1", "2"
export type TrayKind = "sound" | "decor" | "mixer" | "scene";
export const TRAYS: Record<"sound" | "decor", { title: string; note: string; types: string[] }> = {
  sound: { title: "Đồ vật phát âm thanh", note: "Kéo vào phòng. Bấm vào đồ vật để chỉnh âm lượng.", types: ["tv", "headphone", "cat"] },
  decor: { title: "Đồ vật trang trí",     note: "Không phát âm thanh.",         types: ["bigplant", "catbed", "plant", "cactus", "books", "frame", "candle", "catsit"] },
};
export interface Choice { id: string; label: string; sub?: string }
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
export const SCENES: (Choice & { id: OutScene; sub: string })[] = [
  { id: "city",    label: "Thành phố", sub: "Tiếng xe cộ buổi tối" },
  { id: "forest",  label: "Khu rừng",  sub: "Tiếng gió và chim hót" },
  { id: "beach",   label: "Bãi biển",  sub: "Tiếng sóng biển và hải âu" },
  { id: "glacier", label: "Núi băng",  sub: "Tiếng suối chảy" },
  { id: "hill",    label: "Đồi ven biển", sub: "Tiếng gió và sóng xa" },
];
export const SCENE_IDS: OutScene[] = SCENES.map(s => s.id);
export const ART_N = 10;   // số tranh nhỏ ngẫu nhiên của vật phẩm Khung ảnh
/* Kệ sách phòng học (bản lưu cũ): 3 ngăn, đáy mỗi ngăn (y logic) và tâm x */
export const SHELF_SLOTS = [{ bottom: 40, cx: 247 }, { bottom: 66, cx: 236 }, { bottom: 92, cx: 253 }];   // giá 3 tầng lệch nhau
/* Ngăn đặt đồ của phòng ngủ (bản lưu cũ): giá treo tường (s0-s2) và ngăn trên tủ đầu giường (c) */
export const SLOTS: Record<string, { cx: number; bottom: number }> = {
  s0: { cx: 40, bottom: 40 }, s1: { cx: 70, bottom: 66 }, s2: { cx: 40, bottom: 92 }, c: { cx: 294, bottom: 146 },
};
export const CURT_T: Record<string, number> = { open: 0, half: 0.5, closed: 1 };

/* ---------- Công thức Spatial Audio (PRD mục 5.2) ---------- */
export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export interface Spatial { d: number; gain: number; pan: number; bg?: boolean }
export function spatial(x: number, y: number, L?: Point): Spatial {
  L = L || LISTENERS.study;
  const d = Math.hypot(x - L.x, y - L.y);
  return { d, gain: Math.max(0.15, 1 - d / D_MAX), pan: clamp((x - L.x) / Math.max(40, x < L.x ? L.x : W - L.x), -1, 1) };
}
