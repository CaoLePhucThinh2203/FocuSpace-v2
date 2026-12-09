/**
 * Trạng thái Căn phòng lưu ở LocalStorage khóa "focuspace.room.v4" (đọc, chuyển bản lưu cũ, mặc định).
 * Chép từ engine cũ (roomEngine.js, đã xoá ở Bước 4e), khối "TRẠNG THÁI" (Bước 4e). areas/study/roomSync.ts đồng bộ khóa này với /room-state.
 */
import { MAX_ITEMS_PER_ROOM } from "@focuspace/shared";
import type { OutScene } from "../data/rooms/out";
import type { FireSide } from "../data/rooms/study";
import { ART_N, BED_ITEM_TYPES, CAT_COATS, DESK, SCENE_IDS, SHELF_SLOTS, SLOTS, STORAGE_KEY, STUDY_TYPES, TYPES, WEATHERS, clamp, type RoomId } from "./config";

export type Curtain = "open" | "half" | "closed";
export interface ItemData {
  id: string; type: string; x: number; y: number; on: boolean; vol: number; track: number;
  art?: number; coat?: number; bedId?: string | null;
  fx?: boolean;   // chỉ hook paintItem: false = bỏ phần vẽ theo giờ / ngẫu nhiên
}
export interface AudState { on: boolean; vol: number; track: number }
export interface BedState {
  weather: string; curtain: Curtain; windowOn: boolean; windowVol: number; lampOn: boolean;
  clock: { on: boolean; vol: number }; items: ItemData[];
}
export interface OutState { scene: OutScene; on: boolean; vol: number }
export interface RoomState {
  room: RoomId; lastIndoor: "study" | "bed"; out: OutState; bed: BedState; headphone: AudState;
  weather: string; curtain: Curtain; windowOn: boolean; windowVol: number;
  fireOn: boolean; fireVol: number; fireSide: FireSide; rug: number; studyRug: number; ver: number;
  lampOn: boolean; masterOn: boolean; masterVol: number;
  items: ItemData[];
}

/** Dữ liệu đọc từ LocalStorage (bản lưu có thể cũ / hỏng): chỉ đọc qua các hàm kiểm tra bên dưới */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

export function uid(): string { return Math.random().toString(36).slice(2, 9); }
function num(v: unknown, d: number): number { return typeof v === "number" && isFinite(v) ? clamp(v, 0, 1000) : d; }
export function fixArt(items: ItemData[]): ItemData[] {
  items.forEach(i => { if (i.type === "frame") i.art = Number.isInteger(i.art) ? clamp(i.art!, 0, ART_N - 1) : (Math.random() * ART_N | 0); });
  return items;
}
function loadAud(o: Raw, d: AudState): AudState {
  if (!o || typeof o !== "object") return d;
  return { on: !!o.on, vol: clamp(num(o.vol, d.vol), 0, 1), track: clamp(o.track | 0, 0, 2) };
}
function DEFAULT_BED(): BedState {
  return { weather: "stars", curtain: "open", windowOn: true, windowVol: 0.5, lampOn: true,
    clock: { on: false, vol: 0.4 }, items: [
    { id: uid(), type: "radio",    x: 284, y: 134, on: false, vol: 0.5, track: 0 },
    { id: uid(), type: "diffuser", x: 287, y: 124 - 16, on: true, vol: 0.4, track: 0 },
    { id: uid(), type: "cat",      x: 148, y: 128 - 13, on: true, vol: 0.5, track: 0 },   // nằm sàn dưới cửa sổ (PRD v6.9)
  ] };
}
function loadBed(b: Raw, d: BedState): BedState {
  if (!b || typeof b !== "object") return d;
  const items: ItemData[] = Array.isArray(b.items) ? b.items.filter((i: Raw) => i && BED_ITEM_TYPES.has(i.type)).map((i: Raw) => {
    const t = TYPES[i.type], sl = SLOTS[i.slot];   // bản cũ: đồ nằm trong "ngăn" → đổi thành vị trí tự do trên giá
    return { id: String(i.id || uid()), type: i.type, x: sl ? sl.cx - t.w / 2 : num(i.x, 100), y: sl ? sl.bottom - t.h : num(i.y, 100),
      on: i.on !== false, vol: clamp(num(i.vol, t.vol ?? 0.5), 0, 1), track: i.track | 0, art: i.art, coat: i.type === "cat" ? clamp(i.coat | 0, 0, CAT_COATS.length - 1) : undefined };
  }) : d.items;
  if (Array.isArray(b.shelf)) b.shelf.slice(0, 3).forEach((v: Raw, i: number) => {   // bản cũ: đồ đặt theo ngăn → đổi thành đồ vật thật
    const t = TYPES[v], sl = SLOTS["s" + i];
    if (t && BED_ITEM_TYPES.has(v) && !(v === "clock" && items.some(x => x.type === "clock"))) items.push({ id: uid(), type: v, x: sl.cx - t.w / 2, y: sl.bottom - t.h, on: v !== "clock", vol: t.vol ?? 0.5, track: 0 });
  });
  fixArt(items);
  items.length = Math.min(items.length, MAX_ITEMS_PER_ROOM);   // BR-06: bản lưu cũ (thời giới hạn 40 đồ) thừa thì cắt phần cuối
  return {
    weather: ["stars", "rain", "wind"].includes(b.weather) ? b.weather : "stars",
    curtain: ["open", "half", "closed"].includes(b.curtain) ? b.curtain : "open",
    windowOn: b.windowOn !== false, windowVol: clamp(num(b.windowVol, 0.5), 0, 1), lampOn: b.lampOn !== false,
    clock: { on: !!(b.clock && b.clock.on), vol: clamp(num(b.clock && b.clock.vol, 0.4), 0, 1) },
    items,
  };
}
function loadOut(o: Raw, d: OutState): OutState {
  if (!o || typeof o !== "object") return d;
  return { scene: SCENE_IDS.includes(o.scene) ? o.scene : d.scene, on: o.on !== false, vol: clamp(num(o.vol, d.vol), 0, 1) };
}
const DEFAULT_STATE = (): RoomState => ({
  room: "study", lastIndoor: "study", out: { scene: "forest", on: true, vol: 0.6 },
  bed: DEFAULT_BED(), headphone: { on: false, vol: 0.6, track: 0 },
  weather: "rain", curtain: "open", windowOn: true, windowVol: 0.6,
  fireOn: true, fireVol: 0.5, fireSide: "right", rug: 0, studyRug: 0, ver: 3,
  lampOn: true,
  masterOn: true, masterVol: 0.8,
  items: [
    { id: uid(), type: "lamp", x: 124, y: DESK.top - 24, on: true, vol: 0, track: 0 },
    { id: uid(), type: "cup",  x: 186, y: DESK.top - 14, on: true, vol: 0, track: 0 },
    { id: uid(), type: "bigplant", x: 296, y: 125, on: true, vol: 0, track: 0 },
  ],
});
export function loadState(): RoomState {
  const d = DEFAULT_STATE();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return d;
    const s: Raw = JSON.parse(raw);
    const items: ItemData[] = Array.isArray(s.items) ? s.items.filter((i: Raw) => i && STUDY_TYPES.has(i.type)).map((i: Raw) => ({
      id: String(i.id || uid()), type: i.type, x: num(i.x, 100), y: num(i.y, 100),
      on: i.on !== false, vol: clamp(num(i.vol, TYPES[i.type].vol ?? 0.5), 0, 1), track: i.track | 0, art: i.art, coat: i.type === "cat" ? clamp(i.coat | 0, 0, CAT_COATS.length - 1) : undefined,
    })) : d.items;
    ["lamp", "cup"].forEach(k => { if (!items.some(i => i.type === k)) items.push(d.items.find(i => i.type === k)!); });
    {   // lò sưởi dịch lên 16 px: đồ đang đứng trên mặt lò cũ (đáy y = 56) dời lên mặt lò mới (đáy y = 40)
      const fx0 = s.fireSide === "left" ? 8 : 274, fx1 = fx0 + 44;
      items.forEach(i => { const t = TYPES[i.type], cx = i.x + t.w / 2; if (Math.abs(i.y + t.h - 56) < 0.5 && cx >= fx0 && cx <= fx1) i.y -= 16; });
    }
    if (!items.some(i => i.type === "bigplant") && !(s.ver >= 3)) items.push(d.items.find(i => i.type === "bigplant")!);   // chậu cây góc phòng giờ là đồ vật di chuyển được
    if (Array.isArray(s.shelf)) s.shelf.slice(0, 3).forEach((v: Raw, i: number) => {   // bản cũ: kệ sách có 3 ngăn chọn đồ → đổi thành đồ vật đặt trên giá
      const ok = ["clock", "plant", "cactus", "books", "frame", "candle"], t = TYPES[v];
      if (t && ok.includes(v) && !(v === "clock" && items.some(x => x.type === "clock")))
        items.push({ id: uid(), type: v, x: SHELF_SLOTS[i].cx - t.w / 2, y: SHELF_SLOTS[i].bottom - t.h, on: v !== "clock" || !s.clock || s.clock.on !== false, vol: v === "clock" ? clamp(num(s.clock && s.clock.vol, 0.4), 0, 1) : 0.5, track: 0 });
    });
    fixArt(items);
    items.length = Math.min(items.length, MAX_ITEMS_PER_ROOM);   // BR-06: như trên
    return {
      room: s.room === "bed" || s.room === "out" ? s.room : "study", lastIndoor: s.lastIndoor === "bed" ? "bed" : "study",
      out: loadOut(s.out, d.out), bed: loadBed(s.bed, d.bed), headphone: loadAud(s.headphone, d.headphone),
      weather: WEATHERS.some(w => w.id === s.weather) ? s.weather : d.weather,
      curtain: ["open", "half", "closed"].includes(s.curtain) ? s.curtain : "open",
      windowOn: s.windowOn !== false, windowVol: clamp(num(s.windowVol, d.windowVol), 0, 1),
      fireSide: s.fireSide === "left" ? "left" : "right", rug: clamp(s.rug | 0, 0, 3), fireOn: !!s.fireOn, fireVol: clamp(num(s.fireVol, d.fireVol), 0, 1),
      lampOn: s.lampOn !== false,
      masterOn: s.masterOn !== false, masterVol: clamp(num(s.masterVol, 0.8), 0, 1),
      studyRug: clamp(s.studyRug | 0, 0, 3), ver: 3,
      items,
    };
  } catch { return d; }
}
