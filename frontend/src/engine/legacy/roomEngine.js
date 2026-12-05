// @ts-nocheck
/* eslint-disable */
/**
 * Engine Căn phòng — chép nguyên phần <script> của prototype/web/room.html (bản đã duyệt); từ PRD v5.5 âm thanh dựng sau cú nhấp đầu (H12).
 * Chạy trong trang /room; từ PRD v5.5 các thay đổi đã duyệt sửa thẳng ở đây, nên đây là nguồn logic hiện hành.
 * PA B (15/11/2026): vẽ canvas, âm thanh, khay, popover giữ trong file này; quy tắc nghiệp vụ là hàm thuần ở
 * shared/ và frontend/src/areas/<khu-vực>/engine/ (import bên dưới) — xem legacy/README.md.
 * Engine đọc/ghi LocalStorage khóa "focuspace.room.v4"; frontend/src/areas/study/roomSync.ts đồng bộ khóa này với /room-state.
 */
import { shouldTick } from "../../lib/time";
import { RHYTHMS, RHYTHM_IDS, nextPhase, parseConfig, phaseSeconds, rhythmOf, setCustom } from "../../areas/study/engine/pomodoro";
import { NAVS, canSwitch, lastIndoorAfter, pausesPomodoro } from "../../areas/study/engine/rooms";
import * as SleepTimer from "../../areas/bedroom/engine/sleepTimer";
import * as Placement from "../../areas/items-audio/engine/placement";
import * as CatPurr from "../../areas/items-audio/engine/catPurr";
import { startRoomTelemetry } from "../../areas/garden/telemetry";

export function startRoomEngine() {
"use strict";
const tel = startRoomTelemetry();   // N10: phiên sử dụng, Pomodoro, lỗi client → POST /telemetry/batch (areas/garden/telemetry.ts)
/* ============================================================
   HẰNG SỐ PHÒNG (đơn vị: pixel logic của căn phòng 320×180)
   ============================================================ */
const W = 320, H = 180;
const LISTENERS = { study: { x: 160, y: 100 }, bed: { x: 286, y: 92 }, out: { x: 160, y: 100 } };   // Audio Listener: tâm nhân vật (phòng học) / chiếc gối (phòng ngủ) / người ngồi xích đu (sân vườn)
const X0 = 160, Y0 = 100;
const D_MAX = Math.hypot(W, H);         // đường chéo phòng
const W_HALF = W / 2;
const DESK = { x0: 92, x1: 228, top: 115, front: 158 }; // bàn hộp: mặt bàn y=115, thân bàn tới y=158
const FY = 16;   // lò sưởi dịch lên 16 px so với prototype: đáy chân lò nằm ở hàng sàn số 1 (y 112–120)
const STORAGE_KEY = "focuspace.room.v4";   // v6: khóa lưu mới để lần mở đầu thấy bàn học chỉ có đèn + ly cà phê

/* Đồ vật phát âm thanh (di chuyển tự do, có Spatial Audio) */
const TYPES = {
  tv:        { group: "sound", name: "Tivi cũ",     sub: "Tiếng rè nhiễu sóng", w: 26, h: 26, sound: true, hp: true,  vol: 0.35 },
  cat:       { group: "sound", name: "Mèo ngủ",    sub: "Tiếng mèo rù rù",      w: 24, h: 13, sound: true, hp: false, vol: 0.6, gain: 1 / 15 },   // rù rù: 1/5 mức trước 16/11 (bản gốc 1/3)
  /* Đồ trang trí (không âm thanh) */
  plant:  { group: "decor", name: "Chậu cây",    w: 12, h: 16 },
  cactus: { group: "decor", name: "Xương rồng",  w: 10, h: 14 },
  books:  { group: "decor", name: "Chồng sách",  w: 14, h: 10 },
  frame:  { group: "decor", name: "Khung ảnh",   w: 14, h: 12 },
  candle: { group: "decor", name: "Nến",         w: 6,  h: 12 },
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
const STUDY_TYPES = new Set(["tv", "cat", "clock", "bigplant", "plant", "cactus", "books", "frame", "candle", "lamp", "cup"]);
const BED_ITEM_TYPES = new Set(["catbed", "radio", "diffuser", "vinyl", "musicbox", "fan", "cat", "clock", "bigplant", "plant", "cactus", "books", "frame", "candle"]);
const CAT_COATS = [{ n: "Cam", a: "#e08a3c", b: "#f2b27a", c: "#b8642a", d: "#c9742f" }, { n: "Xám tro", a: "#9a98a6", b: "#d2d0da", c: "#6a6878", d: "#7e7c8c" }, { n: "Kem", a: "#e9d7b6", b: "#f8ecd8", c: "#c6a77c", d: "#d3bd98" }];   // màu lông mèo: thân, trong tai, vằn, bóng bụng (Cam = màu gốc prototype)
const TRAYS = {
  sound: { title: "Đồ vật phát âm thanh", note: "Kéo vào phòng. Bấm vào đồ vật để chỉnh âm lượng.", types: ["tv", "headphone", "cat"] },
  decor: { title: "Đồ vật trang trí",     note: "Không phát âm thanh.",         types: ["bigplant", "catbed", "plant", "cactus", "books", "frame", "candle"] },
};
const WEATHERS = [
  { id: "clear", label: "Trời quang" },
  { id: "rain",  label: "Mưa rơi" },
  { id: "storm", label: "Sấm giông" },
  { id: "sunset", label: "Hoàng hôn" },
];
/* Khung cảnh phía sau lưng ở sân vườn (mỗi cảnh có âm thanh nền riêng) */
const SCENES = [
  { id: "city",    label: "Thành phố", sub: "Tiếng xe cộ buổi tối" },
  { id: "forest",  label: "Khu rừng",  sub: "Tiếng gió và chim hót" },
  { id: "beach",   label: "Bãi biển",  sub: "Tiếng sóng biển và hải âu" },
  { id: "glacier", label: "Núi băng",  sub: "Tiếng suối chảy" },
  { id: "hill",    label: "Đồi ven biển", sub: "Tiếng gió và sóng xa" },
];
const SCENE_IDS = SCENES.map(s => s.id);
const ART_N = 10;   // số tranh nhỏ ngẫu nhiên của vật phẩm Khung ảnh
function fixArt(items) { items.forEach(i => { if (i.type === "frame") i.art = Number.isInteger(i.art) ? clamp(i.art, 0, ART_N - 1) : (Math.random() * ART_N | 0); }); return items; }
/* Nhạc Lo-fi: mỗi bài là một bản hoàn chỉnh khoảng 1 phút (mở đầu – A – B – A – kết), sinh thủ tục từ tham số dưới đây.
   chords: vòng hợp âm đoạn A (giữ từ bản cũ); chordsB: vòng hợp âm đoạn B; lead: tiếng giai điệu; drums: kiểu trống; seed: giai điệu riêng của bài. */
const LOFI = [
  { name: "Chiều mưa",     bpm: 72, seed: 1, lead: "keys",  drums: "lazy",
    chords: [[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]], chordsB: [[50,53,57,60],[55,59,62,65],[52,55,59,62],[57,60,64,67]] },
  { name: "Cà phê sáng",   bpm: 80, seed: 2, lead: "flute", drums: "swing",
    chords: [[57,60,64,67],[50,54,57,60],[55,59,62,66],[48,52,55,59]], chordsB: [[52,55,59,62],[57,60,64,67],[50,53,57,60],[55,59,62,66]] },
  { name: "Đêm thư viện",  bpm: 66, seed: 3, lead: "bell",  drums: "soft",
    chords: [[50,53,57,60],[55,59,62,65],[48,52,55,59],[57,61,64,67]], chordsB: [[53,57,60,64],[52,55,59,62],[50,53,57,60],[57,61,64,67]] },
];
/* Bố cục bài (số ô nhịp): mở đầu không trống → A → B → A → kết dịu dần */
const LOFI_FORM = [
  { bars: 2, prog: "A", drums: 0, mel: "",  intro: true },
  { bars: 4, prog: "A", drums: 1, mel: "a" },
  { bars: 4, prog: "B", drums: 1, mel: "b" },
  { bars: 4, prog: "A", drums: 1, mel: "a" },
  { bars: 2, prog: "A", drums: 0, mel: "",  outro: true },
];
/* Kệ sách: 4 ngăn, đáy mỗi ngăn (y logic) và tâm x */
const SHELF_SLOTS = [{ bottom: 40, cx: 247 }, { bottom: 66, cx: 236 }, { bottom: 92, cx: 253 }];   // giá 3 tầng lệch nhau
const SHELF_CX = 247;
const SHELF_OPTIONS = [["", "Trống"], ["clock", "Đồng hồ Pomodoro"], ["plant", "Chậu cây"], ["cactus", "Xương rồng"], ["books", "Chồng sách"], ["frame", "Khung ảnh"], ["candle", "Nến"]];
const SHELF_CLOCK = { w: 24, h: 12 };
/* Ngăn đặt đồ của phòng ngủ: giá treo tường (s0-s2) và ngăn trên tủ đầu giường (c) */
const SHELF_ALL = ["", "clock", "plant", "cactus", "books", "frame", "candle", "fan", "diffuser", "vinyl", "musicbox", "radio"];
const SLOTS = {
  s0: { name: "Giá · ngăn 1", cx: 40, bottom: 40, opts: SHELF_ALL },
  s1: { name: "Giá · ngăn 2", cx: 70, bottom: 66, opts: SHELF_ALL },
  s2: { name: "Giá · ngăn 3", cx: 40, bottom: 92, opts: SHELF_ALL },
  c:  { name: "Ngăn trên tủ", cx: 294, bottom: 146, opts: ["", "radio", "vinyl", "musicbox"] },
};

/* ============================================================
   CÔNG THỨC SPATIAL AUDIO (PRD mục 5.2)
   ============================================================ */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function spatial(x, y, L) {
  L = L || LISTENERS.study;
  const d = Math.hypot(x - L.x, y - L.y);
  return { d, gain: Math.max(0.15, 1 - d / D_MAX), pan: clamp((x - L.x) / Math.max(40, x < L.x ? L.x : W - L.x), -1, 1) };
}

/* ============================================================
   TRẠNG THÁI
   ============================================================ */
function uid() { return Math.random().toString(36).slice(2, 9); }
function num(v, d) { return typeof v === "number" && isFinite(v) ? clamp(v, 0, 1000) : d; }
function loadAud(o, d) {
  if (!o || typeof o !== "object") return d;
  return { on: !!o.on, vol: clamp(num(o.vol, d.vol), 0, 1), track: clamp(o.track | 0, 0, 2) };
}
function DEFAULT_BED() {
  return { weather: "stars", curtain: "open", windowOn: true, windowVol: 0.5, lampOn: true,
    clock: { on: false, vol: 0.4 }, items: [
    { id: uid(), type: "radio",    x: 284, y: 134, on: false, vol: 0.5, track: 0 },
    { id: uid(), type: "diffuser", x: 287, y: 124 - 16, on: true, vol: 0.4, track: 0 },
    { id: uid(), type: "cat",      x: 206, y: 92 - 13, on: true, vol: 0.5, track: 0 },
  ] };
}
function loadBed(b, d) {
  if (!b || typeof b !== "object") return d;
  const items = Array.isArray(b.items) ? b.items.filter(i => i && BED_ITEM_TYPES.has(i.type)).map(i => {
    const t = TYPES[i.type], sl = SLOTS[i.slot];   // bản cũ: đồ nằm trong "ngăn" → đổi thành vị trí tự do trên giá
    return { id: String(i.id || uid()), type: i.type, x: sl ? sl.cx - t.w / 2 : num(i.x, 100), y: sl ? sl.bottom - t.h : num(i.y, 100),
      on: i.on !== false, vol: clamp(num(i.vol, t.vol ?? 0.5), 0, 1), track: i.track | 0, art: i.art, coat: i.type === "cat" ? clamp(i.coat | 0, 0, CAT_COATS.length - 1) : undefined };
  }) : d.items;
  if (Array.isArray(b.shelf)) b.shelf.slice(0, 3).forEach((v, i) => {   // bản cũ: đồ đặt theo ngăn → đổi thành đồ vật thật
    const t = TYPES[v], sl = SLOTS["s" + i];
    if (t && BED_ITEM_TYPES.has(v) && !(v === "clock" && items.some(x => x.type === "clock"))) items.push({ id: uid(), type: v, x: sl.cx - t.w / 2, y: sl.bottom - t.h, on: v !== "clock", vol: t.vol ?? 0.5, track: 0 });
  });
  fixArt(items);
  return {
    weather: ["stars", "rain", "wind"].includes(b.weather) ? b.weather : "stars",
    curtain: ["open", "half", "closed"].includes(b.curtain) ? b.curtain : "open",
    windowOn: b.windowOn !== false, windowVol: clamp(num(b.windowVol, 0.5), 0, 1), lampOn: b.lampOn !== false,
    clock: { on: !!(b.clock && b.clock.on), vol: clamp(num(b.clock && b.clock.vol, 0.4), 0, 1) },
    items,
  };
}
function loadOut(o, d) {
  if (!o || typeof o !== "object") return d;
  return { scene: SCENE_IDS.includes(o.scene) ? o.scene : d.scene, on: o.on !== false, vol: clamp(num(o.vol, d.vol), 0, 1) };
}
const DEFAULT_STATE = () => ({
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
function loadState() {
  const d = DEFAULT_STATE();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    const items = Array.isArray(s.items) ? s.items.filter(i => i && STUDY_TYPES.has(i.type)).map(i => ({
      id: String(i.id || uid()), type: i.type, x: num(i.x, 100), y: num(i.y, 100),
      on: i.on !== false, vol: clamp(num(i.vol, TYPES[i.type].vol ?? 0.5), 0, 1), track: i.track | 0, art: i.art, coat: i.type === "cat" ? clamp(i.coat | 0, 0, CAT_COATS.length - 1) : undefined,
    })) : d.items;
    ["lamp", "cup"].forEach(k => { if (!items.some(i => i.type === k)) items.push(d.items.find(i => i.type === k)); });
    {   // lò sưởi dịch lên 16 px: đồ đang đứng trên mặt lò cũ (đáy y = 56) dời lên mặt lò mới (đáy y = 40)
      const fx0 = s.fireSide === "left" ? 8 : 274, fx1 = fx0 + 44;
      items.forEach(i => { const t = TYPES[i.type], cx = i.x + t.w / 2; if (Math.abs(i.y + t.h - 56) < 0.5 && cx >= fx0 && cx <= fx1) i.y -= 16; });
    }
    if (!items.some(i => i.type === "bigplant") && !(s.ver >= 3)) items.push(d.items.find(i => i.type === "bigplant"));   // chậu cây góc phòng giờ là đồ vật di chuyển được
    if (Array.isArray(s.shelf)) s.shelf.slice(0, 3).forEach((v, i) => {   // bản cũ: kệ sách có 3 ngăn chọn đồ → đổi thành đồ vật đặt trên giá
      const ok = ["clock", "plant", "cactus", "books", "frame", "candle"], t = TYPES[v];
      if (t && ok.includes(v) && !(v === "clock" && items.some(x => x.type === "clock")))
        items.push({ id: uid(), type: v, x: SHELF_SLOTS[i].cx - t.w / 2, y: SHELF_SLOTS[i].bottom - t.h, on: v !== "clock" || !s.clock || s.clock.on !== false, vol: v === "clock" ? clamp(num(s.clock && s.clock.vol, 0.4), 0, 1) : 0.5, track: 0 });
    });
    fixArt(items);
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
  } catch (e) { return d; }
}
const state = loadState();
/* Pomodoro theo vòng: Focus → nghỉ ngắn, lặp lại; đủ số phiên của nhịp thì nghỉ dài (areas/study/engine/pomodoro.ts). Nhịp đã chọn lưu riêng ở POMO_KEY. */
const POMO_KEY = "focuspace.pomo.v1";
let pomoCfg = (() => { try { return parseConfig(localStorage.getItem(POMO_KEY)); } catch { return parseConfig(null); } })();
const pomo = { mode: "focus", done: 0, remaining: phaseSeconds(pomoCfg, "focus"), running: false, endAt: 0 };   // mode: focus | short | long; done: số phiên Focus đã xong trong vòng

const $ = id => document.getElementById(id);

/* Điện thoại dựng dọc: xoay cả trang 90° để Căn phòng luôn nằm ngang (html.rot, CSS ở room.css).
   Toạ độ con trỏ và khung chữ nhật đổi sang hệ toạ độ của trang đã xoay qua pt(), box(), vp(). */
const ROT_MQ = window.matchMedia("(orientation: portrait) and (max-width: 720px) and (pointer: coarse)");
function isRot() { return document.documentElement.classList.contains("rot"); }
function applyRot() {
  const de = document.documentElement;
  de.classList.toggle("rot", ROT_MQ.matches);
  de.style.setProperty("--rw", innerHeight + "px"); de.style.setProperty("--rh", innerWidth + "px");
}
applyRot();
if (ROT_MQ.addEventListener) ROT_MQ.addEventListener("change", applyRot); else ROT_MQ.addListener(applyRot);
window.addEventListener("resize", applyRot);
function vp() { return isRot() ? { w: innerHeight, h: innerWidth } : { w: innerWidth, h: innerHeight }; }
function pt(e) { return isRot() ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
function box(el) {
  const r = el.getBoundingClientRect();
  if (!isRot()) return r;
  const left = r.top, top = innerWidth - r.right;
  return { left, top, width: r.height, height: r.width, right: left + r.height, bottom: top + r.width };
}
let saveTimer = 0;
function save(interaction = true) {   // lưu sau 250 ms (không còn chip "Đã lưu" ở header); mỗi lần người dùng đổi phòng/đồ là một tương tác (FR-TEL-01)
  if (interaction) tel.track("interaction");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { console.warn("FocuSpace: trình duyệt chặn lưu cục bộ", e); tel.error("storage_write", String(e)); }
  }, 250);
}

/* ============================================================
   AUDIO ENGINE (Web Audio API — PRD 5.1, 6.2)
   ============================================================ */
const AC = window.AudioContext || window.webkitAudioContext;
const ctx = (() => { try { return AC ? new AC() : null; } catch (e) { tel.error("audio_context_create", String(e)); return null; } })();
if (!AC) tel.error("audio_context_create", "Trình duyệt không hỗ trợ Web Audio");
function masterGainOf() { return state.masterOn ? state.masterVol / 0.8 * 0.75 : 0; }   // 80% = mức gốc (0.75), kéo tới 100% để to hơn
let master = null;
if (ctx) {
  try { ctx.suspend(); } catch (e) {}
  master = ctx.createGain(); master.gain.value = masterGainOf(); master.connect(ctx.destination);
}
/* Chuyển bài nhạc: bài cũ nhỏ dần theo cos, bài mới to dần theo sin (tổng công suất giữ đều, không hụt giữa chừng như chuyển tuyến tính).
   Ghép từ các đoạn thẳng ngắn thay cho setValueCurveAtTime để ramp()/powerRamp() sau đó vẫn hủy được lịch cũ khi người dùng đổi bài liên tục. */
const LOFI_XF = 1.5;
function powerRamp(param, v, t) {
  if (!ctx) return;
  const now = ctx.currentTime, v0 = param.value, N = 12;
  param.cancelScheduledValues(now);
  param.setValueAtTime(v0, now);
  for (let k = 1; k <= N; k++) {
    const x = k / N, w = v > v0 ? Math.sin(Math.PI / 2 * x) : 1 - Math.cos(Math.PI / 2 * x);
    param.linearRampToValueAtTime(v0 + (v - v0) * w, now + x * t);
  }
}
function ramp(param, v, t) {
  if (!ctx) return;
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(v, now + t);
}

/* Âm nền: nguồn phát nhạc / tích tắc / ngoài cửa sổ / lò sưởi — to đều mọi vị trí, nghe đều hai tai (không tính khoảng cách, trái/phải) */
const BG_GAIN = 0.8;
class Emitter {
  constructor(x, y, hp, out, L, bg) {
    this.L = L || LISTENERS.study; this.out = out || master; this.bg = !!bg; this.scale = 1;   // scale: hệ số âm lượng riêng của nguồn (mèo 1/15, máy xông 1/10, khung cảnh 1/2)
    this.x = x; this.y = y; this.cur = null; this.sp = this.calc(x, y);
    if (!ctx) return;
    this.input = ctx.createGain();
    let n = this.input;
    if (hp) { // Highpass 120Hz chống "Frequency Mud" (PRD mục 9)
      this.hp = ctx.createBiquadFilter(); this.hp.type = "highpass"; this.hp.frequency.value = 120;
      n.connect(this.hp); n = this.hp;
    }
    this.user = ctx.createGain(); this.user.gain.value = 0;   // ToggleState × UserSlider
    this.dist = ctx.createGain();                              // Distance Attenuation
    this.panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    n.connect(this.user); this.user.connect(this.dist);
    if (this.panner) { this.dist.connect(this.panner); this.panner.connect(this.out); } else this.dist.connect(this.out);
    this.setPos(x, y, true);
  }
  play(buf, xf = 0.3) {   // xf: thời gian chuyển từ bộ đệm cũ sang mới (giây); đổi bài nhạc dùng LOFI_XF
    if (!ctx || !buf) return;
    if (this.cur && this.cur.s.buffer === buf) return;
    const now = ctx.currentTime, t = this.cur ? xf : 0.3;   // bật lần đầu (chưa có bộ đệm cũ) vẫn vào trong 0,3 giây
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(g); g.connect(this.input); s.start(now);
    if (t > 0.3) powerRamp(g.gain, 1, t); else { g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + t); }
    if (this.cur) {
      const o = this.cur;
      if (t > 0.3) powerRamp(o.g.gain, 0, t); else ramp(o.g.gain, 0, t);
      try { o.s.stop(now + t + 0.05); } catch (e) {}
    }
    this.cur = { s, g, start: now };
  }
  calc(x, y) { return this.bg ? { d: Math.hypot(x - this.L.x, y - this.L.y), gain: BG_GAIN, pan: 0, bg: true } : spatial(x, y, this.L); }
  setLevel(on, vol) { if (ctx) ramp(this.user.gain, on ? vol * this.scale : 0, 0.2); }
  pulse(enable) {   // phát to 2 giây rồi giảm âm lượng ngẫu nhiên 0.5–2 giây (dùng cho tiếng mèo)
    if (!ctx) return;
    const g = this.input.gain;
    if (!enable) { clearTimeout(this.pt); this.pt = 0; ramp(g, 1, 0.1); return; }
    if (this.pt) return;
    const step = isOn => {
      ramp(g, isOn ? 1 : 0.25, 0.3);   // 2 giây to, rồi nhỏ lại 0.5–2 giây (không ngắt hẳn)
      this.pt = setTimeout(() => step(!isOn), (isOn ? 2 : 0.5 + Math.random() * 1.5) * 1000);
    };
    step(true);
  }
  setPos(x, y, instant) {
    this.x = x; this.y = y; this.sp = this.calc(x, y);
    if (!ctx) return;
    if (instant) { this.dist.gain.value = this.sp.gain; if (this.panner) this.panner.pan.value = this.sp.pan; }
    else { ramp(this.dist.gain, this.sp.gain, 0.15); if (this.panner) ramp(this.panner.pan, this.sp.pan, 0.15); }
  }
  destroy() {
    if (!ctx) return;
    ramp(this.user.gain, 0, 0.2); clearTimeout(this.pt); this.pt = 0;
    const cur = this.cur, nodes = [this.input, this.hp, this.user, this.dist, this.panner];
    setTimeout(() => { try { cur && cur.s.stop(); } catch (e) {} nodes.forEach(n => n && n.disconnect()); }, 300);
  }
  oneShot(buf, gain = 1, viaUser = false) {   // viaUser: đi qua công tắc + âm lượng của nguồn (tiếng tích tắc)
    if (!ctx || !buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g); g.connect(this.user ? (viaUser ? this.user : this.dist) : master); s.start();
  }
}

/* ---------- Âm thanh tổng hợp thủ tục (thay cho file OGG/MP3) ---------- */
const SR = ctx ? ctx.sampleRate : 44100;
function mkBuf(sec, fill, ch = 2) {
  if (!ctx) return null;
  const len = Math.floor(sec * SR), b = ctx.createBuffer(ch, len, SR);
  for (let c = 0; c < ch; c++) fill(b.getChannelData(c), len, c);
  return b;
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function addDrop(d, at, f, amp, dur) {
  const n = Math.floor(dur * SR);
  for (let i = 0; i < n && at + i < d.length; i++) {
    const t = i / SR; d[at + i] += Math.sin(2 * Math.PI * f * t * (1 - t * 4)) * amp * Math.exp(-t / (dur / 5));
  }
}
function rainFill(heavy) {
  return (d, len, c) => {
    const r = rng(11 + c * 7 + (heavy ? 100 : 0)); let p = 0, q = 0;
    for (let i = 0; i < len; i++) { const w = r() * 2 - 1; p = 0.97 * p + 0.03 * w; q = 0.6 * q + 0.4 * w; d[i] = (p * 2.2 + q * 0.25) * (heavy ? 0.55 : 0.4); }
    const drops = heavy ? 260 : 120 * (len / SR) / 6;
    for (let k = 0; k < drops * (len / SR) / 6; k++) addDrop(d, Math.floor(r() * (len - 2000)), 1800 + r() * 3200, (heavy ? 0.12 : 0.08) * r(), 0.012);
  };
}
function stormFill(d, len, c) {
  rainFill(true)(d, len, c);
  const r = rng(77 + c);
  [[3.0, 0.9, 4.5], [8.6, 0.5, 3]].forEach(([at, amp, dec]) => {
    let p = 0, p2 = 0; const s0 = Math.floor(at * SR);
    for (let i = s0; i < len; i++) {
      const t = (i - s0) / SR; const env = Math.min(1, t / 0.25) * Math.exp(-t / dec * 1.6) * (0.75 + 0.25 * Math.sin(t * 9));
      p = 0.985 * p + 0.015 * (r() * 2 - 1); p2 = 0.9 * p2 + 0.1 * p;
      d[i] += p2 * 9 * amp * env;
    }
  });
}
function birdsFill(d, len, c) {
  const r = rng(5 + c); let p = 0;
  for (let i = 0; i < len; i++) { p = 0.995 * p + 0.005 * (r() * 2 - 1); d[i] = p * 0.9 * (0.7 + 0.3 * Math.sin(2 * Math.PI * i / len)); }
  const rc = rng(42);
  for (let g = 0; g < 7; g++) {
    const start = 0.3 + rc() * (len / SR - 1.6), notes = 2 + Math.floor(rc() * 4), base = 2800 + rc() * 1800, gain = (0.05 + rc() * 0.06) * (c ? 0.7 + rc() * 0.6 : 1);
    for (let n = 0; n < notes; n++) {
      const s0 = Math.floor((start + n * 0.11) * SR), dur = 0.07 + rc() * 0.04, n0 = Math.floor(dur * SR), sw = 600 + rc() * 1400; let ph = 0;
      for (let i = 0; i < n0 && s0 + i < len; i++) {
        const t = i / n0; ph += 2 * Math.PI * (base + sw * Math.sin(Math.PI * t)) / SR;
        d[s0 + i] += Math.sin(ph) * Math.sin(Math.PI * t) * gain;
      }
    }
  }
}
function fireFill(d, len, c) {
  const r = rng(3 + c); let p = 0, q = 0;
  for (let i = 0; i < len; i++) { p = 0.996 * p + 0.004 * (r() * 2 - 1); q = 0.8 * q + 0.2 * (r() * 2 - 1); d[i] = p * 3.5 + q * 0.03; }
  const n = Math.floor(len / SR * 22);
  for (let k = 0; k < n; k++) {
    const at = Math.floor(r() * (len - 600)), big = r() < 0.12, l = Math.floor((big ? 0.012 : 0.003 + r() * 0.004) * SR), a = big ? 0.5 : 0.08 + r() * 0.2;
    for (let i = 0; i < l; i++) d[at + i] += (r() * 2 - 1) * a * Math.exp(-i / (l / 3));
  }
}
function staticFill(d, len, c) { const r = rng(9 + c); let p = 0; for (let i = 0; i < len; i++) { p = 0.55 * p + 0.45 * (r() * 2 - 1); d[i] = p * 0.32; } }
function purrFill(d, len, c) {
  const r = rng(21 + c); let p = 0, p2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, cyc = (t / (len / SR)) * 2 * Math.PI, inhale = Math.sin(cyc) > 0;
    const rate = inhale ? 23 : 27, am = Math.pow(Math.abs(Math.sin(Math.PI * rate * t)), 3);
    p = 0.94 * p + 0.06 * (r() * 2 - 1); p2 = 0.85 * p2 + 0.15 * p;
    d[i] = p2 * 3.2 * am * (0.55 + 0.45 * Math.abs(Math.sin(cyc))) * (inhale ? 0.75 : 1);
  }
}
function meowFill(d, len, c) {   // tiếng "meo": cao độ vút lên rồi trượt xuống liên tục tới hết (không giữ nốt cố định ở đuôi), formant "e" → "ow"
  const r = rng(51 + c), dur = len / SR; let ph = 0, jit = 0, br = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, u = t / dur;
    const glide = u < 0.3 ? 480 + 370 * Math.sin(Math.PI / 2 * u / 0.3) : 360 + 245 * (1 + Math.cos(Math.PI * (u - 0.3) / 0.7));
    jit = 0.999 * jit + 0.001 * (r() * 2 - 1);
    const f0 = glide * (1 + 0.012 * Math.sin(2 * Math.PI * 6 * t) + jit * 0.6);   // rung nhẹ + lệch ngẫu nhiên: nghe như giọng, không như còi
    const F = 650 + 1350 * Math.sin(Math.PI * Math.pow(u, 0.7));   // formant: "m" kín → "e" mở → "ow" khép dần
    const env = Math.min(1, t / 0.05) * Math.pow(Math.min(1, (dur - t) / 0.3), 1.5);
    ph += 2 * Math.PI * f0 / SR;
    let v = 0;
    for (let k = 1; k <= 8; k++) v += Math.sin(k * ph + c * 0.3) * Math.exp(-Math.pow(k * f0 - F, 2) / (2 * 450 * 450)) / Math.sqrt(k);
    br += 0.3 * ((r() * 2 - 1) - br);   // hơi thở nhẹ
    d[i] = (v * 0.32 + br * 0.025 * (1 - u) * (1 - u)) * env;   // hơi thở tắt dần về cuối: hết tiếng rè "xì" ở đuôi tiếng meo
  }
}
/* Tiếng rù rù (PRD v5.19, bản "L1 br vừa" rồi "N1" bớt đục, người dùng chọn sau khi nghe thử, đối chiếu một bản ghi mèo thật):
   - mỗi nhịp là một đợt rung mềm gồm 7 âm trầm 110–460 Hz (âm 460 Hz rất nhỏ để bớt đục — bản "N1"), cao độ và pha đổi ngẫu nhiên mỗi nhịp (không vùng vang cố định → không thành tiếng trống,
     không ù đều → không thành tiếng điện); không có tiếng hơi/nhiễu;
   - khoảng 24 nhịp/giây (hít vào 25,5), khoảng cách lệch ±14%, độ to lệch ±25% như mèo thật;
   - "br": mỗi đợt vào nhanh (20% đầu) rồi ra mềm, bên trong có rung con ~60 lần/giây;
   - nhịp thở 3,6 giây: hít vào 40% (nhỏ hơn), thở ra 60%, trũng nhẹ lúc đổi chiều hơi thở.
   Hai kênh dùng cùng hạt ngẫu nhiên để nhịp trùng nhau ở hai tai. Bộ đệm lặp 7,2 giây = 2 nhịp thở. */
const PURR = { rate: 24, rateIn: 25.5, jitter: 0.14, shimmer: 0.25, breath: 3.6, inFrac: 0.4, breathDepth: 0.25, dip: 0.4,
  freqs: [110, 150, 195, 245, 310, 390, 460], tilt: 0.78, spread: 0.12, burst: 1.1, rise: 0.2, trillHz: 60, trillDepth: 0.5, gain: 0.227 };
let purrMemo = null;   // hai kênh giống hệt nhau: dựng một lần, kênh sau chép lại
function softPurrFill(d, len) {
  if (purrMemo && purrMemo.length === len) { d.set(purrMemo); purrMemo = null; return; }
  const P = PURR, r = rng(31), sec = len / SR;
  const breathAt = t => {
    const u = (t % P.breath) / P.breath, inhale = u < P.inFrac, x = inhale ? u / P.inFrac : (u - P.inFrac) / (1 - P.inFrac);
    const turn = Math.min(x, 1 - x) * (inhale ? P.inFrac : 1 - P.inFrac) * P.breath;
    return { inhale, e: (1 - P.breathDepth + P.breathDepth * Math.sin(Math.PI * x)) * (inhale ? 0.8 : 1) * (1 - P.dip * Math.exp(-turn / 0.1)) };
  };
  for (let t = 0; t < sec;) {
    const { inhale, e } = breathAt(t), T = 1 / ((inhale ? P.rateIn : P.rate) * (1 + (r() * 2 - 1) * P.jitter));
    const L = Math.floor(T * P.burst * SR), s0 = Math.floor(t * SR), a = e * (1 + (r() * 2 - 1) * P.shimmer) * P.gain;
    const comp = P.freqs.map((f, k) => [2 * Math.PI * f * (1 + (r() * 2 - 1) * P.spread) / SR, r() * 2 * Math.PI, Math.pow(P.tilt, k) * (0.7 + 0.6 * r())]);
    const th = 2 * Math.PI * P.trillHz * (1 + (r() * 2 - 1) * 0.15) / SR, tp = r() * 2 * Math.PI;
    for (let k = 0; k < L && s0 + k < len; k++) {
      const x = k / L;
      const w = x < P.rise ? Math.sin(Math.PI / 2 * x / P.rise) ** 2 : Math.cos(Math.PI / 2 * (x - P.rise) / (1 - P.rise)) ** 2;
      const trill = 1 - P.trillDepth * (0.5 + 0.5 * Math.cos(th * k + tp));
      let v = 0; for (const [w0, p, g] of comp) v += g * Math.sin(w0 * k + p);
      d[s0 + k] += v * w * trill * a;
    }
    t += T;
  }
  purrMemo = Float32Array.from(d);
}
function softTickFill(f) {   // tiếng "tách" trầm và êm (~1,1 kHz), ngắn, nhỏ — thay tiếng tích tắc 3,1 kHz cũ
  return (d, len, c) => {
    const r = rng(31 + c + f); let p = 0;
    for (let i = 0; i < len; i++) { const t = i / SR; p += 0.35 * ((r() * 2 - 1) - p); d[i] = (Math.sin(2 * Math.PI * f * t) * 0.16 + p * 0.05) * Math.exp(-t / 0.006); }
  };
}
function flipFill(d, len, c) {
  const r = rng(51 + c); let p = 0;
  for (let i = 0; i < len; i++) { const t = i / len; p = 0.5 * p + 0.5 * (r() * 2 - 1); const env = Math.pow(Math.sin(Math.PI * t), 2) * (0.6 + 0.4 * Math.sin(t * 18)); d[i] = p * 0.25 * env; }
}
function clickFill(d, len, c) { for (let i = 0; i < len; i++) { const t = i / SR; d[i] = Math.sin(2 * Math.PI * 1800 * t) * 0.25 * Math.exp(-t / 0.004); } }
function bellFill(d, len) {
  [[0, 1], [0.9, 0.8]].forEach(([at, a]) => {
    const s0 = Math.floor(at * SR);
    for (let i = s0; i < len; i++) { const t = (i - s0) / SR; d[i] += a * Math.exp(-t / 0.9) * (0.25 * Math.sin(2 * Math.PI * 784 * t) + 0.1 * Math.sin(2 * Math.PI * 784 * 2.76 * t) * Math.exp(-t / 0.3) + 0.05 * Math.sin(2 * Math.PI * 784 * 5.4 * t) * Math.exp(-t / 0.15)); }
  });
}

/* H12 — Tuấn Hưng (tối ưu Lighthouse /room). Âm thanh tổng hợp chỉ dựng sau cú nhấp/phím đầu tiên (trình duyệt cũng chỉ cho phát tiếng từ lúc đó), mỗi bộ đệm dựng khi
   được dùng lần đầu rồi giữ lại: mở trang không còn tác vụ dài nhiều giây trên luồng chính (Lighthouse: Total Blocking Time). */
let audioWanted = false;
const BUF = {};
function lazyBuf(defs) {
  if (!ctx) return;
  Object.entries(defs).forEach(([k, make]) => { let v = null; Object.defineProperty(BUF, k, { enumerable: true, get: () => v || (audioWanted ? (v = make()) : null) }); });
}
lazyBuf({
  clear: () => mkBuf(8, birdsFill), rain: () => mkBuf(6, rainFill(false)), storm: () => mkBuf(12, stormFill),
  fire: () => mkBuf(6, fireFill), tv: () => mkBuf(3, staticFill), cat: () => mkLoopBuf(7.2, softPurrFill), meow: () => mkBuf(0.75, meowFill), tick: () => mkBuf(0.06, softTickFill(1150)), tock: () => mkBuf(0.06, softTickFill(950)),
  flip: () => mkBuf(0.35, flipFill), click: () => mkBuf(0.05, clickFill), bell: () => mkBuf(3.2, bellFill, 1),
});

async function renderLofi(def, idx, crackle) {   // crackle: tiếng rè rãnh đĩa (chỉ đĩa than)
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return null;
  const beat = 60 / def.bpm, barLen = beat * 4, nBars = LOFI_FORM.reduce((n, sec) => n + sec.bars, 0), dur = barLen * nBars;
  const oc = new OAC(2, Math.floor(dur * SR), SR);
  const out = oc.createGain(); out.gain.value = 0.5;
  const lp = oc.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200; lp.connect(out); out.connect(oc.destination);
  const r = rng(300 + idx);
  const noise = oc.createBuffer(1, SR, SR); { const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1; }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const tone = (f, t, len, a, type = "sine", vib = 0) => {
    const o = oc.createOscillator(); o.type = type; o.frequency.value = f;
    if (vib) { const l = oc.createOscillator(), lg = oc.createGain(); l.frequency.value = 5; lg.gain.value = f * vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len + 0.05); }
    const g = oc.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t + len + 0.05);
  };
  const nz = (t, len, a, type, f) => {
    const s = oc.createBufferSource(); s.buffer = noise; const fl = oc.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const g = oc.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, r() * 0.5); s.stop(t + len + 0.02);
  };
  const kick = (t, a = 0.5) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32); };
  const LEAD = {   // tiếng giai điệu: phím điện (keys), sáo (flute), chuông nhỏ (bell)
    keys:  (f, t, len) => { tone(f, t, len, 0.05); tone(f * 2, t, len * 0.4, 0.012, "triangle"); },
    flute: (f, t, len) => tone(f, t + 0.03, len, 0.035, "triangle", 0.006),
    bell:  (f, t, len) => { tone(f * 2, t, len * 1.4, 0.03); tone(f * 4.01, t, len * 0.5, 0.006); },
  }[def.lead] || ((f, t, len) => tone(f, t, len, 0.05));
  const DRUM = {   // kiểu trống theo ô nhịp (b: phách 0–3)
    lazy:  (t, b) => { if (b === 0) kick(t); if (b === 2) kick(t + beat * 0.5, 0.4); if (b === 1 || b === 3) nz(t, 0.16, 0.12, "bandpass", 1800); nz(t, 0.04, 0.03, "highpass", 7000); nz(t + beat * 0.58, 0.035, 0.018, "highpass", 7000); },
    swing: (t, b) => { if (b === 0 || b === 2) kick(t); if (b === 1 || b === 3) nz(t, 0.14, 0.1, "bandpass", 2000); nz(t, 0.04, 0.03, "highpass", 7000); nz(t + beat * 0.66, 0.035, 0.022, "highpass", 7500); },
    soft:  (t, b) => { if (b === 0) kick(t, 0.38); if (b === 2) nz(t, 0.2, 0.08, "bandpass", 1500); nz(t + beat * 0.5, 0.03, 0.015, "highpass", 7000); },
    brush: (t, b) => { if (b === 0) kick(t, 0.22); nz(t, 0.22, 0.02, "bandpass", 3000); },
    none:  () => {},
  }[def.drums] || (() => {});
  const RHY = { a: [[0, 1], [1.5, 0.5], [2, 1.5], [3.5, 0.5]], b: [[0, 0.5], [0.5, 0.5], [1, 1], [2.5, 1.5]] };   // nhịp giai điệu (phách bắt đầu, độ dài)
  const melody = (motif, ch, barIdx, t0, fade) => {   // cùng motif + cùng ô nhịp => cùng nốt, nên hai đoạn A giống nhau
    const mr = rng(def.seed * 97 + (motif === "a" ? 0 : 50) + barIdx), tones = ch.map(m => m + 12).concat(ch[0] + 14, ch[0] + 24);
    RHY[motif].forEach(([at, len], k) => { if (k === 3 && barIdx % 2) return; LEAD(mtof(tones[Math.floor(mr() * tones.length)]), t0 + at * beat, len * beat * 1.1 * fade); });
  };
  let bar = 0;
  LOFI_FORM.forEach(sec => {
    for (let i = 0; i < sec.bars; i++, bar++) {
      const ch = (sec.prog === "B" ? def.chordsB : def.chords)[sec.outro ? (i ? 0 : 2) : i % 4], t0 = bar * barLen;
      const fade = sec.outro ? (i ? 0.45 : 0.75) : sec.intro ? 0.8 : 1;   // mở đầu và kết nhỏ hơn
      ch.forEach((m, k) => { tone(mtof(m), t0 + k * 0.025, beat * 3.6, 0.07 * fade); tone(mtof(m) * 2, t0 + k * 0.025, beat * 1.2, 0.012 * fade, "triangle"); });
      if (!sec.intro) { tone(mtof(ch[0] - 24), t0, beat * 1.8, 0.16 * fade); tone(mtof(ch[0] - 24), t0 + beat * 2, beat * 1.6, 0.13 * fade); }
      tone(mtof(ch[0] - 12), t0 + beat * 2.5, beat * 1.2, 0.04 * fade, "triangle");
      if (sec.mel) melody(sec.mel, ch, i, t0, fade);
      if (sec.drums) for (let b = 0; b < 4; b++) DRUM(t0 + b * beat, b);
    }
  });
  if (crackle) for (let k = 0; k < dur * 6; k++) nz(r() * dur, 0.006, 0.02 + r() * 0.03, "highpass", 3000);   // tiếng rè rãnh đĩa
  return oc.startRendering();
}

/* Bài Lo-fi dựng khi cần (bài đang chọn), không dựng cả 6 bài một lúc để tiết kiệm bộ nhớ.
   kind "lofi": tai nghe + radio (không rè); "sleep": đĩa than (có tiếng rè). */
const lofiCache = { lofi: [], sleep: [] }, lofiPending = {};
let lofiRecent = [];   // khóa bài theo thứ tự dùng gần nhất: ngoài các bài đang dùng, giữ thêm 1 bài vừa nghe để quay lại phát ngay
/* Nút bài đang chọn trong popover hiện "Đang chuẩn bị…" khi bài đó còn đang dựng. */
function renderTrackBusy() {
  document.querySelectorAll(".pop [data-t][data-kind]").forEach(b => {
    b.setAttribute("aria-busy", String(b.getAttribute("aria-pressed") === "true" && !!lofiPending[b.dataset.kind + b.dataset.t]));
  });
}
function lofiInUse() {
  const u = new Set(["lofi" + (state.headphone.track | 0)]);
  const all = state.items.concat(state.bed.items);
  all.forEach(d => { if (d.type === "radio") u.add("lofi" + (d.track | 0)); if (d.type === "vinyl") u.add("sleep" + (d.track | 0)); });
  return u;
}
function lofiBuf(kind, i) {
  i = clamp(i | 0, 0, 2);
  const key = kind + i;
  lofiRecent = [key].concat(lofiRecent.filter(k => k !== key));
  if (lofiCache[kind][i]) return lofiCache[kind][i];
  if (!ctx || !audioWanted || lofiPending[key]) return null;
  lofiPending[key] = renderLofi((kind === "sleep" ? SLEEP_LOFI : LOFI)[i], (kind === "sleep" ? 10 : 0) + i, kind === "sleep").then(b => {
    delete lofiPending[key];
    renderTrackBusy();
    if (!b) return;
    lofiCache[kind][i] = b;
    const u = lofiInUse(), keep = lofiRecent.find(k => !u.has(k) && lofiCache[k.slice(0, -1)][+k.slice(-1)]);   // bỏ bài không còn dùng khỏi bộ nhớ, trừ 1 bài vừa nghe
    ["lofi", "sleep"].forEach(k => lofiCache[k].forEach((x, j) => { if (x && !u.has(k + j) && k + j !== keep) lofiCache[k][j] = null; }));
    applyHeadphone(); applyRadio(); itemsById.forEach(o => { if (o.data.type === "vinyl") applyItemAudio(o); });
  }).catch(() => { delete lofiPending[key]; renderTrackBusy(); });
  return null;
}

let audioReady = false;
function unlockAudio() {
  if (!ctx || audioReady) return;
  if (!audioWanted) { audioWanted = true; setTimeout(startAudio, 0); }
  ctx.resume().then(() => {
    audioReady = true;
    const note = document.getElementById("sleepNote"); if (note) note.hidden = true;   // âm thanh trở lại sau khi hết giờ ngủ (AC-06.2)
  }).catch(e => tel.error("audio_context_resume", String(e)));
}
document.addEventListener("pointerdown", unlockAudio, true);
document.addEventListener("keydown", unlockAudio, true);
if (!ctx) console.warn("FocuSpace: trình duyệt không hỗ trợ Web Audio");

/* ============================================================
   PIXEL HELPERS
   ============================================================ */
function R(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); }
function disc(c, cx, cy, rx, ry, col) {
  ry = ry ?? rx; c.fillStyle = col;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) c.fillRect(x, y, 1, 1);
    }
}
const DIGITS = { "0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001111" };
function drawText(c, str, x, y, col) {
  for (const ch of str) {
    if (ch === ":") { R(c, x, y + 1, 1, 1, col); R(c, x, y + 3, 1, 1, col); x += 2; continue; }
    if (ch === " ") { x += 2; continue; }
    const g = DIGITS[ch]; if (!g) continue;
    for (let i = 0; i < 15; i++) if (g[i] === "1") R(c, x + (i % 3), y + ((i / 3) | 0), 1, 1, col);
    x += 4;
  }
}

/* ============================================================
   LỚP TĨNH (vẽ một lần — PRD 6.1)
   ============================================================ */
function drawPainting(c, x, y) {   // tranh phong cảnh 52×40 (gấp đôi tranh cũ): núi tuyết, rừng thông, hồ phản chiếu hoàng hôn
  R(c, x + 1, y + 2, 52, 40, "rgba(0,0,0,.28)");
  R(c, x, y, 52, 40, "#2b1a10"); R(c, x + 1, y + 1, 50, 38, "#c9a24a"); R(c, x + 1, y + 1, 50, 1, "#f0d27a"); R(c, x + 1, y + 1, 1, 38, "#e0bc5e"); R(c, x + 50, y + 2, 1, 37, "#8a6a2a"); R(c, x + 2, y + 38, 49, 1, "#8a6a2a");
  R(c, x + 4, y + 4, 44, 32, "#7a5a2a"); R(c, x + 5, y + 5, 42, 30, "#efe3c8");
  const ix = x + 7, iy = y + 7, iw = 38;
  c.save(); c.beginPath(); c.rect(ix, iy, iw, 26); c.clip();   // hình vẽ không tràn ra viền giấy trắng
  ["#4f6fb0", "#7a86c0", "#c58aa0", "#f2a56e", "#f8c98a"].forEach((col, i) => R(c, ix, iy + Math.floor(i * 3.5), iw, 4, col));
  disc(c, ix + 27, iy + 14, 6, 6, "rgba(255,240,190,.35)"); disc(c, ix + 27, iy + 14, 4, 4, "#fff0b8");
  [[5, 12], [9, 9]].forEach(([bx, by]) => { R(c, ix + bx, iy + by, 1, 1, "#3a2a44"); R(c, ix + bx + 1, iy + by + 1, 1, 1, "#3a2a44"); R(c, ix + bx + 2, iy + by, 1, 1, "#3a2a44"); });
  for (let dx = 0; dx < iw; dx++) {   // núi tuyết: đỉnh chính bên trái, đỉnh phụ bên phải
    const h = Math.round(Math.max(15 - Math.abs(dx - 12) * 0.85, 9 - Math.abs(dx - 31) * 0.8, 6 - Math.abs(dx - 3) * 0.7)), top = iy + 17 - h, lit = dx <= 12 || (dx > 22 && dx <= 31), sn = Math.max(2, Math.round(h * 0.4));
    if (h <= 0) continue;
    R(c, ix + dx, top, 1, sn, lit ? "#fff6e0" : "#d3cfe6"); R(c, ix + dx, top + sn, 1, h - sn, lit ? "#8a6f8a" : "#4a4a78");
  }
  for (let dx = 0; dx < iw; dx += 3) { const th = 4 + (dx * 7) % 3; for (let k = 0; k < th; k++) R(c, ix + dx - (k >> 1) + 1, iy + 17 + 1 - th + k, 1 + (k >> 1) * 2, 1, k % 2 ? "#1d3a42" : "#264a52"); }   // rừng thông
  R(c, ix, iy + 18, iw, 8, "#6f93bd");
  [["#7fa8c8", 18], ["#6f93bd", 20], ["#5d82ad", 22], ["#4f78a0", 24]].forEach(([col, ry]) => R(c, ix, iy + ry, iw, 2, col));
  for (let k = 0; k < 6; k++) R(c, ix + 24 + (k % 2) * 2, iy + 19 + k, 6 - (k % 3) * 2, 1, "#ffe3a0");   // vệt nắng trên hồ
  for (let dx = 2; dx < 20; dx += 4) R(c, ix + dx, iy + 19 + (dx % 3) * 2, 3, 1, "#264a52");   // bóng rừng phản chiếu
  c.restore();
  R(c, x + 5, y + 5, 42, 1, "#c9b88e"); R(c, x + 5, y + 34, 42, 1, "#d8cba4"); R(c, x + 6, y + 6, 40, 1, "#3a2a1a"); R(c, x + 6, y + 33, 40, 1, "#3a2a1a");
}
const STUDY_RUGS = [{ n: "Đỏ rượu", a: "#6a3030", b: "#7d3a35", c: "#a35a44", d: "#5a2828" }, { n: "Xanh rêu", a: "#2f4a3a", b: "#3b5d49", c: "#8fc09a", d: "#243a2d" }, { n: "Xanh lam", a: "#27384f", b: "#34506f", c: "#9fc3e8", d: "#1d2b3d" }, { n: "Kem len", a: "#8a7360", b: "#a68f78", c: "#efe0c6", d: "#6e5a49" }];
function drawStudyRug(c) {   // thảm dưới bàn: 4 họa tiết, đổi được như thảm phòng ngủ
  const g = STUDY_RUGS[state.studyRug] || STUDY_RUGS[0], k = state.studyRug | 0, x0 = 66, y0 = 150, x1 = 254, y1 = 176;
  R(c, x0, y0, x1 - x0, y1 - y0, g.a); R(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, g.b);
  if (k === 0) { for (let x = 72; x < 248; x += 8) { R(c, x, 155, 4, 2, g.c); R(c, x + 4, 169, 4, 2, g.c); } R(c, 70, 160, 180, 1, g.d); R(c, 70, 164, 180, 1, g.d); }
  else {
    for (let y = y0 + 6; y < y1 - 6; y += 6) for (let x = x0 + 8; x < x1 - 10; x += 8) {
      if (k === 1) { if (((x + y) / 6 | 0) % 2 === 0) R(c, x, y, 6, 4, g.a); } else if (k === 2) disc(c, x + 3, y + 2, 2, 1.5, g.c); else R(c, x, y + 2, 8, 1, g.c);
    }
    R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.c); R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.c);
  }
  for (let y = y0 + 2; y < y1; y += 4) { R(c, x0 - 2, y, 2, 1, g.c); R(c, x1, y, 2, 1, g.c); }   // tua rua hai đầu
}
function drawStatic(c) {
  const r = rng(7);
  // Tường gỗ
  for (let x = 0; x < W; x += 16) {
    R(c, x, 0, 16, 112, (x / 16) % 2 ? "#4f301e" : "#56351f");
    R(c, x, 0, 1, 112, "#2f1c12");
    for (let k = 0; k < 4; k++) R(c, x + 3 + r() * 10, r() * 100, 1, 4 + r() * 8, "#47291a");
    R(c, x + 8, 8, 1, 1, "#2a180f"); R(c, x + 8, 100, 1, 1, "#2a180f");
  }
  R(c, 0, 0, W, 4, "#3a2216"); R(c, 0, 4, W, 1, "#6e462b");
  R(c, 0, 105, W, 7, "#2f1c12"); R(c, 0, 105, W, 1, "#6e462b");
  // Sàn gỗ
  for (let y = 112, row = 0; y < H; y += 8, row++) {
    R(c, 0, y, W, 8, row % 2 ? "#6f4527" : "#784b2b");
    R(c, 0, y, W, 1, "#4a2e1a");
    for (let x = (row * 37) % 60; x < W; x += 60) R(c, x, y, 1, 8, "#4a2e1a");
  }
  drawStudyRug(c);
  // Khung cửa sổ — đặt chính giữa tường (tâm x = 160)
  R(c, 118, 12, 84, 64, "#2b1a10"); R(c, 120, 14, 80, 60, "#8a5a35"); R(c, 121, 15, 78, 1, "#a8744a");
  R(c, 116, 74, 88, 4, "#a06e44"); R(c, 116, 74, 88, 1, "#c08a5a"); R(c, 116, 78, 88, 2, "#4e2f1b");
  // Tranh treo tường bên trái
  drawPainting(c, state.fireSide === "left" ? 58 : 40, 24);   // lò sưởi sang trái thì dời tranh sang phải để không bị che
  // Giá treo tường 3 tầng, độ dài và vị trí lệch nhau
  const sh = (x0, x1, y) => { R(c, x0, y, x1 - x0, 3, "#86552f"); R(c, x0, y, x1 - x0, 1, "#a8744a"); R(c, x0, y + 3, x1 - x0, 1, "#2b190f"); R(c, x0 + 3, y + 4, 2, 5, "#4e2f1b"); R(c, x1 - 5, y + 4, 2, 5, "#4e2f1b"); };
  sh(226, 268, 40); sh(214, 262, 66); sh(236, 270, 92);
  // Lò sưởi — dịch lên FY = 16 px để đáy chân lò nằm ở hàng sàn số 1 (y 112–120) thay vì hàng 3
  c.save(); c.translate(FDX(), -FY);
  R(c, 278, 60, 40, 64, "#7b4a3a");
  for (let y = 62, i = 0; y < 122; y += 4, i++) { R(c, 278, y, 40, 1, "#5a3428"); for (let x = 278 + (i % 2) * 4; x < 318; x += 8) R(c, x, y, 1, 4, "#5a3428"); }
  R(c, 274, 56, 48, 5, "#5c3a23"); R(c, 274, 56, 48, 1, "#86552f");
  R(c, 286, 88, 24, 34, "#120b08"); R(c, 287, 87, 22, 1, "#120b08"); R(c, 289, 86, 18, 1, "#120b08");
  R(c, 284, 86, 2, 36, "#5a3428"); R(c, 310, 86, 2, 36, "#5a3428");
  R(c, 274, 122, 48, 4, "#6a5a52"); R(c, 274, 122, 48, 1, "#8a7a70");
  R(c, 276, 126, 44, 10, "#5c4a42"); R(c, 276, 126, 44, 1, "#7a6a60"); R(c, 276, 135, 44, 1, "#3a2c26");   // chân lò liền khối tới mặt sàn (đáy y = 136 − FY = 120)
  R(c, 282, 50, 6, 6, "#c9a24a"); R(c, 296, 48, 4, 8, "#d8cdb4"); R(c, 297, 46, 2, 2, "#ffd36b");
  c.restore();
  // Ghế (lưng ghế phía sau nhân vật)
  R(c, 144, 78, 32, 4, "#6b4226"); R(c, 144, 78, 32, 1, "#8a5a35");
  R(c, 144, 78, 3, 40, "#4e2f1b"); R(c, 173, 78, 3, 40, "#4e2f1b");
}
/* Bàn hộp: thân kín, không ngăn kéo, che toàn bộ phần dưới của nhân vật và ghế */
function drawDesk(c) {
  R(c, 90, 158, 140, 4, "rgba(0,0,0,.30)");
  R(c, 92, 114, 136, 4, "#a8744a"); R(c, 92, 114, 136, 1, "#c99560"); R(c, 92, 117, 136, 1, "#7a4e2c");
  R(c, 94, 118, 132, 40, "#6b4226");
  R(c, 94, 118, 132, 1, "#4e2f1b"); R(c, 94, 118, 2, 40, "#7a4e2c"); R(c, 224, 118, 2, 40, "#4e2f1b");
  R(c, 94, 155, 132, 3, "#4a2c18"); R(c, 94, 155, 132, 1, "#5c3a23");
  R(c, 102, 124, 116, 27, "#5c3a23"); R(c, 102, 124, 116, 1, "#47291a"); R(c, 102, 124, 1, 27, "#47291a");
  R(c, 102, 150, 116, 1, "#7a4e2c"); R(c, 217, 124, 1, 27, "#7a4e2c");
  const r = rng(99);
  for (let k = 0; k < 14; k++) R(c, 106 + r() * 106, 127 + r() * 21, 6 + r() * 10, 1, "#53341f");
}
const deskCache = document.createElement("canvas"); deskCache.width = W; deskCache.height = H;

/* ============================================================
   SPRITES ĐỒ VẬT (vẽ trong canvas riêng w×h của từng đồ vật)
   ============================================================ */
const SPRITES = {
  radio(c, it, f) { c.clearRect(0, 0, 20, 12); drawRadio0(c, !!it.on, f); },
  tv(c, it, f) {
    c.clearRect(0, 0, 26, 26);
    R(c, 9, 0, 1, 1, "#9a9a9a"); R(c, 10, 1, 1, 2, "#6a6a6a"); R(c, 11, 3, 1, 2, "#6a6a6a");
    R(c, 17, 0, 1, 1, "#9a9a9a"); R(c, 16, 1, 1, 2, "#6a6a6a"); R(c, 15, 3, 1, 2, "#6a6a6a"); R(c, 12, 5, 3, 1, "#3a3a3a");
    R(c, 0, 6, 26, 18, "#6b4226"); R(c, 0, 6, 26, 1, "#8f5f38"); R(c, 0, 23, 26, 1, "#4a2c18");
    R(c, 2, 8, 17, 14, "#1a120c");
    if (it.on) {
      for (let y = 9; y < 21; y++) for (let x = 3; x < 18; x++) {
        const v = Math.random(); R(c, x, y, 1, 1, v < 0.33 ? "#d7e0da" : v < 0.66 ? "#8a948e" : "#3e4844");
      }
      R(c, 3, 9 + (f % 12), 15, 1, "rgba(255,255,255,.35)");
    } else { R(c, 3, 9, 15, 12, "#1f2a26"); R(c, 4, 10, 2, 1, "#3d4d47"); R(c, 4, 11, 1, 1, "#3d4d47"); }
    R(c, 21, 9, 3, 3, "#d9b26a"); R(c, 21, 14, 3, 3, "#b08a4a"); R(c, 22, 10, 1, 1, "#6b4a1a");
    for (let y = 18; y < 22; y += 2) R(c, 20, y, 5, 1, "#4a2c18");
    R(c, 3, 24, 2, 2, "#3a2216"); R(c, 21, 24, 2, 2, "#3a2216");
  },
  headphone(c, it, f) {
    c.clearRect(0, 0, 18, 16);
    R(c, 5, 0, 8, 2, "#2b2b33"); R(c, 3, 1, 2, 2, "#2b2b33"); R(c, 13, 1, 2, 2, "#2b2b33");
    R(c, 2, 3, 2, 4, "#2b2b33"); R(c, 14, 3, 2, 4, "#2b2b33"); R(c, 5, 0, 8, 1, "#4a4a58");
    R(c, 0, 6, 5, 10, "#c9742f"); R(c, 13, 6, 5, 10, "#c9742f");
    R(c, 0, 6, 5, 1, "#e08a3c"); R(c, 13, 6, 5, 1, "#e08a3c");
    R(c, 0, 14, 5, 2, "#3a2216"); R(c, 13, 14, 5, 2, "#3a2216");
    R(c, 4, 8, 1, 5, "#7d3a1c"); R(c, 13, 8, 1, 5, "#7d3a1c");
    const pulse = it.on && (f % 6 < 3);
    R(c, 2, 9, 1, 3, pulse ? "#ffd36b" : "#8a4a22"); R(c, 15, 9, 1, 3, pulse ? "#ffd36b" : "#8a4a22");
  },
  cat(c, it, f) {
    c.clearRect(0, 0, 24, 13);
    const K = CAT_COATS[it.coat | 0] || CAT_COATS[0];   // màu lông đang chọn
    const w = catWake.has(it.id) ? f - catWake.get(it.id) : -1;   // số nhịp (10 FPS) kể từ lúc được bấm
    if (w > CAT_WAKE_END) catWake.delete(it.id);
    const awake = w >= 0 && w <= CAT_WAKE_END, open = awake && w >= 2 && w <= CAT_WAKE_END - 4, up = open ? 1 : 0;
    const br = f % 24 < 12 ? 0 : 0.6;
    disc(c, 13.5, 8, 10, 4.6 + br, K.a);
    disc(c, 5.5, 7.5 - up, 4.2, 3.8, K.a);   // đầu: ngẩng lên 1px khi thức
    R(c, 2, 3 - up, 2, 2, K.a); R(c, 7, 3 - up, 2, 2, K.a); R(c, 2, 2 - up * 2, 1, 1 + up, K.a); R(c, 8, 2 - up * 2, 1, 1 + up, K.a); R(c, 2, 4 - up, 1, 1, K.b); R(c, 8, 4 - up, 1, 1, K.b);
    [11, 14, 17].forEach(x => R(c, x, 4, 1, 3, K.c));
    R(c, 6, 11, 16, 2, K.d); R(c, 5, 11, 2, 1, K.d);
    if (open) {   // mắt mở to, đồng tử dọc nhìn thẳng ra người dùng
      [3, 7].forEach(x => { R(c, x, 6, 2, 2, "#e8d24a"); R(c, x + 1, 6, 1, 2, "#2a1a0a"); R(c, x, 6, 1, 1, "#fff6c8"); });
    } else if (awake) {   // hé mắt (lúc mới thức / lúc buồn ngủ lại)
      [3, 7].forEach(x => { R(c, x, 8, 2, 1, "#e8d24a"); R(c, x, 7, 2, 1, "#5a2e14"); });
    } else { R(c, 3, 8, 2, 1, "#5a2e14"); R(c, 7, 8, 2, 1, "#5a2e14"); }
    R(c, 5, 9 - up, 1, 1, "#e89a8a");
    if (open && w >= CAT_MEOW_AT && w < CAT_MEOW_AT + 8) { R(c, 4, 10 - up, 3, 2, "#5a2e14"); R(c, 5, 11 - up, 1, 1, "#e89a8a"); }   // miệng há "meo"
    if (!awake && it.on && f % 30 < 18) { R(c, 20, 0, 3, 1, "#cfe3ff"); R(c, 21, 1, 1, 1, "#cfe3ff"); R(c, 20, 2, 3, 1, "#cfe3ff"); }
  },
  clock(c, it, f) { c.clearRect(0, 0, 24, 12); drawShelfClock(c, f); },
  lamp(c, it, f) {
    c.clearRect(0, 0, 20, 24);
    R(c, 3, 21, 14, 3, "#2f3b3a"); R(c, 3, 21, 14, 1, "#4a5a58");
    R(c, 9, 6, 2, 15, "#2f3b3a");
    R(c, 3, 0, 14, 2, "#3f6b5f"); R(c, 1, 2, 18, 3, "#3f6b5f"); R(c, 0, 5, 20, 1, "#2f5248"); R(c, 4, 0, 6, 1, "#5f8f80");
    R(c, 2, 6, 16, 1, state.lampOn ? "#ffe7a8" : "#4a4a40");
  },
  cup(c, it, f) {
    c.clearRect(0, 0, 12, 14);
    const a = f % 16 < 8;
    R(c, a ? 4 : 5, 0, 1, 2, "rgba(255,255,255,.38)"); R(c, a ? 6 : 5, 3, 1, 2, "rgba(255,255,255,.28)");
    R(c, 2, 7, 7, 6, "#d8cdb4"); R(c, 2, 7, 7, 1, "#4a2814"); R(c, 3, 7, 5, 1, "#4a2814");
    R(c, 9, 8, 2, 1, "#d8cdb4"); R(c, 10, 9, 1, 2, "#d8cdb4"); R(c, 9, 11, 2, 1, "#d8cdb4");
    R(c, 2, 12, 7, 1, "#b9ad92"); R(c, 0, 13, 12, 1, "#b9ad92");
  },
};
/* Đồ trang trí: vẽ từ gốc (0,0) của chính nó, không clear (dùng được cả trong phòng lẫn trên kệ) */
function tri(c, cx, base, h, col) { for (let k = 0; k < h; k++) { const hw = k >> 1; R(c, cx - hw, base - h + k, hw * 2 + 1, 1, col); } }
const ARTS = [   // 10 tranh nhỏ 12×8 do code tự vẽ (không dùng tranh có bản quyền)
  (c, x, y) => { ["#4a3f8f", "#7a4a96", "#b45a8c", "#e8806a", "#f6b070"].forEach((col, i) => R(c, x, y + i, 12, 1, col)); R(c, x + 4, y + 3, 4, 2, "#ffe9a0"); R(c, x + 5, y + 2, 2, 1, "#ffe9a0"); ["#2f5f9e", "#3f70ac", "#2f5f9e"].forEach((col, i) => R(c, x, y + 5 + i, 12, 1, col)); R(c, x + 5, y + 5, 2, 1, "#f6c58a"); R(c, x + 4, y + 6, 4, 1, "#c98a8a"); },   // hoàng hôn trên biển
  (c, x, y) => { R(c, x, y, 12, 8, "#8fc6ea"); for (let d = 0; d < 12; d++) { const h = Math.round(Math.max(6 - Math.abs(d - 4), 5 - Math.abs(d - 9) * 1.2)); if (h > 0) { R(c, x + d, y + 8 - h, 1, h, "#6a7aa0"); if (h >= 4) R(c, x + d, y + 8 - h, 1, 2, "#f4f8ff"); } } R(c, x, y + 7, 12, 1, "#4a9a52"); },   // núi tuyết
  (c, x, y) => { R(c, x, y, 12, 8, "#16163a"); R(c, x + 8, y + 1, 3, 3, "#f7e08a"); R(c, x + 9, y + 1, 2, 2, "#16163a"); [[2, 1], [5, 2], [3, 4], [10, 5], [6, 4]].forEach(([a, b]) => R(c, x + a, y + b, 1, 1, "#fff6d0")); R(c, x, y + 6, 12, 2, "#0a0a24"); R(c, x + 2, y + 5, 5, 1, "#0a0a24"); },   // đêm trăng
  (c, x, y) => { R(c, x, y, 12, 8, "#a8dcc8"); R(c, x, y + 7, 12, 1, "#3a6a4a"); [[2, 6], [6, 7], [10, 5]].forEach(([cx, h]) => { tri(c, x + cx, y + 7, h, "#1f5a44"); R(c, x + cx, y + 7, 1, 1, "#4a2e1a"); }); },   // rừng thông
  (c, x, y) => { R(c, x, y, 12, 4, "#9fd4f0"); R(c, x + 7, y + 1, 3, 1, "#ffffff"); R(c, x + 8, y, 2, 1, "#ffffff"); R(c, x, y + 4, 12, 4, "#5aaa4a"); [[2, 5, "#e84a5a"], [6, 4, "#f2d36b"], [9, 6, "#ffffff"], [4, 7, "#c78ae0"], [11, 5, "#e84a5a"]].forEach(([a, b, col]) => R(c, x + a, y + b, 1, 1, col)); },   // đồng hoa
  (c, x, y) => { R(c, x, y, 12, 8, "#2f78b8"); R(c, x, y, 12, 2, "#4a92d0"); R(c, x + 3, y + 3, 5, 3, "#f08a3c"); R(c, x + 8, y + 3, 1, 3, "#f08a3c"); R(c, x + 9, y + 2, 1, 5, "#f08a3c"); R(c, x + 4, y + 4, 1, 1, "#111111"); R(c, x + 2, y + 1, 1, 1, "#cfe8ff"); R(c, x + 1, y + 2, 1, 1, "#cfe8ff"); R(c, x, y + 7, 12, 1, "#e6d29a"); },   // cá nhỏ
  (c, x, y) => { R(c, x, y, 12, 8, "#f6d890"); R(c, x + 8, y + 1, 3, 3, "#fff0b0"); R(c, x, y + 5, 12, 3, "#d9a85a"); R(c, x + 3, y + 2, 2, 5, "#4a8a4a"); R(c, x + 1, y + 3, 2, 1, "#4a8a4a"); R(c, x + 1, y + 2, 1, 2, "#4a8a4a"); R(c, x + 5, y + 4, 2, 1, "#4a8a4a"); R(c, x + 6, y + 3, 1, 2, "#4a8a4a"); },   // sa mạc
  (c, x, y) => { R(c, x, y, 12, 8, "#4a8a5a"); R(c, x + 3, y + 1, 6, 3, "#d8403a"); R(c, x + 2, y + 2, 8, 2, "#d8403a"); R(c, x + 4, y + 2, 1, 1, "#ffffff"); R(c, x + 7, y + 1, 1, 1, "#ffffff"); R(c, x + 6, y + 3, 1, 1, "#ffffff"); R(c, x + 5, y + 4, 2, 3, "#efe3c8"); R(c, x, y + 7, 12, 1, "#2f6a3c"); },   // nấm
  (c, x, y) => { R(c, x, y, 12, 8, "#5a3f86"); R(c, x, y, 12, 2, "#473372"); R(c, x + 9, y + 1, 2, 2, "#f7e08a"); [[1, 3, 4], [4, 2, 6], [6, 3, 3], [9, 3, 5]].forEach(([a, w, h]) => R(c, x + a, y + 8 - h, w, h, "#241a45")); [[2, 5], [5, 4], [5, 6], [7, 6], [10, 5]].forEach(([a, b]) => R(c, x + a, y + b, 1, 1, "#ffd870")); },   // phố hoàng hôn
  (c, x, y) => { R(c, x, y, 12, 8, "#f0e2c0"); R(c, x + 3, y + 2, 6, 5, "#e08a3c"); R(c, x + 3, y + 1, 1, 1, "#e08a3c"); R(c, x + 8, y + 1, 1, 1, "#e08a3c"); R(c, x + 4, y + 4, 1, 1, "#222222"); R(c, x + 7, y + 4, 1, 1, "#222222"); R(c, x + 5, y + 5, 2, 1, "#e89a8a"); R(c, x + 1, y + 5, 2, 1, "#b8a37a"); R(c, x + 9, y + 5, 2, 1, "#b8a37a"); },   // mèo cam
];
const DECOR_DRAW = {
  catbed(c) {   // giường mèo: đệm tròn có thành viền
    R(c, 1, 4, 28, 6, "#a8553c"); R(c, 3, 3, 24, 1, "#c9694a"); R(c, 2, 9, 26, 1, "#7a3a28"); R(c, 0, 5, 2, 4, "#c9694a"); R(c, 28, 5, 2, 4, "#8a4430");
    R(c, 4, 4, 22, 3, "#e8c9a0"); R(c, 4, 4, 22, 1, "#f6e3c8"); for (let x = 5; x < 26; x += 4) R(c, x, 8, 2, 1, "#d98872");
  },
  bigplant(c) {   // chậu cây lớn (trước đây là vật cố định ở góc phải phòng học)
    c.save(); c.translate(-296, -125);
    disc(c, 308, 172, 12, 2.5, "rgba(0,0,0,.25)");
    [[308,144,8,11,"#2f6a4a"],[302,140,6,9,"#3f8a5a"],[314,139,6,9,"#3f8a5a"],[308,133,5,8,"#5aa670"],[300,148,5,6,"#3f8a5a"],[316,148,5,6,"#2f6a4a"]].forEach(([x,y,rx,ry,col])=>disc(c,x,y,rx,ry,col));
    R(c, 307, 146, 2, 12, "#2a5a3a");
    R(c, 299, 156, 18, 3, "#b06c46"); R(c, 301, 159, 14, 13, "#9a5a3a"); R(c, 301, 159, 3, 13, "#b06c46"); R(c, 312, 159, 3, 13, "#7a4228");
    c.restore();
  },
  plant(c) {
    R(c, 2, 10, 8, 6, "#b0603a"); R(c, 2, 10, 8, 1, "#c4714a"); R(c, 3, 15, 6, 1, "#8a4a2a");
    R(c, 5, 5, 2, 5, "#4f8a48"); R(c, 1, 6, 4, 2, "#5f9a5a"); R(c, 7, 6, 4, 2, "#5f9a5a");
    R(c, 2, 3, 3, 3, "#5f9a5a"); R(c, 7, 3, 3, 3, "#5f9a5a"); R(c, 4, 0, 4, 4, "#6fae68"); R(c, 5, 1, 1, 2, "#8fd49a");
  },
  cactus(c) {
    R(c, 1, 9, 8, 5, "#b0603a"); R(c, 1, 9, 8, 1, "#c4714a");
    R(c, 3, 1, 4, 8, "#5f9a5a"); R(c, 1, 4, 2, 1, "#5f9a5a"); R(c, 1, 3, 1, 2, "#5f9a5a"); R(c, 7, 5, 2, 1, "#5f9a5a"); R(c, 8, 4, 1, 2, "#5f9a5a");
    R(c, 4, 2, 1, 6, "#7fbf78"); R(c, 4, 0, 2, 1, "#e8968a");
  },
  books(c) {
    R(c, 0, 6, 14, 4, "#3b5f8c"); R(c, 0, 6, 14, 1, "#5a82b0");
    R(c, 1, 3, 12, 3, "#8c3b3b"); R(c, 1, 3, 12, 1, "#b05a5a");
    R(c, 2, 0, 9, 3, "#c9a24a"); R(c, 2, 0, 9, 1, "#e0c070"); R(c, 13, 7, 1, 2, "#efe3c8");
  },
  frame(c, f, it) {   // khung gỗ viền nâu + một tranh pixel ngẫu nhiên (mỗi khung giữ tranh của nó)
    R(c, 0, 0, 14, 10, "#5c3a23"); R(c, 0, 0, 14, 1, "#8a5a35"); R(c, 0, 0, 1, 10, "#7a4e2c"); R(c, 13, 1, 1, 9, "#3e2616"); R(c, 1, 9, 13, 1, "#3e2616");
    ARTS[((it && it.art) | 0) % ART_N](c, 1, 1);
    R(c, 3, 10, 2, 2, "#5c3a23"); R(c, 9, 10, 2, 2, "#5c3a23");
  },
  candle(c, f) {
    if (f % 4 < 2) { R(c, 2, 0, 2, 3, "#ffb04a"); R(c, 2, 1, 2, 2, "#ffd36b"); R(c, 3, 0, 1, 1, "#ff7a3a"); }
    else { R(c, 2, 1, 2, 2, "#ffb04a"); R(c, 2, 2, 2, 1, "#ffd36b"); }
    R(c, 2, 3, 1, 1, "#2a1a14");
    R(c, 1, 4, 4, 8, "#efe3c8"); R(c, 1, 4, 4, 1, "#fff6e0"); R(c, 1, 6, 1, 2, "#d8cdb4");
  },
};
function drawShelfClock(c, f) {
  R(c, 0, 1, 24, 10, "#b5532f"); R(c, 0, 1, 24, 1, "#d77a52"); R(c, 0, 10, 24, 1, "#7d351d");
  R(c, 2, 2, 20, 7, "#3a170c"); R(c, 3, 3, 18, 5, "#16241b");
  const txt = fmt(pomo.remaining).replace(":", (pomo.running && f % 10 >= 5) ? " " : ":");
  drawText(c, txt, 4, 3, pomo.mode === "focus" ? "#9cf0a4" : "#9fd2f2");
  R(c, 2, 11, 3, 1, "#4a2c18"); R(c, 19, 11, 3, 1, "#4a2c18");
}
const catWake = new Map(), CAT_MEOW_AT = 5, CAT_WAKE_END = 34;   // mèo đang thức: id → nhịp bắt đầu (không lưu vào localStorage)
function wakeCat(o) {   // bấm mèo: mở mắt, nhìn người dùng, kêu "meo", rồi ngủ tiếp
  if (catWake.has(o.data.id)) return;
  catWake.set(o.data.id, frame);
  const purr = v => { if (o.em && o.em.cur) ramp(o.em.cur.g.gain, v, v ? 2.5 : 0.15); };   // tắt tiếng rù rù khi mèo thức; ngủ tiếp thì rù rù trở lại thật chậm (2,5 giây), không bật lên đột ngột ngay sau tiếng meo
  purr(0);
  setTimeout(() => {   // ngủ tiếp: rù rù luôn một lượt rồi mới quay lại lịch "im 3–5 phút" (PRD v5.18)
    purr(1);
    if (o.data.on && itemsById.get(o.data.id) === o) catPurrStart(o.em);
  }, CAT_WAKE_END * 100);
  setTimeout(() => {
    if (o.em) o.em.oneShot(BUF.meow, 1.2);
    const b = document.createElement("span"); b.className = "meow"; b.textContent = "Meow!";
    o.el.appendChild(b); setTimeout(() => b.remove(), 1400);
  }, CAT_MEOW_AT * 100);
}
/* ---------- Mèo rù rù theo lượt (PRD v5.18; thời lượng ở areas/items-audio/engine/catPurr.ts) ----------
   Bật mèo hoặc vào phòng thì rù rù ngay một lượt 10–15 giây, rồi im 3–5 phút, lặp lại; mỗi con một lịch riêng.
   Hệ số to/nhỏ của lượt đặt ở em.input.gain, tách khỏi em.cur.g mà wakeCat dùng để tắt tiếng lúc mèo kêu "meo". */
const catPurrSpeed = { on: 1, off: 1 };   // chỉ test E2E đổi để tua nhanh thời gian
function catPurrStart(em) {
  if (!ctx || !em || !em.input) return;
  clearTimeout(em.pt);
  const g = em.input.gain, fade = CatPurr.PURR_FADE_SEC / catPurrSpeed.on;
  if (!em.purring) { g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(0, ctx.currentTime); }
  const burst = () => {
    em.purring = true; em.bursts = (em.bursts || 0) + 1;
    ramp(g, 1, fade);
    em.pt = setTimeout(() => {
      em.purring = false; ramp(g, 0, fade);
      em.pt = setTimeout(burst, CatPurr.purrOffSec() / catPurrSpeed.off * 1000);
    }, CatPurr.purrOnSec() / catPurrSpeed.on * 1000);
  };
  burst();
}
function catPurrStop(em) { if (!em) return; clearTimeout(em.pt); em.pt = 0; em.purring = false; }
function drawItemSprite(o) {
  const t = o.data.type, c = o.ctx;
  if (SPRITES[t]) SPRITES[t](c, o.data, frame);
  else { c.clearRect(0, 0, TYPES[t].w, TYPES[t].h); DECOR_DRAW[t](c, frame, o.data); }
}
function paintType(cv, type, on) {
  const t = TYPES[type]; cv.width = t.w; cv.height = t.h;
  const c = cv.getContext("2d");
  if (SPRITES[type]) SPRITES[type](c, { on }, 0); else DECOR_DRAW[type](c, 0, { art: Math.random() * ART_N | 0 });
}

/* ============================================================
   LỚP HOẠT HỌA (10 FPS — PRD 6.1)
   ============================================================ */
const bgCv = $("bgCv"), animCv = $("animCv"), lightCv = $("lightCv");
const bg = bgCv.getContext("2d"), an = animCv.getContext("2d"), li = lightCv.getContext("2d");
drawStatic(bg);
drawDesk(deskCache.getContext("2d"));

const drops = Array.from({ length: 90 }, () => ({ x: Math.random() * 72, y: Math.random() * 52, s: 3 + Math.random() * 3 }));
const glass = Array.from({ length: 10 }, () => ({ x: Math.random() * 70, y: Math.random() * 50 }));
let flipFrame = -1, blink = false, frame = 0;
const CURT_T = { open: 0, half: 0.5, closed: 1 };
let curtAmt = CURT_T[state.curtain] || 0;   // 0 = rèm mở, 0.5 = che một phần, 1 = đóng kín
let lampObj = null;

function lightningOn() {
  if (state.weather !== "storm") return false;
  let ph;
  if (ctx && audioReady && windowEm.cur) ph = ((ctx.currentTime - windowEm.cur.start) % 12 + 12) % 12;
  else ph = (performance.now() / 1000) % 12;
  return (ph > 2.6 && ph < 2.72) || (ph > 2.82 && ph < 2.9) || (ph > 8.1 && ph < 8.2);
}

function drawWindow(c, f) {
  const gx = 124, gy = 18, gw = 72, gh = 52, w = state.weather;
  c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
  if (w === "clear") {
    R(c, gx, gy, gw, 14, "#79b4dc"); R(c, gx, gy + 14, gw, 12, "#98c8e4"); R(c, gx, gy + 26, gw, 26, "#bfe0ec");
    disc(c, gx + 56, gy + 9, 5, 5, "#ffe58a"); disc(c, gx + 56, gy + 9, 3.5, 3.5, "#fff2b8");
    const cx = (f * 0.25) % (gw + 30) - 20;
    [[cx, 12], [cx + 40, 22]].forEach(([x, y]) => { R(c, gx + x, gy + y, 14, 3, "#ffffff"); R(c, gx + x + 3, gy + y - 2, 7, 2, "#ffffff"); R(c, gx + x + 1, gy + y + 3, 12, 1, "#dfeef5"); });
    R(c, gx, gy + 40, gw, 12, "#6fa05a");
    for (let x = 0; x < gw; x += 6) disc(c, gx + x + 3, gy + 40 - (x % 12 ? 1 : 3), 3.5, 3.5, "#4f8a48");
    const bx = (f * 1.2) % (gw + 20) - 10;
    [[bx, 18], [bx - 7, 21]].forEach(([x, y]) => { const up = f % 4 < 2; R(c, gx + x, gy + y + (up ? 0 : 1), 1, 1, "#33302e"); R(c, gx + x + 1, gy + y + 1, 1, 1, "#33302e"); R(c, gx + x + 2, gy + y + (up ? 0 : 1), 1, 1, "#33302e"); });
  } else if (w === "sunset") {
    R(c, gx, gy, gw, 12, "#7a4f94"); R(c, gx, gy + 12, gw, 8, "#b8628f"); R(c, gx, gy + 20, gw, 6, "#e8847f"); R(c, gx, gy + 26, gw, 6, "#ffb98a");
    disc(c, gx + 40, gy + 31, 13, 13, "rgba(255,190,160,.28)"); disc(c, gx + 40, gy + 31, 9, 9, "#ffd7a3"); disc(c, gx + 40, gy + 31, 6, 6, "#fff0c8");
    const cx = (f * 0.2) % (gw + 40) - 20;
    [[cx, 8, 18], [cx + 40, 16, 14], [cx + 14, 22, 12]].forEach(([x, y, wd], i) => {
      R(c, gx + x, gy + y, wd, 3, i % 2 ? "#f59bb8" : "#ff9fc2"); R(c, gx + x + 3, gy + y - 2, wd - 7, 2, "#ffc7dc"); R(c, gx + x + 1, gy + y + 3, wd - 2, 1, "#d97a9e");
    });
    // Biển lúc hoàng hôn — cùng cách vẽ cảnh Bãi biển ở Sân vườn: vệt nắng đứt đoạn lấp lánh, bọt sóng gợn, mép bờ dâng hạ
    R(c, gx, gy + 31, gw, 11, "#c0587f"); R(c, gx, gy + 35, gw, 7, "#9d4a78"); R(c, gx, gy + 31, gw, 1, "#ffc09a");
    for (let i = 0; i < 5; i++) {   // vệt nắng phản chiếu: vạch ngang đứt đoạn, dài và sáng gần mặt trời, ngắn và cam dần xuống dưới
      const y = gy + 32 + i * 2, w = 18 - i * 3, sh = Math.round(Math.sin(f * 0.12 + i * 1.7)), col = i < 2 ? "#ffe08a" : i < 4 ? "#ffc070" : "#f59a58";
      const gap = 1 + ((i * 7 + (f >> 2)) % 3);   // khe hở chạy qua lại tạo lấp lánh
      R(c, gx + 40 - w / 2 + sh, y, gap + 2, 1, col); R(c, gx + 40 - w / 2 + sh + gap + 3, y, Math.max(1, w - gap - 3), 1, col);
    }
    for (let i = 0; i < 8; i++) if (((f >> 1) + i * 3) % 7 < 3) R(c, gx + 4 + ((i * 13) % 64), gy + 33 + ((i * 5) % 6), 2, 1, "#ffe3c8");   // nắng lấp lánh trên sóng
    for (let k = 0; k < 2; k++) {   // bọt sóng
      const y = gy + 38 + k * 2 + Math.round(Math.sin(f * 0.1 + k * 1.3));
      for (let x = (k * 11) % 20; x < gw; x += 20) R(c, gx + x, y, 9 + k * 3, 1, `rgba(255,240,235,${0.7 - k * 0.25})`);
    }
    R(c, gx, gy + 42, gw, 10, "#e8c89a"); R(c, gx, gy + 47, gw, 5, "#d9b585");
    for (let x = 0; x < gw; x += 9) R(c, gx + x, gy + 46 + (x % 18 ? 1 : 0), 5, 1, "#c99d6a");
    const edge = gy + 42 + Math.round(Math.sin(f * 0.1) * 1.5);   // mép bờ dâng hạ theo nhịp sóng
    R(c, gx, edge, gw, 1, "rgba(255,255,255,.8)"); R(c, gx, edge + 1, gw, 1, "rgba(255,255,255,.35)");
  } else {
    const flash = w === "storm" && lightningOn();
    const sky = w === "storm" ? ["#0d111c", "#131a29", "#1a2234"] : ["#1b2335", "#222c43", "#2b3652"];
    if (flash) { R(c, gx, gy, gw, gh, "#cfdcff"); }
    else { R(c, gx, gy, gw, 18, sky[0]); R(c, gx, gy + 18, gw, 16, sky[1]); R(c, gx, gy + 34, gw, 18, sky[2]); }
    if (flash) { let x = gx + 20 + ((f * 7) % 30), y = gy; while (y < gy + 34) { R(c, x, y, 1, 3, "#fffbe6"); x += (Math.random() < 0.5 ? -1 : 1) * 2; y += 3; } }
    const sil = flash ? "#5a6680" : "#10151f";
    [[0, 14, 16], [14, 10, 22], [24, 12, 13], [36, 16, 19], [52, 9, 25], [61, 11, 15]].forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, h, sil));
    if (!flash) [[3, 40], [17, 34], [19, 38], [27, 44], [40, 37], [43, 41], [55, 32], [64, 42]].forEach(([x, y], i) => R(c, gx + x, gy + y, 1, 1, (i + (f >> 4)) % 5 ? "#f2c46a" : "#7a6a3a"));
    const heavy = w === "storm", n = heavy ? 90 : 50, col = heavy ? "#8ea4c9" : "#93a9cc";
    for (let i = 0; i < n; i++) {
      const d = drops[i]; d.y += d.s * (heavy ? 1.6 : 1.1); d.x += heavy ? 1.2 : 0.3;
      if (d.y > gh) { d.y = -4; d.x = Math.random() * gw; }
      if (d.x > gw) d.x -= gw;
      R(c, gx + d.x, gy + d.y, 1, heavy ? 4 : 3, col);
    }
    glass.forEach(g => { g.y += 0.15; if (g.y > gh) { g.y = 0; g.x = Math.random() * 70; } R(c, gx + g.x, gy + g.y, 1, 2, "rgba(190,210,240,.55)"); });
  }
  R(c, gx + 2, gy + 3, 1, 6, "rgba(255,255,255,.18)"); R(c, gx + 4, gy + 2, 1, 3, "rgba(255,255,255,.12)");
  c.restore();
  R(c, 159, 18, 2, 52, "#8a5a35"); R(c, 124, 43, 72, 2, "#8a5a35"); R(c, 159, 18, 1, 52, "#a8744a");
}

/* Rèm cửa dùng chung cho hai phòng. closed: 0 = mở (gom về hai bên), 0.5 = che một phần, 1 = đóng kín */
const CURTAIN_GEO = {
  study: { rod: [112, 208, 8], x0: 116, x1: 204, top: 10, bottom: 76, minW: 13, tie: 44, cols: ["#5a7a64", "#6f8f78", "#86a890", "#4a6654", "#7fa08a"] },
  bed:   { rod: [118, 202, 9], x0: 122, x1: 198, top: 12, bottom: 74, minW: 12, tie: 42, cols: ["#2c2257", "#3b2f6b", "#5a4a9a", "#241b45", "#6a58b0"] },
};
function curtainPanel(c, x, w, g) {
  for (let i = 0; i < w; i++) {
    const k = (i + x) % 6;
    R(c, x + i, g.top, 1, g.bottom - g.top + (i % 6 < 3 ? 0 : 1), k === 0 ? g.cols[0] : k === 3 ? g.cols[2] : g.cols[1]);
  }
  R(c, x, g.top, w, 1, g.cols[3]); R(c, x, g.top + 1, w, 1, g.cols[4]); R(c, x, g.bottom - 1, w, 1, g.cols[3]);
}
function drawCurtains(c, closed, room) {
  const g = CURTAIN_GEO[room || "study"], mid = (g.x1 - g.x0) / 2, [r0, r1, ry] = g.rod;
  R(c, r0, ry, r1 - r0, 2, "#c9a24a"); R(c, r0, ry, r1 - r0, 1, "#e0c070"); R(c, r0 - 2, ry - 1, 3, 4, "#c9a24a"); R(c, r1 - 1, ry - 1, 3, 4, "#c9a24a");
  const pw = Math.round(g.minW + (mid - g.minW) * closed);
  curtainPanel(c, g.x0, pw, g); curtainPanel(c, g.x1 - pw, pw, g);
  if (closed < 0.4) {
    R(c, g.x0, g.tie, pw, 2, "#c9a24a"); R(c, g.x0, g.tie, pw, 1, "#e0c070");
    R(c, g.x1 - pw, g.tie, pw, 2, "#c9a24a"); R(c, g.x1 - pw, g.tie, pw, 1, "#e0c070");
  }
}
/* ============================================================
   ĐỊNH TUYẾN ÂM THANH THEO PHÒNG + HẸN GIỜ NGỦ
   Emitter → roomOut[phòng] (cross-fade khi đổi phòng) → fade (giảm âm khi hết giờ) → master
   ============================================================ */
const fade = ctx ? ctx.createGain() : null;
const roomOut = { study: null, bed: null, out: null };
if (ctx) { fade.connect(master); ["study", "bed", "out"].forEach(k => { roomOut[k] = ctx.createGain(); roomOut[k].connect(fade); }); }

/* ============================================================
   PHÒNG NGỦ — tĩnh (vẽ một lần mỗi lần vào phòng)
   Bảng màu: #130E26 · #1F173B · #F7D070
   ============================================================ */
const BW = { gx: 130, gy: 18, gw: 60, gh: 50 };   // kính cửa sổ phòng ngủ (bên phải phòng)
const BSHELF = [{ bottom: 40, cx: 40 }, { bottom: 66, cx: 70 }, { bottom: 92, cx: 40 }];
const RUGS = [{ n: "Tím sao", a: "#33265a", b: "#3c2d68", c: "#f7d070" }, { n: "Xanh đêm", a: "#1f3a4d", b: "#2a4d63", c: "#8fb3d9" }, { n: "Hồng nhạt", a: "#6a3a58", b: "#7d4868", c: "#f2c1d6" }, { n: "Kem len", a: "#8a7a66", b: "#a8977f", c: "#f2e4cf" }];
function drawBedRug(c) {   // lót dưới giường, nhô ra bên trái và phía trước (trục z)
  const g = RUGS[state.rug] || RUGS[0], k = state.rug, x0 = 174, x1 = 316, y0 = 122, y1 = 173;   // v2: dài thêm 10px sang trái, thấp bớt 3px ở mép dưới
  R(c, x0, y0, x1 - x0, y1 - y0, g.a); R(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, g.b);
  for (let y = y0 + 8; y < y1 - 8; y += 8) for (let x = x0 + 8; x < x1 - 10; x += 8) {
    if (k === 0) R(c, x + (y / 8 % 2) * 4, y, 2, 2, g.c); else if (k === 1) { if (((x + y) / 8 | 0) % 2 === 0) R(c, x, y, 8, 8, g.a); } else if (k === 2) disc(c, x + 3, y + 3, 2, 2, g.c); else R(c, x, y + 3, 8, 1, g.c);
  }
  R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.c); R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.c);
  for (let y = y0 + 2; y < y1; y += 4) { R(c, x0 - 2, y, 2, 1, g.c); R(c, x1, y, 2, 1, g.c); }
}
const BART = { x: 262, y: 24, ix: 267, iy: 29, iw: 26, stars: [[3, 1], [8, 2], [13, 1], [23, 3], [6, 5], [17, 2]], moon: [19, 4] };   // toạ độ tranh (ix, iy: góc trong của ô tranh)
const bartRidge = dx => Math.round(Math.max(6 - Math.abs(dx - 6) * 0.8, 5 - Math.abs(dx - 17) * 0.7, 3));
function drawBedPainting(c) {
  const { x, y, ix, iy, iw } = BART;
  R(c, x + 1, y + 2, 36, 28, "rgba(0,0,0,.35)");
  R(c, x, y, 36, 28, "#caa66e"); R(c, x, y, 36, 1, "#e8cc94"); R(c, x, y, 1, 28, "#e8cc94"); R(c, x + 35, y, 1, 28, "#8a6a3a"); R(c, x, y + 27, 36, 1, "#8a6a3a");
  R(c, x + 3, y + 3, 30, 22, "#f1e8d4"); R(c, x + 3, y + 3, 30, 1, "#d8cdb4"); R(c, x + 3, y + 3, 1, 22, "#d8cdb4");
  c.save(); c.beginPath(); c.rect(ix, iy, iw, 18); c.clip();   // hình vẽ không tràn ra viền giấy trắng
  [[2, "#3b3478"], [2, "#52418c"], [2, "#6e4f9c"], [1, "#8f5fa6"], [1, "#b872a8"], [1, "#dc8c9c"], [1, "#f0a98a"], [1, "#f8c590"]].reduce((yy, [h, col]) => { R(c, ix, iy + yy, iw, h, col); return yy + h; }, 0);
  disc(c, ix + BART.moon[0], iy + BART.moon[1], 4.5, 4.5, "rgba(255,243,196,.28)"); disc(c, ix + BART.moon[0], iy + BART.moon[1], 3, 3, "#fff3c4");
  BART.stars.forEach(([a, b]) => R(c, ix + a, iy + b, 1, 1, "#ffffff"));
  for (let dx = 0; dx < iw; dx++) {
    const h = bartRidge(dx); R(c, ix + dx, iy + 11 - h, 1, h, "#6a5aa0"); R(c, ix + dx, iy + 11 - h, 1, 1, "#8f7ac0");
    const h2 = Math.round(3 + 1.5 * Math.sin(dx * 0.4 + 1)); R(c, ix + dx, iy + 11 - h2 + 1, 1, h2 - 1, "#4a4488");
  }
  ["#4a7aa8", "#3f6a98", "#3f6a98", "#355a88", "#355a88", "#2d4f7c", "#2d4f7c"].forEach((col, i) => R(c, ix, iy + 11 + i, iw, 1, col));
  R(c, ix + 18, iy + 12, 3, 1, "#fff3c4"); R(c, ix + 19, iy + 14, 2, 1, "#d9d3c0"); R(c, ix + 8, iy + 13, 5, 1, "#6a8ab8"); R(c, ix + 2, iy + 15, 4, 1, "#5a7aa8");
  tri(c, ix + 3, iy + 17, 9, "#1f2f4a"); tri(c, ix + 7, iy + 17, 6, "#243656"); tri(c, ix + 23, iy + 17, 7, "#1f2f4a");
  c.restore();
  R(c, ix, iy, iw, 1, "rgba(0,0,0,.22)"); R(c, ix, iy, 1, 18, "rgba(0,0,0,.18)");
}
function drawStaticBed(c) {
  const r = rng(21);
  // Tường tím than, sọc giấy dán tường mờ
  R(c, 0, 0, W, 112, "#1F173B");
  for (let x = 0; x < W; x += 12) { R(c, x, 0, 6, 112, "#231a44"); R(c, x, 0, 1, 112, "#190f33"); }
  for (let k = 0; k < 26; k++) R(c, r() * W, 8 + r() * 90, 1, 1, "#2d2356");
  R(c, 0, 0, W, 4, "#130E26"); R(c, 0, 4, W, 1, "#33275c");
  R(c, 0, 105, W, 7, "#130E26"); R(c, 0, 105, W, 1, "#33275c");
  // Sàn gỗ tím sẫm
  for (let y = 112, row = 0; y < H; y += 8, row++) {
    R(c, 0, y, W, 8, row % 2 ? "#251c3d" : "#2a2045"); R(c, 0, y, W, 1, "#171029");
    for (let x = (row * 41) % 64; x < W; x += 64) R(c, x, y, 1, 8, "#171029");
  }
  drawBedRug(c);
  // Khung cửa sổ
  R(c, 126, 14, 68, 58, "#10091f"); R(c, 128, 16, 64, 54, "#3a2d58"); R(c, 129, 17, 62, 1, "#54437f");
  R(c, 122, 70, 76, 4, "#54437f"); R(c, 122, 70, 76, 1, "#6a55a8"); R(c, 122, 74, 76, 2, "#241a45");
  drawBedPainting(c);   // tranh hồ núi hoàng hôn phía trên giường (khung kem sáng, nổi trên tường tím than)
  c.save(); c.translate(376, 0); c.scale(-1, 1);   // đầu giường sát góc phải
  // Giường: bóng, đầu giường, khung, chân, thành cuối giường
  R(c, 60, 128, 130, 4, "rgba(0,0,0,.30)");
  R(c, 62, 56, 12, 72, "#4a3478"); R(c, 62, 56, 12, 2, "#6a4fa0"); R(c, 62, 58, 2, 70, "#6a4fa0"); R(c, 72, 58, 2, 70, "#3a2a62");
  R(c, 64, 66, 8, 2, "#3a2a62"); R(c, 64, 76, 8, 2, "#3a2a62"); R(c, 64, 86, 8, 2, "#3a2a62");
  R(c, 74, 112, 112, 14, "#3a2a62"); R(c, 74, 112, 112, 1, "#5a4590"); R(c, 74, 124, 112, 2, "#241a45");
  R(c, 76, 126, 6, 6, "#241a45"); R(c, 178, 126, 6, 6, "#241a45");
  R(c, 176, 96, 10, 30, "#4a3478"); R(c, 176, 96, 10, 2, "#6a4fa0"); R(c, 176, 98, 2, 28, "#6a4fa0");
  c.restore();
  c.save(); c.translate(34, 0);   // tủ sát tường phải
  // Tủ đầu giường đứng cạnh giường, nhô ra phía trước (trục z), mặt tủ y = 124
  R(c, 236, 158, 48, 4, "rgba(0,0,0,.30)");
  R(c, 238, 124, 44, 4, "#5a4590"); R(c, 238, 124, 44, 1, "#7a62b5");
  R(c, 240, 128, 40, 30, "#3a2a62"); R(c, 240, 128, 40, 1, "#2a1e4f");
  R(c, 242, 130, 36, 16, "#150d2b"); R(c, 242, 130, 36, 1, "#0e0820"); R(c, 242, 130, 1, 16, "#0e0820");
  R(c, 240, 146, 40, 2, "#4a3a7c");
  R(c, 244, 149, 32, 7, "#2f2250"); R(c, 244, 149, 32, 1, "#4a3a7c"); R(c, 258, 151, 4, 2, "#f7d070");
  R(c, 242, 158, 4, 4, "#241a45"); R(c, 274, 158, 4, 4, "#241a45");
  c.restore();
  // Giá treo tường 3 tầng, các tầng dưới sát tầng trên cùng
  const sh = (x0, x1, y) => { R(c, x0, y, x1 - x0, 3, "#5a4590"); R(c, x0, y, x1 - x0, 1, "#7a62b5"); R(c, x0, y + 3, x1 - x0, 1, "#150d2b"); R(c, x0 + 3, y + 4, 2, 5, "#3a2a62"); R(c, x1 - 5, y + 4, 2, 5, "#3a2a62"); };
  sh(14, 66, 40); sh(40, 100, 66); sh(14, 66, 92);
}

/* ---------- Phòng ngủ — hoạt họa ---------- */
let curtBed = ({ open: 0, half: 0.5, closed: 1 })[state.bed.curtain] || 0;   // 0 mở · 0.5 che một phần · 1 che kín
const bedStars = Array.from({ length: 20 }, () => ({ x: Math.random() * BW.gw, y: Math.random() * 32, p: Math.random() * 8 }));
const bedDrops = Array.from({ length: 40 }, () => ({ x: Math.random() * BW.gw, y: Math.random() * BW.gh, s: 2 + Math.random() * 2 }));
const bedFlakes = Array.from({ length: 40 }, () => ({ x: Math.random() * BW.gw, y: Math.random() * BW.gh, s: 0.4 + Math.random() * 0.6 }));
function pline(c, x0, y0, x1, y1, col) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) R(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, col);
}
function drawWindowBed(c, f) {
  const { gx, gy, gw, gh } = BW, w = state.bed.weather;
  c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
  R(c, gx, gy, gw, 18, "#0b0a22"); R(c, gx, gy + 18, gw, 16, "#121036"); R(c, gx, gy + 34, gw, 16, "#1a1646");
  if (w === "stars") {
    bedStars.forEach(s => R(c, gx + s.x, gy + s.y, 1, 1, ((f >> 2) + Math.floor(s.p)) % 6 ? "#7a74b0" : "#fff6d0"));
    disc(c, gx + 13, gy + 11, 6, 6, "#f7d070"); disc(c, gx + 16, gy + 9, 5, 5, "#0b0a22");
  } else if (w === "rain") {
    R(c, gx, gy, gw, 12, "#1d1a45"); R(c, gx + 6, gy + 10, 22, 4, "#1d1a45"); R(c, gx + 34, gy + 9, 20, 5, "#1d1a45");
  } else {
    disc(c, gx + 13, gy + 11, 6, 6, "#c9b36a"); disc(c, gx + 16, gy + 9, 5, 5, "#0b0a22");
    R(c, gx, gy + 14, 26, 3, "#1d1a45"); R(c, gx + 30, gy + 8, 24, 3, "#1d1a45");
  }
  const sil = "#0a0818";
  [[0, 12, 14], [12, 9, 20], [21, 11, 12], [32, 14, 17], [46, 9, 22], [55, 5, 13]].forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, h, sil));
  [[3, 40], [14, 34], [16, 38], [25, 42], [36, 37], [39, 41], [49, 30], [57, 40]].forEach(([x, y], i) => R(c, gx + x, gy + y, 1, 1, (i + (f >> 4)) % 5 ? "#f7d070" : "#7a6a3a"));
  if (w === "rain") {
    bedDrops.forEach(d => { d.y += d.s; d.x += 0.3; if (d.y > gh) { d.y = -3; d.x = Math.random() * gw; } if (d.x > gw) d.x -= gw; R(c, gx + d.x, gy + d.y, 1, 3, "#7f90c8"); });
  } else if (w === "wind") {   // tuyết rơi: bông tuyết rơi chậm, lắc nhẹ; tuyết phủ trên mái nhà và mặt đất
    [[0, 12, 14], [12, 9, 20], [21, 11, 12], [32, 14, 17], [46, 9, 22], [55, 5, 13]].forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, 1, "#c9d2f0"));
    R(c, gx, gy + gh - 2, gw, 2, "#b9c3e6");
    bedFlakes.forEach((s, i) => {
      s.y += s.s * 0.45; s.x += Math.sin((f + i * 7) * 0.05) * 0.2;
      if (s.y > gh) { s.y = -2; s.x = Math.random() * gw; }
      const big = s.s > 0.8; R(c, gx + s.x, gy + s.y, big ? 2 : 1, big ? 2 : 1, big ? "#ffffff" : "#dfe5ff");
    });
  }
  c.restore();
  R(c, 159, 18, 2, 50, "#3a2d58"); R(c, 130, 41, 60, 2, "#3a2d58"); R(c, 159, 18, 1, 50, "#54437f");
}
function drawStringLights(c, f) {
  const wy = x => 6 + Math.round(3 * Math.sin((x - 4) / 308 * Math.PI * 3));   // dây đèn kéo dài tới ngay trên đuôi giường
  for (let x = 4; x < 312; x++) R(c, x, wy(x), 1, 1, "#0d0820");
  for (let x = 10, i = 0; x < 312; x += 14, i++) {
    const hot = ((f >> 3) + i) % 4 === 0;
    R(c, x, wy(x) + 1, 2, 2, hot ? "#fff1b0" : "#f7d070");
    if (hot) R(c, x - 1, wy(x) + 3, 4, 1, "rgba(247,208,112,.35)");
  }
}
const SLEEP_HEAD = (() => {   // đầu giống nhân vật phòng học/sân vườn (không tai nghe, mắt nhắm), vẽ sẵn rồi xoay 90°
  const cv = document.createElement("canvas"); cv.width = 22; cv.height = 20; const k = cv.getContext("2d"), hy = 3;
  k.translate(-149, 0);
  R(k, 152, hy, 16, 15, "#f0c39b"); R(k, 151, hy + 2, 18, 11, "#f0c39b");
  R(k, 151, hy - 3, 18, 6, "#3a2418"); R(k, 150, hy, 2, 10, "#3a2418"); R(k, 168, hy, 2, 10, "#3a2418");
  [152, 153, 155, 156, 157, 160, 161, 163, 165, 166].forEach((x, i) => R(k, x, hy + 3, 1, i % 3 ? 2 : 1, "#3a2418"));
  R(k, 155, hy + 8, 3, 1, "#2a1a14"); R(k, 162, hy + 8, 3, 1, "#2a1a14");   // mắt nhắm
  R(k, 153, hy + 10, 2, 1, "#e8968a"); R(k, 165, hy + 10, 2, 1, "#e8968a"); R(k, 159, hy + 11, 2, 1, "#b0705a");
  return cv;
})();
function drawBedSleeper(c, f) {
  c.save(); c.translate(376, 0); c.scale(-1, 1); drawBedSleeper0(c, f); c.restore();
  c.save(); c.translate(288, 89); c.rotate(Math.PI / 2); c.drawImage(SLEEP_HEAD, -11, -9); c.restore();   // nằm ngửa: đỉnh đầu về đầu giường, mặt nhìn lên
}
function drawBedSleeper0(c, f) {
  const b = (f % 36) < 18 ? 0 : 1;                // nhịp thở
  R(c, 74, 100, 102, 12, "#cfc6e6"); R(c, 74, 100, 102, 1, "#e6defa");
  R(c, 76, 90, 28, 10, "#e6defa"); R(c, 76, 90, 28, 2, "#ffffff"); R(c, 76, 98, 28, 2, "#b9afd6"); R(c, 76, 92, 1, 6, "#cfc6ea");
  const LUMP = [[94, 4], [98, 9], [103, 10.5], [109, 11.5], [116, 10.5], [122, 8.5], [128, 8], [134, 8], [138.8, 7.5], [143.6, 7.5], [147.2, 7], [150.8, 7], [153.2, 5.5], [155.0, 6.5], [156.8, 6], [157.4, 3]];   // chân duỗi tự nhiên, ngắn lại 40%: đùi → đầu gối → bắp chân gần bằng đùi → mắt cá thót lại → mũi bàn chân hướng lên
  const SLIM = 0.92;   // độ nổi của thân dưới chăn còn 92%
  const lumpAt = u => { if (u <= LUMP[0][0]) return LUMP[0][1] * SLIM; for (let k = 0; k < LUMP.length - 1; k++) { const [x0, y0] = LUMP[k], [x1, y1] = LUMP[k + 1]; if (u <= x1) return (y0 + (y1 - y0) * (u - x0) / (x1 - x0)) * SLIM; } return 1; };
  const sh = 3;                                       // chăn dịch xa đầu thêm 9px (mặt không còn bị che)
  for (let x = 94 + sh; x < 176; x++) {               // chăn len ôm theo dáng người nằm
    const u = x - sh, lump = lumpAt(u);
    const top = Math.round(98 - lump - ((u >= 98 && u < 124) ? b : 0));
    R(c, x, top, 1, 106 - top, ((x >> 2) % 2) ? "#3b2f6b" : "#42367a");
    R(c, x, top, 1, 1, "#6a58b0");
  }
  R(c, 94 + sh, 97, 82 - sh, 1, "#52459a"); R(c, 94 + sh, 101, 82 - sh, 1, "#52459a"); R(c, 94 + sh, 104, 82 - sh, 1, "#c9a24a"); R(c, 94 + sh, 105, 82 - sh, 1, "#241a45");
  R(c, 94 + sh, 88 - b, 8, 6, "#5a4c9a");              // (giữ nguyên hình dạng người cũ làm lớp dưới)
  // ---- LỚP CHĂN BÔNG phủ lên hình dạng người: dùng đúng đường nổi cũ (vai-ngực / chân / bàn chân) nhưng làm mượt và dày thêm 2px ----
  const oldTop = u => 98 - lumpAt(u) - ((u >= 98 && u < 124) ? b : 0);
  const smooth = u => { let s = 0; for (let k = -2; k <= 2; k++) s += oldTop(u + k); return s / 5; };
  for (let x = 97; x < 176; x++) {
    const u = x - sh, t = Math.round(smooth(u)) - 1, col = ((x >> 3) % 2) ? "#6a5aae" : "#7464bb";
    R(c, x, t, 1, 111 - t, col);
    for (let y = t + 4; y < 104; y += 6) if (x % 3 === 0) R(c, x, y, 1, 1, "#584a96");        // đường chần ô
    R(c, x, t, 1, 1, "#a594e6"); R(c, x, t + 1, 1, 1, "#8a79d0");                            // viền sáng mép trên
    if (Math.abs(t - Math.round(smooth(u - 1)) + 1) >= 1) R(c, x, t + 2, 1, 2, "#584a96");   // bóng ở chỗ chăn đổi độ cao theo dáng người
    R(c, x, 105, 1, 6, ((x * 5) % 13 < 2) ? "#3e3174" : "#55469a");                         // chăn rủ xuống mép giường, có nếp
    R(c, x, 104, 1, 1, "#c9a24a"); R(c, x, 111, 1, 1, "#241a45");
  }
  const ct = Math.round(smooth(100)) - 1 + 3;                                                // mép chăn gấp cạnh ngực (tay đã thu vào trong chăn)
  R(c, 97, ct, 6, 111 - ct, "#d8cff2"); R(c, 98, ct - 1, 4, 1, "#d8cff2"); R(c, 97, ct, 1, 111 - ct, "#f4eeff"); R(c, 102, ct, 1, 111 - ct, "#b9afd6"); R(c, 97, 110, 6, 1, "#9a8fc0");

}
function drawBedLamp(c) { c.save(); c.translate(259, 28); drawBedLamp0(c); c.restore(); }
function drawBedLamp0(c) {
  const on = state.bed.lampOn;
  R(c, 29, 90, 12, 6, "#7a5a2a"); R(c, 29, 90, 12, 1, "#a98a3a"); R(c, 34, 78, 2, 12, "#7a5a2a");
  const body = on ? "#e9c46a" : "#5a4a78";
  R(c, 31, 70, 8, 1, body); R(c, 30, 71, 10, 1, body); R(c, 29, 72, 12, 1, body); R(c, 28, 73, 14, 5, body);
  R(c, 28, 78, 14, 1, on ? "#a98a3a" : "#3a2f58");
  if (on) { R(c, 31, 71, 4, 2, "#f7d070"); R(c, 32, 79, 6, 1, "#fff1b0"); }
}
function drawBedAnim(c, f) {
  drawWindowBed(c, f);
  drawCurtains(c, curtBed, "bed");
  drawStringLights(c, f);
  drawBedSleeper(c, f);
  drawBedLamp(c);
  drawWallClock(c, f);
}
function drawRadio0(c, on, f) {
  R(c, 0, 1, 20, 10, "#8a5a35"); R(c, 0, 1, 20, 1, "#a8744a"); R(c, 0, 10, 20, 1, "#5c3a23");
  R(c, 2, 3, 9, 6, "#2a1a10"); for (let x = 3; x < 11; x += 2) R(c, x, 3, 1, 6, on && (f % 4 < 2) ? "#7a5a3a" : "#5a3a22");
  R(c, 13, 3, 5, 3, "#16241b"); R(c, 14 + (on ? (f >> 2) % 3 : 1), 3, 1, 3, on ? "#ffd36b" : "#6a6a50");
  R(c, 13, 7, 2, 2, "#c9a24a"); R(c, 16, 7, 2, 2, "#c9a24a"); R(c, 15, 0, 1, 1, "#c9c9d6");
  if (on) R(c, 18, 2, 1, 1, "#ff6a4a");
}
function drawWallClock(c, f) { drawWallClock0(c, f); }
const CLOCK_CV = (() => {   // đồng hồ gỗ tròn 25×25, viền sáng ở trên-trái, tối ở dưới-phải
  const N = 25, C = 12, cv = document.createElement("canvas"); cv.width = N + 1; cv.height = N + 1; const k = cv.getContext("2d");
  const dots = new Set(["12,6", "12,18", "6,12", "18,12", "8,8", "16,8", "8,16", "16,16"]), px = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - C, dy = y - C, d = Math.hypot(dx, dy); if (d > 12.4) continue;
    const lit = d ? (-dx - dy) / (d * 1.414) : 0;
    let col;
    if (d > 11.3) col = lit < -0.2 ? "#160200" : "#391c08";
    else if (d > 8.7) col = lit > 0.55 ? "#96541d" : lit > -0.25 ? "#734117" : "#5a300f";
    else if (d > 7.8) col = lit > 0.1 ? "#a8a8a8" : "#bdbab9";
    else col = "#cecbc9";
    if (dots.has(x + "," + y)) col = "#c0781e";
    px.push([x, y, col]);
  }
  px.forEach(([x, y]) => R(k, x + 1, y + 1, 1, 1, "rgba(0,0,0,.28)"));
  px.forEach(([x, y, col]) => R(k, x, y, 1, 1, col));
  return cv;
})();
function drawWallClock0(c, f) {                  // đồng hồ treo tường thuần trang trí: kim quay đều cùng chiều kim đồng hồ
  const X = 227, Y = 38;
  c.drawImage(CLOCK_CV, X - 12, Y - 12);
  const am = f / 1000 * Math.PI * 2 - Math.PI / 2, as = f / 100 * Math.PI * 2 - Math.PI / 2;
  const ax = Math.round(X + Math.cos(am) * 5.5), ay = Math.round(Y + Math.sin(am) * 5.5);
  const bx = Math.round(X + Math.cos(as) * 7.5), by = Math.round(Y + Math.sin(as) * 7.5);
  pline(c, X + 1, Y + 1, ax + 1, ay + 1, "#a8a8a8");
  pline(c, X, Y, ax, ay, "#010101");
  pline(c, X, Y, bx, by, "#a3361d");
  R(c, X, Y, 1, 1, "#c0781e");
}
/* Nến (đồ trang trí) phát sáng: đục bóng tối ("hole") và tỏa quầng cam ("glow") quanh ngọn lửa, lập lòe; toạ độ lớp sáng = logic / 2 */
function candleLight(c, pass, flick) {
  itemsById.forEach(o => {
    if (o.data.type !== "candle") return;
    const x = (o.data.x + 3) / 2, y = (o.data.y + 1) / 2, r = (pass === "hole" ? 14 : 11) * flick;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, pass === "hole" ? "rgba(0,0,0,.85)" : `rgba(255,170,80,${0.24 * flick})`); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  });
}
function drawLightBed(f) {
  const c = li, bs = state.bed, lamp = bs.lampOn, g = CURTAIN_GEO.bed;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, 160, 90);
  c.fillStyle = `rgba(10,6,30,${lamp ? 0.42 : 0.80})`; c.fillRect(0, 0, 160, 90);
  // phần kính còn nhìn thấy giữa hai tấm rèm (logic px): ánh sáng cửa sổ chỉ nằm trong khoảng này, không tràn sang rèm
  const pw = Math.round(g.minW + ((g.x1 - g.x0) / 2 - g.minW) * curtBed), gl = Math.max(BW.gx, g.x0 + pw), gr = Math.min(BW.gx + BW.gw, g.x1 - pw), open = gr - gl;
  c.globalCompositeOperation = "destination-out";
  if (lamp) { const gd = c.createRadialGradient(147, 52, 0, 147, 52, 38); gd.addColorStop(0, "rgba(0,0,0,.9)"); gd.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gd; c.fillRect(0, 0, 160, 90); }
  if (open > 0) { c.fillStyle = `rgba(0,0,0,${bs.weather === "stars" ? 0.78 : 0.52})`; c.fillRect(gl / 2, BW.gy / 2, open / 2, BW.gh / 2); }
  if (!lamp) { c.fillStyle = "rgba(0,0,0,.30)"; c.fillRect(BART.x / 2, BART.y / 2, 18, 14); }   // tranh nhô nhẹ khỏi bóng tối
  const cf = 0.9 + Math.random() * 0.1;
  candleLight(c, "hole", cf);
  c.globalCompositeOperation = "source-over";
  candleLight(c, "glow", cf);
  if (lamp) {                                          // đèn ngủ: quầng vàng ấm quanh đèn, lan về phía giường
    const gw2 = c.createRadialGradient(147, 54, 0, 147, 54, 34); gw2.addColorStop(0, `rgba(247,208,112,${0.17 + 0.02 * ((f >> 3) % 2)})`); gw2.addColorStop(1, "rgba(247,208,112,0)");
    c.fillStyle = gw2; c.fillRect(0, 0, 160, 90);
  }
  if (open > 6) {                                      // ánh trăng (phương án C): chùm sáng mềm + hình ô cửa sổ sắc nét trên sàn + hạt bụi + viền sáng mảnh
    const k = open / BW.gw, mw = bs.weather === "stars" ? 1 : 0.5, x0 = gl / 2, x1 = gr / 2, ow = x1 - x0, y0 = 38, y1 = 80, dx = 47;   // chùm sáng dài tới sàn (y1=80), cùng độ dốc cũ; y0=38: xuất phát đúng mép dưới khung cửa sổ; dx giữ nguyên góc nghiêng cũ
    // chùm sáng mềm vẽ ra canvas phụ + làm mờ nhẹ (tránh lốm đốm do alpha quá thấp)
    const fc = (drawLightBed.fc = drawLightBed.fc || document.createElement("canvas"));
    if (fc.width !== 160) { fc.width = 160; fc.height = 90; }
    const fx = fc.getContext("2d"); fx.clearRect(0, 0, 160, 90); fx.filter = "blur(1.6px)";
    const gs = fx.createLinearGradient(x0, y0, x0 + dx, y1); gs.addColorStop(0, "rgba(165,185,255,.9)"); gs.addColorStop(1, "rgba(165,185,255,.15)");
    fx.fillStyle = gs; fx.beginPath(); fx.moveTo(x0, y0); fx.lineTo(x1, y0); fx.lineTo(x1 + dx, y1); fx.lineTo(x0 + dx, y1); fx.closePath(); fx.fill(); fx.filter = "none";
    // hình ô cửa sổ chiếu xuống sàn trước giường: 4 ô kính, thanh chữ thập để lại khe tối
    const px = x0 + 27, py = 64, sh = 0.68, fy = 0.6, ph = BW.gh / 2, mx = ow / 2, my = ph / 2;   // vệt sàn lớn, thẳng hàng với đáy chùm sáng
    const pc = (drawLightBed.pc = drawLightBed.pc || document.createElement("canvas"));
    if (pc.width !== 320) { pc.width = 320; pc.height = 180; }
    const p2 = pc.getContext("2d"); p2.setTransform(1, 0, 0, 1, 0, 0); p2.clearRect(0, 0, 320, 180); p2.setTransform(2, 0, 0, 2, 0, 0); p2.filter = "blur(0.7px)"; p2.fillStyle = "#afc3ff";
    const pane = (u0, u1, v0, v1) => { p2.beginPath(); p2.moveTo(px + u0 + sh * v0, py + fy * v0); p2.lineTo(px + u1 + sh * v0, py + fy * v0); p2.lineTo(px + u1 + sh * v1, py + fy * v1); p2.lineTo(px + u0 + sh * v1, py + fy * v1); p2.closePath(); p2.fill(); };
    pane(0, mx - 0.5, 0, my - 0.5); pane(mx + 0.5, ow, 0, my - 0.5); pane(0, mx - 0.5, my + 0.5, ph); pane(mx + 0.5, ow, my + 0.5, ph); p2.filter = "none";   // 4 ô kính, đủ thanh chữ thập
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.30 * mw * k; c.drawImage(fc, 0, 0);   // chùm sáng làm bớt tối không khí
    c.globalAlpha = 0.62 * mw * k; c.drawImage(pc, 0, 0, 160, 90); c.globalAlpha = 1;                              // ô sáng trên sàn đục thủng bóng tối
    c.globalCompositeOperation = "source-over";
    c.fillStyle = `rgba(150,170,245,${0.10 * k})`; c.fillRect(x0, BW.gy / 2, ow, BW.gh / 2);               // kính sáng nhẹ
    c.globalAlpha = 0.17 * mw * k; c.drawImage(fc, 0, 0); c.globalAlpha = 1;
    c.globalAlpha = 0.22 * mw * k; c.drawImage(pc, 0, 0, 160, 90); c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {                       // hạt bụi lấp lánh trôi chậm trong chùm sáng
      const t = (f * 0.004 * (1 + (i % 3) * 0.4) + i * 0.17) % 1, yy = y0 + (y1 - y0) * t, tw = 0.5 + 0.5 * Math.sin(f * 0.15 + i * 1.7);
      const xx = x0 + ow * ((i * 0.37 + 0.12) % 1) + dx * t + Math.sin(f * 0.05 + i * 2) * 1.5;
      c.fillStyle = `rgba(225,235,255,${0.4 * tw * mw * k})`; c.fillRect(Math.floor(xx), Math.floor(yy), 1, 1);
    }
    itemsById.forEach(o => {   // mèo nằm trong vệt trăng: đục bớt bóng tối theo đúng hình mèo (55%) để màu lông rõ hơn
      if (o.data.type !== "cat") return;
      const lit = Math.min(1, p2.getImageData(Math.round(o.data.x + 12), Math.round(o.data.y + 9), 1, 1).data[3] / 255 * 1.6) * mw * k;
      if (lit <= 0.02) return;
      c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.55 * lit; c.drawImage(o.ctx.canvas, o.data.x / 2, o.data.y / 2, 12, 6.5);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    });
  }
  if (!lamp) {                                         // tranh dạ quang: trăng, sao và đường núi phát sáng xanh ngọc rất khẽ
    const pl = 0.85 + 0.15 * Math.sin(f * 0.08), px = v => Math.floor(v / 2);
    const mx = (BART.ix + BART.moon[0]) / 2, my = (BART.iy + BART.moon[1]) / 2, gm = c.createRadialGradient(mx, my, 0, mx, my, 6);
    gm.addColorStop(0, `rgba(170,255,225,${0.34 * pl})`); gm.addColorStop(1, "rgba(170,255,225,0)"); c.fillStyle = gm; c.fillRect(mx - 7, my - 7, 14, 14);
    c.fillStyle = `rgba(190,255,230,${0.5 * pl})`; BART.stars.forEach(([a, b]) => c.fillRect(px(BART.ix + a), px(BART.iy + b), 1, 1));
    c.fillStyle = `rgba(140,235,200,${0.22 * pl})`; for (let dx = 0; dx < BART.iw; dx += 2) c.fillRect(px(BART.ix + dx), px(BART.iy + 11 - bartRidge(dx)), 1, 1);
  }
}

/* ---------- Sprite đồ vật phòng ngủ ---------- */
SPRITES.diffuser = (c, it, f) => {
  c.clearRect(0, 0, 14, 16);
  R(c, 2, 9, 10, 7, "#d9d0ef"); R(c, 2, 9, 10, 1, "#f2eeff"); R(c, 2, 15, 10, 1, "#a79bd0");
  R(c, 3, 7, 8, 2, "#8a7ab8"); R(c, 6, 5, 2, 2, "#6a5a98");
  R(c, 6, 12, 2, 1, it.on ? "#5be3ff" : "#3a4a60");
  if (it.on) for (let i = 0; i < 3; i++) {
    const k = (f + i * 2) % 6;
    R(c, 5 + ((f + i) % 3), Math.max(0, 4 - k), 2, 1, `rgba(210,235,255,${0.6 - k * 0.08})`);
    if (k < 3) R(c, 4 + i * 2, Math.max(0, 3 - k), 1, 1, "rgba(210,235,255,.4)");
  }
};
SPRITES.vinyl = (c, it, f) => {
  c.clearRect(0, 0, 26, 16);
  R(c, 0, 7, 26, 9, "#5a3a2a"); R(c, 0, 7, 26, 1, "#7a5238"); R(c, 0, 15, 26, 1, "#3a2418");
  R(c, 2, 10, 6, 1, "#3a2418"); R(c, 20, 10, 3, 3, "#c9a24a"); R(c, 21, 10, 1, 1, "#f7d070");
  disc(c, 11, 5, 10, 3.6, "#120a1e"); disc(c, 11, 5, 7, 2.6, "#1e1530"); disc(c, 11, 5, 3, 1.4, "#c94a4a");
  if (it.on) { const a = f * 0.35; R(c, Math.round(11 + Math.cos(a) * 7), Math.round(5 + Math.sin(a) * 2.5), 1, 1, "#f7d070"); }
  pline(c, 23, 1, 16, 4, "#c9c9d6"); R(c, 22, 0, 3, 2, "#9a9ab8");
};
SPRITES.musicbox = (c, it, f) => {
  c.clearRect(0, 0, 14, 16);
  R(c, 1, 2, 12, 6, "#7a4e2c"); R(c, 2, 3, 10, 4, "#3a2216");
  R(c, 0, 8, 14, 8, "#8a5a35"); R(c, 0, 8, 14, 1, "#a8744a"); R(c, 0, 15, 14, 1, "#5c3a23");
  R(c, 3, 9, 8, 1, "#c9c9d6");
  if (it.on) {
    R(c, 12, 11, 2, 1, "#c9c9d6"); R(c, 13, f % 8 < 4 ? 10 : 12, 1, 1, "#e9e9f6");
    const nx = (f * 2) % 12; R(c, nx, 1, 1, 1, "#f7d070"); R(c, (nx + 6) % 12 + 1, 0, 1, 1, "#cfe3ff");
  } else R(c, 12, 11, 2, 1, "#8a8aa0");
};
SPRITES.fan = (c, it, f) => {
  c.clearRect(0, 0, 18, 22);
  for (let a = 0; a < 6.28; a += 0.25) R(c, Math.round(9 + Math.cos(a) * 8), Math.round(9 + Math.sin(a) * 8), 1, 1, "#9a9ab8");
  const ang = it.on ? f * 0.45 : 0.6;
  for (let k = 0; k < 3; k++) { const t = ang + k * 2.094; pline(c, 9, 9, 9 + Math.cos(t) * 6.5, 9 + Math.sin(t) * 6.5, "#d8d8ee"); }
  disc(c, 9, 9, 1.6, 1.6, "#5a5a78");
  R(c, 8, 17, 2, 3, "#6a6a88"); R(c, 4, 20, 10, 2, "#4a4a68"); R(c, 4, 20, 10, 1, "#6a6a88");
};

/* ---------- Âm thanh tổng hợp cho phòng ngủ ---------- */
function cricketsFill(d, len, c) {
  const r = rng(61 + c);
  for (let k = 0; k < 6; k++) {                    // mỗi con dế kêu chùm 3 xung (cri-cri-cri)
    const f0 = 4300 + r() * 900, period = 0.75 + r() * 0.5, amp = 0.018 + r() * 0.02;
    for (let t0 = r() * period; t0 + 0.4 < len / SR; t0 += period)
      for (let p = 0; p < 3; p++) {
        const s0 = Math.floor((t0 + p * 0.075) * SR), n = Math.floor(0.045 * SR);
        for (let i = 0; i < n; i++) d[s0 + i] += Math.sin(2 * Math.PI * f0 * i / SR) * Math.sin(Math.PI * i / n) * amp * (0.8 + 0.2 * Math.sin(2 * Math.PI * 90 * i / SR));
      }
  }
}
function snowNightFill(d, len, c) {   // đêm thành phố có tuyết, nghe từ trong phòng: tuyết hút âm cao nên mọi thứ trầm, đục, thưa
  const r = rng(71 + c), dur = len / SR;
  let b = 0, p = 0, q = 0, s1 = 0, s2 = 0, m = 0;
  const cars = [[2.5, 4.5, 0, 1], [12, 5.5, 1, 0]];   // xe lội bùn tuyết ở xa: [bắt đầu (s), dài (s), từ trái/phải, tới]
  for (let i = 0; i < len; i++) {
    const t = i / SR, n = r() * 2 - 1;
    b = 0.99 * b + 0.01 * n;                                  // 1. tiếng ù thành phố rất trầm
    const swell = 0.85 + 0.15 * Math.sin(2 * Math.PI * t / dur + c);   // gió gần như đều, không giật từng cơn
    p = 0.99 * p + 0.01 * n; q = 0.9 * q + 0.1 * p;             // 2. không khí lặng, chỉ phảng phất gió
    let v = b * 0.9 + q * 0.9 * swell;
    for (const [t0, len0, a, z] of cars) {                       // 3. tiếng "xè…" bánh xe qua bùn tuyết, chạy ngang từ bên này sang bên kia
      const u = (t - t0) / len0; if (u <= 0 || u >= 1) continue;
      const env = Math.pow(Math.sin(Math.PI * u), 2), k = 0.04 + 0.06 * env;   // xe tới gần thì tiếng sáng hơn một chút
      s1 += k * (n - s1); s2 += k * (s1 - s2);
      v += (s2 * 0.9 + (r() < 0.003 * env ? n * 0.12 : 0)) * env * (0.25 + 0.75 * (c ? a + (z - a) * u : 1 - a - (z - a) * u));   // + tiếng lép nhép lác đác của bùn
    }
    m = 0.82 * m + 0.18 * v; d[i] = m;                           // lọc qua lớp kính cửa sổ: đục hơn
  }
}
function roofRainFill(d, len, c) {
  const r = rng(81 + c); let p = 0, q = 0;
  for (let i = 0; i < len; i++) { p = 0.94 * p + 0.06 * (r() * 2 - 1); q = 0.9 * q + 0.1 * p; d[i] = q * 2.6; }
  for (let k = 0; k < 40 * len / SR; k++) addDrop(d, Math.floor(r() * (len - 2000)), 700 + r() * 1100, 0.05 * r(), 0.02);
}
/* Máy xông tinh dầu siêu âm: máy thật rất êm (nhà sản xuất ghi ~18–26 dB), chỉ nghe thỉnh thoảng ùng ục khẽ (không có tiếng xì hơi sương):
   trung bình ~2 lần/giây, cách nhau không đều, đôi khi 2–3 bọt liền nhau; bọt trầm (200–600 Hz), cao độ nhích lên khi bọt vỡ. */
function bubbleFill(d, len, c) {
  const r = rng(91 + c);
  const tail = Math.floor(0.12 * SR);
  for (let at = r() * 0.5 * SR; at < len - tail;) {
    const n = r() < 0.25 ? 2 + Math.floor(r() * 2) : 1;                              // một bọt, hoặc một chùm 2–3 bọt
    for (let b = 0; b < n; b++) {
      const s0 = Math.floor(at + b * (0.05 + r() * 0.04) * SR), f = 200 + r() * 400, dur = 0.04 + r() * 0.05, nn = Math.floor(dur * SR), a = 0.17 + 0.24 * r();
      for (let i = 0; i < nn && s0 + i < len; i++) { const x = i / SR; d[s0 + i] += Math.sin(2 * Math.PI * f * (1 + 0.5 * x / dur) * x) * Math.exp(-x / (dur / 3)) * a; }
    }
    at += (0.15 + -Math.log(1 - r()) * 0.4) * SR;                                     // khoảng cách ngẫu nhiên, trung bình ~0,55 giây
  }
}
function musicboxFill(d, len, c) {              // giai điệu ru ngủ tự soạn, âm chuông ngân dài
  const mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 76, 72, 74, 76, 74, 72], bass = [48, 53, 55, 48];
  const note = (m, at, a) => {
    const f = 440 * Math.pow(2, (m - 69) / 12), s0 = Math.floor(at * SR);
    for (let j = 0; j < 3.5 * SR; j++) {
      const t = j / SR;
      d[(s0 + j) % len] += (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 1.6) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.6) + 0.12 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / 0.25)) * a * (c ? 0.9 : 1);
    }
  };
  mel.forEach((m, i) => note(m, i * 0.75, 0.12));
  bass.forEach((m, i) => note(m, i * 3, 0.09));
}
function fanFill(d, len, c) {                    // gió quạt nhẹ: lọc thấp, êm, không rè
  const r = rng(101 + c); let a = 0, b = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, w = r() * 2 - 1;
    a = 0.992 * a + 0.008 * w; b = 0.93 * b + 0.07 * w;
    d[i] = (a * 6 + b * 0.22) * (0.82 + 0.18 * Math.sin(2 * Math.PI * t / 6 + c));
  }
}
function wavesFill(d, len, c) {                 // sóng biển: chu kỳ 7 giây, hai tai lệch pha
  const r = rng(111 + c); let p = 0, q = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, swell = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 7 + c * 0.9 - 1.2), 2.2), w = r() * 2 - 1;
    p = 0.9 * p + 0.1 * w; q = 0.995 * q + 0.005 * w;
    d[i] = q * 7 * (0.35 + swell * 0.9) + p * 0.35 * swell * swell;
  }
}
const SLEEP_LOFI = [   // nhạc Lofi Sleep (đĩa than): nhịp chậm, hợp âm trầm, trống rất nhẹ
  { name: "Ru đêm",   bpm: 58, seed: 11, lead: "bell",  drums: "brush",
    chords: [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 55]], chordsB: [[41, 45, 48, 52], [43, 47, 50, 55], [40, 43, 47, 50], [45, 48, 52, 55]] },
  { name: "Trăng non", bpm: 62, seed: 12, lead: "keys",  drums: "brush",
    chords: [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 59], [45, 48, 52, 55]], chordsB: [[46, 50, 53, 57], [48, 52, 55, 59], [43, 46, 50, 53], [45, 49, 52, 55]] },
  { name: "Gió khẽ",  bpm: 54, seed: 13, lead: "flute", drums: "none",
    chords: [[45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 53], [40, 44, 47, 52]], chordsB: [[41, 45, 48, 52], [43, 47, 50, 53], [45, 48, 52, 55], [40, 44, 47, 52]] },
];
lazyBuf({
  stars: () => mkBuf(8, cricketsFill), wind: () => mkLoopBuf(20, snowNightFill), roof: () => mkBuf(8, roofRainFill),
  bubble: () => mkLoopBuf(6, bubbleFill), musicbox: () => mkBuf(12, musicboxFill), fan: () => mkLoopBuf(6, fanFill),
  sunset: () => mkBuf(14, wavesFill),
});

function FDX() { return state.fireSide === "left" ? -266 : 0; }
function drawFire(c, f) { c.save(); c.translate(FDX(), -FY); drawFire0(c, f); c.restore(); }
function drawFire0(c, f) {
  R(c, 290, 116, 16, 3, "#5a3a22"); R(c, 292, 113, 12, 3, "#6b4429"); R(c, 292, 113, 12, 1, "#86552f");
  if (!state.fireOn) return;   // tắt lửa: chỉ còn củi, không vẽ than đỏ nhấp nháy
  for (let col = 0; col < 20; col++) {
    const x = 288 + col, base = Math.sin(Math.PI * (col + 0.5) / 20) * 20, h = base * (0.55 + Math.random() * 0.55);
    R(c, x, 116 - h, 1, h, "#e2552b"); R(c, x, 116 - h * 0.7, 1, h * 0.7, "#ff9a3c"); R(c, x, 116 - h * 0.38, 1, h * 0.38, "#ffd36b");
  }
  if (Math.random() < 0.5) R(c, 292 + Math.random() * 12, 90 + Math.random() * 6, 1, 1, "#ffd36b");
}

function drawCharacter(c, f) {
  const b = (f % 30) < 15 ? 0 : 1; // nhịp thở
  // thân áo len
  R(c, 149, 96 + b, 22, 20, "#4f7a74"); R(c, 147, 98 + b, 26, 18, "#4f7a74"); R(c, 147, 98 + b, 2, 18, "#40655f"); R(c, 171, 98 + b, 2, 18, "#40655f");
  R(c, 156, 96 + b, 8, 2, "#e8dcc4");
  // tay áo xuôi xuống bàn
  R(c, 145, 101 + b, 4, 13 - b, "#47706a"); R(c, 171, 101 + b, 4, 13 - b, "#47706a");
  // cổ + đầu
  R(c, 157, 94 + b, 6, 3, "#e3b48a");
  drawHead(c, 80 + b);
}
/* Đầu + tóc + tai nghe + mắt nhìn xuống sách (dùng chung phòng học và sân vườn); hy = y đỉnh khuôn mặt */
function drawHead(c, hy) {
  R(c, 152, hy, 16, 15, "#f0c39b"); R(c, 151, hy + 2, 18, 11, "#f0c39b");
  R(c, 151, hy - 3, 18, 6, "#3a2418"); R(c, 150, hy, 2, 10, "#3a2418"); R(c, 168, hy, 2, 10, "#3a2418");
  [152, 153, 155, 156, 157, 160, 161, 163, 165, 166].forEach((x, i) => R(c, x, hy + 3, 1, i % 3 ? 2 : 1, "#3a2418"));
  // tai nghe
  R(c, 151, hy - 5, 18, 2, "#2b2b33"); R(c, 151, hy - 5, 18, 1, "#f3a84b"); R(c, 149, hy - 3, 3, 6, "#2b2b33"); R(c, 168, hy - 3, 3, 6, "#2b2b33");
  R(c, 146, hy + 3, 5, 10, "#2b2b33"); R(c, 169, hy + 3, 5, 10, "#2b2b33"); R(c, 146, hy + 5, 2, 6, "#f3a84b"); R(c, 172, hy + 5, 2, 6, "#f3a84b"); R(c, 151, hy + 5, 1, 6, "#8a5a3a"); R(c, 168, hy + 5, 1, 6, "#8a5a3a"); R(c, 147, hy + 3, 3, 1, "#5a5a66"); R(c, 170, hy + 3, 3, 1, "#5a5a66");
  // mắt nhìn xuống sách (chớp mắt)
  if (blink) { R(c, 155, hy + 8, 3, 1, "#2a1a14"); R(c, 162, hy + 8, 3, 1, "#2a1a14"); }
  else { R(c, 155, hy + 7, 3, 2, "#2a1a14"); R(c, 162, hy + 7, 3, 2, "#2a1a14"); R(c, 156, hy + 7, 1, 1, "#7a5a4a"); R(c, 163, hy + 7, 1, 1, "#7a5a4a"); }
  R(c, 153, hy + 10, 2, 1, "#e8968a"); R(c, 165, hy + 10, 2, 1, "#e8968a"); R(c, 159, hy + 11, 2, 1, "#b0705a");
}

function drawHeadNotes(c, f, ox = 0, oy = 0) {   // nốt nhạc bay lên khi tai nghe đang phát (ox, oy: dịch vị trí đầu nhân vật)
  for (let i = 0; i < 3; i++) {
    const k = (f + i * 4) % 12, x = ox + 174 + i * 4 + Math.round(Math.sin((f + i) * 0.6) * 1.5), y = oy + 76 - k, col = `rgba(247,208,112,${1 - k / 13})`;
    R(c, x, y, 1, 3, col); R(c, x - 1, y + 3, 2, 1, col);
  }
}
function drawDeskTop(c, f) {
  // Sách mở + lật trang + bàn tay (đèn và ly cà phê là đồ vật kéo được, vẽ ở lớp DOM)
  R(c, 148, 110, 24, 5, "#8c3b3b");
  R(c, 149, 109, 11, 5, "#efe3c8"); R(c, 160, 109, 11, 5, "#e6d8ba"); R(c, 160, 109, 1, 5, "#b9a988");
  for (let y = 110; y < 113; y++) { R(c, 151, y, 7, 1, "rgba(120,100,80,.35)"); R(c, 162, y, 7, 1, "rgba(120,100,80,.35)"); }
  if (flipFrame >= 0) {
    const pts = [[166, 6], [163, 7], [160, 8], [156, 7], [152, 6]][flipFrame] || [160, 8];
    R(c, Math.min(pts[0], 160), 109 - pts[1] + 4, Math.abs(pts[0] - 160) + 1, pts[1] - 2, "#fff6e0");
  }
  R(c, 146, 111, 5, 3, "#f0c39b"); R(c, 169, 111, 5, 3, "#f0c39b");
}

function drawLight(f) {
  const c = li, w = state.weather, flash = w === "storm" && lightningOn();
  c.clearRect(0, 0, 160, 90);
  const winGain = 1 - 0.85 * curtAmt;                 // rèm đóng thì ánh sáng ngoài trời yếu đi
  const g = CURTAIN_GEO.study, SWX = 124, SWW = 72, pw = Math.round(g.minW + ((g.x1 - g.x0) / 2 - g.minW) * curtAmt);   // phần kính còn thấy giữa hai tấm rèm
  const gl = Math.max(SWX, g.x0 + pw), gr = Math.min(SWX + SWW, g.x1 - pw), open = gr - gl, k = Math.max(0, open) / SWW;
  let dark = w === "clear" ? 0.08 : w === "sunset" ? 0.16 : w === "rain" ? 0.42 : 0.52;
  if (!state.lampOn) dark += 0.08;
  if (!state.fireOn) dark += 0.05;
  if (flash) dark = 0.05 + 0.4 * curtAmt;
  c.globalCompositeOperation = "source-over";
  c.fillStyle = w === "clear" ? `rgba(20,14,8,${dark})` : w === "sunset" ? `rgba(44,14,28,${dark})` : `rgba(8,8,22,${dark})`; c.fillRect(0, 0, 160, 90);
  c.globalCompositeOperation = "destination-out";
  const hole = (x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 160, 90); };
  const flick = 0.9 + Math.random() * 0.1;
  if (state.lampOn && lampObj) hole((lampObj.data.x + 10) / 2, (lampObj.data.y + 6) / 2, 34, 0.95);
  if (state.fireOn) hole(149 + FDX() / 2, 52 - FY / 2, 26 * flick, 0.9);
  candleLight(c, "hole", flick);
  if (open > 0) { c.fillStyle = `rgba(0,0,0,${w === "clear" || w === "sunset" ? 0.78 : 0.4})`; c.fillRect(gl / 2, 9, open / 2, 26); }   // chỉ đục đúng phần kính còn hở
  c.globalCompositeOperation = "source-over";
  const glow = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 160, 90); };
  if (state.lampOn && lampObj) glow((lampObj.data.x + 10) / 2, (lampObj.data.y + 8) / 2, 30, "rgba(255,196,110,.20)");
  if (state.fireOn) glow(149 + FDX() / 2, 54 - FY / 2, 24 * flick, `rgba(255,120,50,${0.16 * flick})`);
  candleLight(c, "glow", flick);
  {                                                    // ánh sáng tỏa khắp phòng từ mép trên cửa sổ, nghiêng nhẹ sang trái; kính hở cho qua đủ, rèm chặn bớt (lọt khoảng 22%)
    const day = w === "clear" || w === "sunset", col = w === "sunset" ? "255,170,150" : day ? "255,240,200" : flash ? "200,220,255" : "110,140,210", base = day ? 0.17 : flash ? 0.24 : 0.07;
    if (open > 6) { c.fillStyle = `rgba(${col},${(day ? 0.10 : flash ? 0.30 : 0.08) * k})`; c.fillRect(gl / 2, 9, open / 2, 26); }
    // vẽ quạt sáng ra canvas phụ ở độ đậm đầy đủ rồi mới trộn một lần: tránh các lớp alpha quá thấp bị làm tròn gây lốm đốm
    const dx = -10, L = 7, fc = (drawLight.fc = drawLight.fc || document.createElement("canvas"));
    if (fc.width !== 160) { fc.width = 160; fc.height = 90; }
    const fx = fc.getContext("2d"); fx.clearRect(0, 0, 160, 90); fx.filter = "blur(1px)";
    const fan = (xa, xb, wt) => {                      // nhiều lớp quạt xếp chồng, càng ngoài càng loe rộng => mép mềm, phủ gần hết phòng
      if (xb - xa < 1 || wt <= 0) return;
      for (let i = 0; i < L; i++) {
        const sp = i * 9, gr2 = fx.createLinearGradient(0, 9, 0, 88), al = Math.min(1, wt * 1.6 / L);
        gr2.addColorStop(0, `rgba(${col},${al})`); gr2.addColorStop(1, `rgba(${col},${al * 0.35})`);
        fx.fillStyle = gr2; fx.beginPath(); fx.moveTo(xa, 9); fx.lineTo(xb, 9); fx.lineTo(xb + dx + sp, 88); fx.lineTo(xa + dx - sp, 88); fx.closePath(); fx.fill();
      }
    };
    fan(gl / 2, gr / 2, open > 0 ? 1 : 0);             // qua kính
    fan(g.x0 / 2, Math.min(gl, g.x1) / 2, 0.22 * Math.min(1, curtAmt * 2 + 0.3));   // lọt qua rèm trái (mỏng hơn)
    fan(Math.max(gr, g.x0) / 2, g.x1 / 2, 0.22 * Math.min(1, curtAmt * 2 + 0.3));   // lọt qua rèm phải
    fx.filter = "none"; c.globalAlpha = base * 0.62; c.drawImage(fc, 0, 0); c.globalAlpha = 1;
  }
}

/* ============================================================
   SÂN VƯỜN (phòng ngoài trời): nhà gỗ bên phải, cây lớn ở giữa, người đọc sách trên xích đu
   Cách vẽ giống hai phòng trong nhà, chia lớp để cây/nhà luôn đè lên khung cảnh phía sau:
   - bgCv (tĩnh): trời + khung cảnh + mặt đất (vẽ lại khi đổi cảnh)
   - fgCache (tĩnh): nhà + cây (vẽ lại khi đổi cảnh, ghép vào lớp hoạt họa mỗi nhịp)
   - animCv (10 FPS): mây + cảnh động → tiền cảnh → xích đu + người + lá rơi
   ============================================================ */
const HZ = 104;                                   // đường chân trời = mép trên mặt đất
const SKY_BANDS = {
  city:    ["#1a2050", "#262c64", "#3a3878", "#574586", "#80508a", "#b0607f", "#dc7e70", "#f0a470"],   // hoàng hôn tím → tối
  forest:  ["#4aa39a", "#5cb0a6", "#72bdb0", "#8cc9ba", "#a4d4c2", "#b8ddc8", "#c8e5cf", "#d6ecd4"],   // trời xanh ngọc mờ sương
  beach:   ["#2c4a8c", "#4a5fa6", "#7a74b6", "#b58ab4", "#e89ca2", "#f6b68c", "#fbd098", "#fde6b4"],   // bình minh
  glacier: ["#4f8fdc", "#5c9be2", "#6aa6e6", "#7db3ea", "#90c0ee", "#a6cdf0", "#bcd8f2", "#cfe3f4"],
  hill:    ["#6ec0e8", "#7ac8ec", "#88d0ee", "#96d8f0", "#a4dff2", "#b2e4f4", "#c2ebf6", "#d4f1f8"],   // trời xanh nhạt theo ảnh mẫu
};
const SUN = { city: [28, 28, 5, "#f6f1d8", "230,235,255"], forest: [-40, -40, 1, "#ffffff"], beach: [98, 76, 10, "#ffe9a0", "255,196,130"], glacier: [-40, -40, 1, "#ffffff"], hill: [-40, -40, 1, "#ffffff"] };   // x, y, bán kính, màu
const CLOUDS = {   // [tốc độ, y, rộng, lệch pha]
  city:    [[0.10, 20, 24, 0], [0.16, 44, 18, 120], [0.07, 14, 28, 230]],
  forest:  [[0.05, 18, 26, 40], [0.08, 36, 20, 180]],
  beach:   [[0.09, 16, 26, 0], [0.12, 40, 20, 100], [0.06, 24, 30, 210]],
  glacier: [[0.05, 14, 30, 60], [0.07, 30, 22, 200]],
  hill:    [],   // mây to vẽ riêng trong drawHillAnim
};
const GROUND = {   // hai tông nền xen kẽ, điểm sáng, điểm tối
  city:    ["#2e5a3c", "#356642", "#427850", "#234830"],   // cỏ buổi tối
  forest:  ["#49a444", "#51ae4c", "#67c457", "#2f7e34"],   // cỏ xanh tươi
  beach:   ["#e6d29a", "#dec78c", "#f1e2b4", "#c9b27a"],
  glacier: ["#e6f0f7", "#dce9f2", "#f8fcff", "#bcd2e4"],
  hill:    ["#a8d886", "#9ccf7c", "#c2e69c", "#6fae7a"],   // cỏ đồi xanh sáng, vệt tối xanh ngọc
  cliff:   ["#eef4fa", "#e2ecf6", "#ffffff", "#c3d3e6"],   // tuyết phủ sân núi băng
};
/* Dữ liệu tòa nhà sinh bằng rng cố định (không phải dữ liệu ngoài) */
const CITY = (() => {
  const r = rng(131), far = [], near = [], wins = [];
  for (let x = -4; x < W;) { const w = 10 + (r() * 9 | 0); far.push({ x, w, h: 16 + (r() * 22 | 0) }); x += w + 1; }
  for (let x = -6; x < W;) { const w = 12 + (r() * 12 | 0), h = 24 + (r() * 36 | 0); near.push({ x, w, h }); x += w + (r() * 3 | 0); }
  near.forEach(b => { for (let wx = b.x + 3; wx < b.x + b.w - 3; wx += 4) for (let wy = 96 - b.h + 4; wy < 92; wy += 5) wins.push({ x: wx, y: wy, lit: r() < 0.7, ph: r() * 8 | 0 }); });
  return { far, near, wins };
})();
const CARS = [{ y: 95, v: 1.7, off: 0, col: "#d9534f" }, { y: 95, v: 1.3, off: 190, col: "#e8b84a" }, { y: 99, v: -1.5, off: 60, col: "#4a8fd0" }, { y: 99, v: -1.1, off: 230, col: "#e8e8ee" }];   // 17/11: cả 2 làn nhích lên 1 px — bánh xe làn trên nằm trên vạch giữa đường, làn dưới không lòi khỏi mép đường
const RIVER = [[92, 86, 4], [104, 70, 10], [124, 52, 17], [150, 36, 27], [180, 18, 40]];   // [y, tâm x, nửa rộng]
function riverAt(y) {
  for (let i = 0; i < RIVER.length - 1; i++) {
    const a = RIVER[i], b = RIVER[i + 1];
    if (y >= a[0] && y <= b[0]) { const t = (y - a[0]) / (b[0] - a[0]); return { cx: a[1] + (b[1] - a[1]) * t, hw: a[2] + (b[2] - a[2]) * t }; }
  }
  return null;
}

/* ---------- Khối hình dùng lại ---------- */
function drawSky(c, sc) {
  const b = SKY_BANDS[sc], bh = HZ / b.length;
  b.forEach((col, i) => R(c, 0, Math.floor(i * bh), W, Math.ceil(bh) + 1, col));
  const [sx, sy, sr, col, glow = "255,246,210"] = SUN[sc];
  disc(c, sx, sy, sr + 6, sr + 6, `rgba(${glow},.22)`); disc(c, sx, sy, sr + 3, sr + 3, `rgba(${glow},.32)`); disc(c, sx, sy, sr, sr, col);
}
function pine(c, x, base, h, col, hi) {
  R(c, x - 1, base - 4, 2, 4, "#3a2a1c");
  const th = h / 3;
  for (let y = 0; y < h; y++) {
    const tier = Math.min(2, Math.floor(y / th)), hw = 1 + (y - tier * th) * 0.55 + tier * 1.6;
    R(c, x - hw, base - 4 - h + y, hw * 2 + 1, 1, col); R(c, x - hw, base - 4 - h + y, 1, 1, hi);
  }
}
function fir(c, x, base, h, col, shade, snow) {   // thông nhiều tầng như ảnh mẫu: mỗi tầng loe ra rồi tầng sau thụt vào; snow = tuyết phủ trên từng tầng
  const n = Math.max(3, Math.round(h / 8)), th = h / n, d = Math.max(1.4, h * 0.24 / (n + 0.7));
  R(c, x - 1, base - 3, 2, 3, "#3a2a1c");
  for (let y = 0; y < h; y++) {
    const tier = Math.min(n - 1, Math.floor(y / th)), t = (y - tier * th) / th;
    const hw = Math.max(1, Math.round(0.6 + tier * d + t * d * 1.9)), lip = t > 0.8 && tier > 0 ? 1 : 0, yy = base - 3 - h + y;
    R(c, x - hw - lip, yy, (hw + lip) * 2 + 1, 1, col);
    R(c, x + ((hw + lip) >> 1), yy, hw + lip - ((hw + lip) >> 1) + 1, 1, shade);
    if (snow && t < 0.42) R(c, x - hw + 1, yy, Math.max(1, hw * 2 - 1), 1, t < 0.2 ? "#ffffff" : "#e4eff9");
  }
}
function palm(c, x, base, h, lean, k = 1, sh = false) {   // k > 1: cây to hơn (thân dày, tàu lá dài); sh: vẽ bóng = hình cây lật xuống dưới gốc, ép dẹt
  const P = sh ? (X, Y, w, hh) => R(c, X, base + (base - Y) * 0.5, w, Math.max(1, Math.round(hh * 0.5)), "#b8955e") : (X, Y, w, hh, col) => R(c, X, Y, w, hh, col);
  const tw = k > 1.3 ? 5 : 3, hw = tw >> 1, fs = k > 1.3 ? 3 : 2;
  for (let i = 0; i <= h; i++) {
    const t = i / h, px = x + lean * 10 * k * t * t, py = base - i;
    P(px - hw, py, tw, 1, i % 4 === 0 ? "#6b4a2a" : "#8a6038"); P(px - hw, py, 1, 1, "#a47a48"); if (tw > 3) P(px + hw, py, 1, 1, "#5c3e22");
  }
  const tx = x + lean * 10 * k, ty = base - h;
  [-170, -145, -118, -90, -62, -35, -10].forEach((deg, i) => {
    const a = deg * Math.PI / 180;
    for (let s = 0; s <= 15 * k; s++) P(tx + Math.cos(a) * s * 1.1, ty + Math.sin(a) * s * 0.55 + s * s * 0.045 / k, fs, fs, i % 2 ? "#2f7a3a" : "#3f9448");
  });
  P(tx - hw, ty, tw, 3, "#6b4a2a"); if (k > 1.3) { P(tx - 3, ty + 2, 3, 3, "#5c3e22"); P(tx + 1, ty + 2, 3, 3, "#6b4a2a"); }
}
function cloud(c, x, y, w, col, sh) {
  R(c, x, y, w, 3, col); R(c, x + 3, y - 2, w - 7, 2, col); R(c, x + 6, y - 3, Math.max(3, w - 14), 1, col); R(c, x + 1, y + 3, w - 2, 1, sh);
}
function drawRange(c, base, peaks, rockL, rockR) {
  for (let x = 0; x < W; x++) {
    let best = null, bh = 0;
    peaks.forEach(p => { const h = p[1] - Math.abs(x - p[0]) * p[2] + [0, 1, 0, -1, 1, 0, -1, 0][(x + p[0]) & 7]; if (h > bh) { bh = h; best = p; } });
    if (!best) continue;
    const h = Math.round(bh), top = base - h, lit = x <= best[0], snowH = Math.max(3, Math.round(h * 0.42 + 3 * Math.sin(x * 0.35)));
    R(c, x, top, 1, snowH, lit ? "#f6fbff" : "#d5e6f4");
    R(c, x, top + snowH, 1, h - snowH, lit ? rockL : rockR);
    if (h - snowH > 4 && (x * 7 + best[0]) % 11 === 0) R(c, x, top + snowH, 1, 4, lit ? "#e4f0f9" : "#bcd3e8");
  }
}

/* ---------- Khung cảnh phía sau (trước khi vẽ mặt đất) ---------- */
function drawSceneCity(c) {   // buổi tối: sao, nhà tối màu, cửa sổ sáng đèn, đèn đường rực
  const sr = rng(132);
  for (let k = 0; k < 46; k++) { const sx = (sr() * W) | 0, sy = (sr() * 50) | 0; R(c, sx, sy, 1, 1, sr() < 0.3 ? "#ffffff" : "#aab4e0"); }
  CITY.far.forEach(b => R(c, b.x, 96 - b.h, b.w, b.h, "#4a4f80"));
  R(c, 36, 30, 10, 66, "#3b4172"); R(c, 40, 20, 2, 10, "#3b4172"); R(c, 41, 15, 1, 5, "#ff6a5a");
  R(c, 98, 40, 12, 56, "#434978"); R(c, 98, 40, 12, 2, "#555c8c");
  CITY.near.forEach(b => { R(c, b.x, 96 - b.h, b.w, b.h, "#2f3562"); R(c, b.x, 96 - b.h, b.w, 2, "#43497a"); R(c, b.x + b.w - 2, 96 - b.h, 2, b.h, "#262b52"); });
  CITY.wins.forEach(w => { if (w.lit) { R(c, w.x - 1, w.y - 1, 4, 4, "rgba(255,214,120,.24)"); R(c, w.x, w.y, 2, 2, "#fff0b0"); } else R(c, w.x, w.y, 2, 2, "#232850"); });
  R(c, 0, 94, W, 2, "#5a5f80"); R(c, 0, 96, W, 8, "#2a2d40"); R(c, 0, 96, W, 1, "#4a4f68");
  for (let x = 4; x < W; x += 20) R(c, x, 100, 10, 1, "#c9b86a");
  for (let x = 24; x < W; x += 58) {   // đèn đường: quầng sáng lớn + vệt sáng trên mặt đường
    R(c, x, 82, 1, 13, "#1c1f33"); R(c, x - 3, 81, 7, 1, "#1c1f33");
    const g = c.createRadialGradient(x, 85, 0, x, 85, 24); g.addColorStop(0, "rgba(255,236,170,.6)"); g.addColorStop(1, "rgba(255,236,170,0)"); c.fillStyle = g; c.fillRect(x - 24, 61, 48, 48);
    R(c, x - 2, 82, 5, 2, "#fff6c8"); R(c, x - 1, 83, 3, 1, "#ffffff");
    R(c, x - 6, 96, 13, 1, "rgba(255,236,170,.4)"); R(c, x - 9, 97, 19, 2, "rgba(255,236,170,.26)"); R(c, x - 11, 99, 23, 2, "rgba(255,236,170,.16)");
  }
}
function drawSceneForest(c) {   // rừng thông nhiều lớp mờ sương, theo ảnh mẫu
  const r = rng(141);
  [["#8fc8b8", "#7db8a8", 94, 44, 26, 12, 0.28], ["#56a595", "#488f82", 99, 40, 26, 14, 0.18], ["#2f7d78", "#256a68", 103, 44, 28, 17, 0.0], ["#1d4663", "#173a54", 107, 48, 32, 24, 0.0]].forEach(([col, sh, base, h0, hr, step, mist]) => {
    for (let x = -6; x < W + 10; x += step) fir(c, x + (r() * step * 0.6 | 0), base, h0 + (r() * hr | 0), col, sh, false);
    if (mist) R(c, 0, 40, W, base - 40, `rgba(214,240,230,${mist})`);
  });
}
function drawSceneBeach(c) {
  ["#2f5f9e", "#3f70ac", "#5580b4", "#7090b8", "#9aa0b8", "#c0a8aa", "#e0b49a"].forEach((col, i) => R(c, 0, 76 + i * 4, W, 4, col));
  R(c, 0, 76, W, 1, "#f6c58a"); R(c, 0, 77, W, 2, "rgba(255,214,160,.28)");
}
const MTN = [[30, 72, 1.3, 12]];   // núi cao bên trái, đỉnh bo tròn   // [x đỉnh, cao, độ dốc, bán kính bo đỉnh]
const MTN_LOW = [[92, 0], [99, 6], [106, 13], [113, 26], [116, 30], [123, 35], [132, 36], [146, 37], [148, 34], [152, 30], [159, 29], [165, 23], [172, 13], [182, 0]];   // v4: núi thấp theo phác thảo — sườn trái cong lên, đỉnh bằng, bậc hụt bên phải rồi thoải dần; chân trái chạm chân núi cao thành khe chữ V   // [x, cao]
const MTN_LOW_PX = 139, MTN_LOW_SNOW = 0.3;   // ranh sáng/tối và tỉ lệ tuyết của núi thấp
function mtnAt(x) {
  let h = 0, px = 0, snr = 0.5;
  MTN.forEach(([ax, ah, sl, rr]) => {
    const dx = Math.abs(x - ax), v = ah + sl * (rr - Math.hypot(dx, rr)) + (dx > rr && ah - dx * sl > 2 ? [0, 1, 0, -1, 1, 0, -1, 0][(x + ax) & 7] : 0);   // đỉnh bo theo hypot, gợn nhỏ ở sườn
    if (v > h) { h = v; px = ax; snr = 0.5; }
  });
  for (let i = 0; i < MTN_LOW.length - 1; i++) {
    const [x0, h0] = MTN_LOW[i], [x1, h1] = MTN_LOW[i + 1];
    if (x >= x0 && x <= x1) { const v = h0 + (h1 - h0) * (x - x0) / (x1 - x0); if (v > h) { h = v; px = MTN_LOW_PX; snr = MTN_LOW_SNOW; } break; }
  }
  return [Math.max(0, Math.round(h)), px, snr];
}
const mtnSnow = (x, h, sr) => Math.max(3, Math.round(h * sr + 2 * Math.sin(x * 0.4)));   // bề dày tuyết phủ tính từ đỉnh — dùng chung cho núi và bóng dưới hồ
function ety(x) {   // mép vách núi (đỉnh vách) nơi đặt ngôi nhà
  const P = [[0, 160], [60, 152], [100, 140], [140, 128], [180, 118], [215, 106], [320, 104]];
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[i][1] + (P[i + 1][1] - P[i][1]) * t; }
  return 104;
}
const WF_Y0 = 62, WF = y => 44, WF_HW = y => 2;   // v7: thác nước thẳng, rộng đúng bằng lòng hang (5px), rơi từ hang giữa núi xuống hồ
function drawSceneGlacier(c) {
  for (let x = 0; x < W; x++) {
    const [h, px, sr] = mtnAt(x);
    if (h <= 0) { R(c, x, 101, 1, 5, "#d4e4f0"); continue; }   // bờ hồ xa
    const top = 100 - h, lit = x <= px, sn = mtnSnow(x, h, sr);
    R(c, x, top, 1, sn, lit ? "#fbf4e2" : "#c3d2ec"); R(c, x, top + sn, 1, h - sn + 6, lit ? "#9a7c62" : "#4e5b7c");
    if (h - sn > 5 && (x * 7 + px) % 9 === 0) R(c, x, top + sn, 1, 5, lit ? "#f1e6cf" : "#9fb2d4");
  }
  const r = rng(143), gap = x => false;   // v8: bỏ thác nước, rừng thông liền mạch
  for (let x = -4; x < W + 8; x += 8) { const xx = x + (r() * 3 | 0), h = 12 + (r() * 8 | 0); if (!gap(xx)) fir(c, xx, 103, h, "#4a8076", "#3a6a62", true); }   // v4: hạ thấp hàng thông (22–35 → 12–19) để lộ sườn núi thấp
  R(c, 0, 94, W, 8, "rgba(200,220,240,.14)");
  for (let x = 2; x < W + 8; x += 11) { const xx = x + (r() * 4 | 0), h = 17 + (r() * 9 | 0); if (!gap(xx)) fir(c, xx, 108, h, "#1f5048", "#17413b", true); }   // v4: 30–47 → 17–25
}
function hillTop(x) {   // mép trên của đồi cỏ: thấp dần về bên trái, cao ở bên nhà
  const P = [[0, 150], [40, 142], [90, 134], [140, 128], [200, 122], [250, 118], [320, 116]];
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return Math.round(P[i][1] + (P[i + 1][1] - P[i][1]) * t); }
  return 116;
}
function drawSceneHill(c) {   // biển xa lặng sóng, chân trời mờ; mây to vẽ ở lớp hoạt họa
  ["#5a9ccb", "#7cb9de", "#86c0e2", "#90c8e6", "#98cde8", "#a0d2ea", "#94cae8"].forEach((col, i) => R(c, 0, 84 + i * (i ? 4 : 0) - (i ? 3 : 0), W, i === 0 ? 1 : (i === 6 ? 80 : 4), col));
  R(c, 0, 85, W, 2, "rgba(255,255,255,.3)");
  [[40, 110, 22], [60, 117, 14], [30, 124, 16]].forEach(([x, y, w]) => R(c, x, y, w, 1, "rgba(255,255,255,.35)"));   // vệt sáng lặng trên biển
}
function drawSceneBack(c, sc) { ({ city: drawSceneCity, forest: drawSceneForest, beach: drawSceneBeach, glacier: drawSceneGlacier, hill: drawSceneHill })[sc](c); }

/* ---------- Mặt đất + các vật đè lên mặt đất ---------- */
function drawCliffGround(c) {   // hồ núi phía sau và mặt vách núi nơi ngôi nhà đứng
  const p = GROUND.cliff, r = rng(153);
  for (let x = 0; x < W; x++) {   // hồ phản chiếu núi
    const eY = Math.floor(ety(x)); if (x >= 215) continue;
    for (let y = 106; y < eY; y++) R(c, x, y, 1, 1, y < 114 ? "#27496f" : y < 126 ? "#21406a" : y < 140 ? "#1b3860" : "#16305a");
    const [h, px, sr] = mtnAt(x); if (h <= 0) continue;
    const lenR = Math.round((h + 6) * 0.6), lit = x <= px, snH = mtnSnow(x, h, sr), treeR = 7 + ((x * 5) % 3);   // v3: bóng đủ cả đỉnh (bỏ trần 40), tuyết khớp núi, dải bóng thông thấp theo hàng thông mới
    for (let dy = 0; dy < lenR && 106 + dy < eY; dy++) {
      if ((dy + (x >> 2)) % 4 === 3) continue;
      const m = dy / 0.6 - 6, col = dy < treeR ? "#0f2538" : m < h - snH ? (lit ? "#4a4458" : "#2d3d5f") : (lit ? "#c9b896" : "#7f9cc8");
      R(c, x, 106 + dy, 1, 1, col);
    }
  }
  for (let k = 0; k < 24; k++) { const gx = (k * 37) % 120, gy = 108 + ((k * 17) % 22); if (gy < ety(gx) - 2) R(c, gx, gy, 3 + k % 4, 1, k % 3 ? "#e0a050" : "#f0c070"); }   // ánh vàng trên mặt hồ
  for (let x = 0; x < W; x++) {   // mặt cỏ trên vách
    const g = x >= 215 ? HZ : Math.round(ety(x)) + 4;
    for (let y = g; y < H; y++) R(c, x, y, 1, 1, p[Math.floor((y - HZ) / 8) % 2 === 0 ? 0 : 1]);
    if (x < 215) { const e = Math.round(ety(x)); R(c, x, e - 1, 1, 2, "#ffffff"); R(c, x, e + 1, 1, 3, "#8c9aae"); R(c, x, e + 4, 1, 1, "#5a677c"); if (x % 9 === 0) R(c, x, e - 2, 1, 2, "#dfeaf5"); }
  }
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + (r() * 2 | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + (r() * 2 | 0), 1, p[3]);
  for (let k = 0; k < 40; k++) { const fx = r() * W, fy = 112 + r() * 64; R(c, fx, fy, 3 + (k % 3), 1, "#ffffff"); }   // vệt tuyết sáng
}
function drawHillGround(c) {   // đồi cỏ cao nhìn ra biển
  const p = GROUND.hill, r = rng(163);
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    for (let y = top; y < H; y += 1) R(c, x, y, 1, 1, p[(y >> 3) % 2]);
    R(c, x, top - 1, 1, 1, "#d2f0a8"); if (x % 5 === 0) R(c, x, top - 3, 1, 2, "#7cbf6a"); if (x % 11 === 3) R(c, x, top - 4, 1, 3, "#b6e08c");
  }
  [[262, 140, 46, 11], [150, 163, 40, 9]].forEach(([x, y, rx, ry]) => { disc(c, x, y, rx, ry, "#6fae7a"); disc(c, x + 2, y + 1, rx * 0.6, ry * 0.55, "#5f9a82"); });
  for (let k = 0; k < 200; k++) R(c, r() * W, 130 + r() * 50, 1 + (r() * 2 | 0), 1, p[2]);
  for (let k = 0; k < 40; k++) { const fx = r() * W, fy = 135 + r() * 40; R(c, fx, fy, 2, 2, ["#f6f0f2", "#f2d36b", "#e8a8c8"][k % 3]); }
}
function rockBlock(c, x, y, w, h) {   // một khối đá bo góc pixel: viền tối, sáng trên-trái, tối dưới-phải
  const shape = (x0, y0, w0, h0, k, col) => { for (let r = 0; r < h0; r++) { const cut = Math.max(0, k - r, k - (h0 - 1 - r)); R(c, x0 + cut, y0 + r, w0 - cut * 2, 1, col); } };
  shape(x, y, w, h, 2, "#3a3a52");
  shape(x + 1, y + 1, w - 2, h - 2, 1, "#74768e");
  const dw = Math.max(3, Math.round(w * 0.32));
  R(c, x + w - 1 - dw, y + 3, dw, h - 5, "#5a5c74"); R(c, x + 2, y + h - 3, w - 4, 2, "#5a5c74");
  R(c, x + 2, y + 1, w - dw - 3, 2, "#8e90a6"); R(c, x + 1, y + 3, 2, h - 6, "#8e90a6");
  R(c, x + 3, y + 1, Math.max(2, (w >> 2)), 1, "#a6a8bc"); R(c, x + 2, y + 2, 1, 2, "#a6a8bc");
  R(c, x + Math.round(w * 0.45), y + 4, 2, 1, "#a6a8bc"); R(c, x + Math.round(w * 0.45) + 2, y + 5, 1, 2, "#8e90a6");
}
function hillRock(c, cx, base) {   // cụm đá xám xanh nhiều khối chồng nhau (theo ảnh mẫu)
  const x0 = cx - 20;
  disc(c, cx + 1, base, 24, 2.6, "rgba(40,50,40,.3)");
  rockBlock(c, x0 + 3, base - 27, 17, 13);   // khối sau trái
  rockBlock(c, x0 + 15, base - 29, 14, 15);  // khối sau phải (cao)
  rockBlock(c, x0 + 22, base - 21, 19, 19);  // khối lớn bên phải
  rockBlock(c, x0 + 1, base - 17, 14, 14);   // khối trước trái
  rockBlock(c, x0 + 11, base - 19, 15, 17);  // khối trước giữa
  R(c, x0 + 2, base - 1, 4, 1, "#6a8a5a"); R(c, x0 + 36, base - 1, 5, 1, "#7aa06a");
}
function drawHillPath(c) {   // lối đất hồng từ cửa nhà tới xích đu
  [[272, 160, 9], [262, 165, 10], [250, 170, 10], [236, 174, 10], [220, 176, 10], [204, 176, 10], [188, 175, 10], [173, 172, 10], [160, 168, 9]].forEach(([x, y, rx]) => { disc(c, x, y, rx, 2.8, "#d9b2aa"); disc(c, x, y - 0.5, rx - 1, 2.2, "#e8c8c0"); });   // lối đất vòng phía trước gốc cây rồi dẫn tới xích đu
}
function drawGround(c, sc) {
  if (sc === "hill") { drawHillGround(c); return; }
  if (sc === "glacier") { drawCliffGround(c); return; }
  const r = rng(151), p = GROUND[sc];
  for (let y = HZ, row = 0; y < H; y += 8, row++) R(c, 0, y, W, 8, p[row % 2]);
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + (r() * 2 | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + (r() * 2 | 0), 1, p[3]);
  R(c, 0, HZ, W, 1, p[3]);
  if (sc === "city" || sc === "forest") for (let k = 0; k < 36; k++) { const fx = r() * W, fy = HZ + 6 + r() * (H - HZ - 8); R(c, fx, fy, 2, 2, ["#e8968a", "#f2d36b", "#f0f0f0", "#c78ae0"][k % 4]); R(c, fx, fy + 2, 1, 1, p[3]); }
  if (sc === "beach") { R(c, 0, HZ, W, 6, "#c9b27a"); R(c, 0, HZ + 6, W, 2, "#d6c08a"); }
}
function drawRiverFront(c) {
  const r = rng(171);
  for (let y = 92; y < H; y++) {
    const rv = riverAt(y); if (!rv) continue;
    const x0 = Math.round(rv.cx - rv.hw), x1 = Math.round(rv.cx + rv.hw), wd = x1 - x0, j = (r() * 3) | 0;
    R(c, x0 - 2 - j, y, wd + 4 + j * 2, 1, "#e9f6fb");
    R(c, x0, y, wd, 1, "#bfeaf2"); R(c, x0 + 2, y, wd - 4, 1, "#52b8d0"); R(c, x0 + wd * 0.3, y, wd * 0.4, 1, "#3a9fba");
  }
  [[60, 116], [30, 142], [44, 160]].forEach(([x, y]) => { R(c, x, y, 6, 3, "#f2fafd"); R(c, x, y + 3, 6, 1, "#a9cde4"); });
}
function drawFence(c, base) {   // hàng rào gỗ có đầu nhọn chạy ngang cuối rừng
  R(c, 0, base, W, 2, "rgba(0,0,0,.18)");
  for (let x = 0; x < W; x += 6) {
    R(c, x, base - 14, 4, 14, "#c99a5e"); R(c, x, base - 14, 1, 14, "#e0b87a"); R(c, x + 3, base - 14, 1, 14, "#9a6e3e");
    R(c, x + 1, base - 16, 2, 2, "#c99a5e"); R(c, x + 1, base - 16, 1, 1, "#e0b87a");
  }
  R(c, 0, base - 10, W, 2, "#9a6e3e"); R(c, 0, base - 10, W, 1, "#b98a52"); R(c, 0, base - 4, W, 2, "#9a6e3e"); R(c, 0, base - 4, W, 1, "#b98a52");
  for (let x = 2; x < W; x += 48) { R(c, x, base - 19, 5, 19, "#7a5230"); R(c, x, base - 19, 1, 19, "#9a6e3e"); R(c, x - 1, base - 21, 7, 2, "#8a5e34"); }
}
function drawForestFront(c) {   // hàng rào chạy ngang cuối rừng
  drawFence(c, HZ + 9);
}
function drawSceneFront(c, sc) { if (sc === "forest") drawForestFront(c); }

/* ---------- Tiền cảnh: nhà gỗ + cây (vẽ vào fgCache) ---------- */
function drawSandCastle(c, cx, by) {   // lâu đài cát giữa cây dừa và người: 2 tháp bên, tháp giữa cao, cờ nhỏ
  const S = "#d6b878", L = "#ecd7a0", D = "#b4955c";
  disc(c, cx + 2, by + 1, 17, 2.5, "rgba(110,80,40,.3)");   // bóng
  disc(c, cx, by - 1, 15, 3, S);   // ụ cát
  const tower = (x, y, w, h) => {
    R(c, x, y, w, h, S); R(c, x, y, 1, h, L); R(c, x + w - 1, y, 1, h, D);   // sáng trái, tối phải
    for (let i = 0; i < w; i += 2) R(c, x + i, y - 2, 1, 2, i ? S : L);   // răng cưa trên đỉnh
  };
  tower(cx - 12, by - 11, 6, 10); tower(cx + 6, by - 11, 6, 10);
  R(c, cx - 6, by - 8, 12, 7, S); R(c, cx - 6, by - 8, 12, 1, L);   // tường nối
  tower(cx - 4, by - 17, 8, 16);
  R(c, cx - 1, by - 5, 2, 4, D); R(c, cx - 10, by - 7, 2, 2, D); R(c, cx + 8, by - 7, 2, 2, D);   // cổng + ô cửa
  R(c, cx, by - 25, 1, 6, "#8a6038"); R(c, cx + 1, by - 25, 4, 2, "#e05a46");   // cờ
}
function drawSurfboard(c) {   // ván lướt sóng dựa vào tường trái của nhà, nghiêng 15°
  const bx = 217, by = 152, L = 60, HW = 4, s = Math.sin(15 * Math.PI / 180), co = Math.cos(15 * Math.PI / 180);
  disc(c, bx + 3, by, 7, 1.5, "rgba(80,55,30,.35)");   // bóng dưới chân ván
  for (let y = Math.round(by - L * co); y <= by; y++) {
    const t = (by - y) / co, u = 2 * t / L - 1, hw = Math.round(HW * Math.sqrt(Math.max(0, 1 - (u > 0 ? u * u : u * u * u * u))) + 0.3), cx = Math.round(bx + t * s);
    if (hw < 1) continue;
    R(c, cx - hw, y, hw * 2, 1, "#3fa7c4"); R(c, cx - hw, y, 1, 1, "#2a6f86"); R(c, cx + hw - 1, y, 1, 1, "#7cd0e2");   // thân ván, mép tối trái, mép sáng phải
    R(c, cx, y, 1, 1, (by - y) % 18 < 9 ? "#f6f0e2" : "#e05a46");   // sọc giữa trắng/đỏ
    R(c, cx + hw, y, 1, 1, "rgba(40,20,10,.25)");   // bóng ván in lên tường/cát
  }
}
function drawHouseFg(c, sc) {
  const x0 = 232, x1 = 312, top = 80, bot = 150;
  R(c, x0 - 3, bot, x1 - x0 + 8, 5, "rgba(0,0,0,.22)");
  for (let x = x0; x < x1; x += 8) { R(c, x, top, 8, bot - top, ((x - x0) / 8) % 2 ? "#a06c42" : "#aa7448"); R(c, x, top, 1, bot - top, "#6b4429"); }
  for (let k = 0; k < 22; k++) R(c, x0 + 2 + ((k * 29) % 76), top + 4 + ((k * 17) % 56), 1, 4, "#8a5a35");
  R(c, x1 - 2, top, 2, bot - top, "#7a4e2c");
  R(c, x0, 143, x1 - x0, 7, "#857b6e"); R(c, x0, 143, x1 - x0, 1, "#a39a8c");
  for (let x = x0 + 4; x < x1; x += 10) R(c, x, 144, 1, 6, "#5f574d");
  for (let k = 0; k < 32; k++) {   // mái ngói
    const y = 46 + k, hw = 4 + Math.round(k * 1.55), xl = 272 - hw, xr = 272 + hw;
    R(c, xl, y, hw * 2 + 1, 1, k % 5 === 4 ? "#4e2220" : k % 2 ? "#7c3b36" : "#86423b");
    if (k % 5 !== 4) for (let x = xl + (k % 2) * 2; x < xr; x += 4) R(c, x, y, 1, 1, "#5e2926");
    R(c, xl, y, 2, 1, "#b0645a"); R(c, xr - 1, y, 2, 1, "#5e2926");
  }
  R(c, 217, 77, 110, 3, "#3e1b19"); R(c, 217, 77, 110, 1, "#6e302b");
  disc(c, 272, 63, 6, 6, "#3e1b19"); disc(c, 272, 63, 4.5, 4.5, "#f6d98a"); R(c, 271, 58, 2, 11, "#3e1b19"); R(c, 267, 62, 11, 1, "#3e1b19");   // cửa sổ tròn trên gác
  R(c, 293, 40, 12, 28, "#8a5a4a"); R(c, 293, 40, 2, 28, "#a47060"); R(c, 303, 40, 2, 28, "#6e4538");   // ống khói
  for (let y = 44; y < 68; y += 4) R(c, 293, y, 12, 1, "#6e4538");
  R(c, 291, 38, 16, 3, "#5a3a30"); R(c, 291, 38, 16, 1, "#7a4e42");
  R(c, 260, 98, 22, 52, "#4e2f1b"); R(c, 262, 100, 18, 50, "#6b4226");   // cửa chính
  for (let x = 266; x < 280; x += 5) R(c, x, 100, 1, 50, "#4e2f1b");
  R(c, 276, 126, 2, 3, "#e0c070"); R(c, 262, 149, 18, 1, "#7a3a35");
  R(c, 258, 150, 26, 3, "#857b6e"); R(c, 254, 153, 34, 3, "#756b5f");
  houseWindow(c, 236, 96, "study"); houseWindow(c, 286, 96, "bed");
  if (sc === "glacier") {   // mái nhà phủ tuyết
    const keep = (x, y) => (x - 272) ** 2 + (y - 63) ** 2 < 49 || (x >= 293 && x < 305);   // chừa cửa sổ tròn và ống khói
    for (let x = 240; x <= 304; x++) {   // phủ kín nửa trên, mép dưới gợn sóng, viền bóng xanh nhạt
      const hwAt = y => 4 + Math.round((y - 46) * 1.55), edge = 60 + Math.round(2 * Math.sin(x * 0.45) + 1.5 * Math.sin(x * 0.17 + 1));
      for (let y = 46; y <= edge; y++) if (Math.abs(x - 272) <= hwAt(y) && !keep(x, y)) R(c, x, y, 1, 1, y === edge ? "#bcd2e8" : (x < 272 ? "#f6fbff" : "#e4eff9"));
    }
    R(c, 216, 74, 112, 3, "#f6fbff"); R(c, 216, 77, 112, 1, "#bcd2e8");   // tuyết trên mép mái
    for (let x = 220; x < 326; x += 7) R(c, x + (x % 3), 78, 1, 2 + (x * 5) % 3, "#dceaf6");   // cột băng nhỏ
    R(c, 290, 35, 18, 3, "#f6fbff"); R(c, 291, 34, 16, 1, "#f6fbff");   // tuyết trên ống khói
  }
  if (sc === "city") {   // buổi tối: đèn trong nhà sáng rực
    const glow = (x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,226,150,${a})`); g.addColorStop(1, "rgba(255,226,150,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(246, 108, 30, 0.34); glow(296, 108, 30, 0.34); glow(271, 92, 14, 0.6);
    R(c, 236, 96, 20, 24, "rgba(255,232,165,.12)"); R(c, 286, 96, 20, 24, "rgba(255,232,165,.12)");
    disc(c, 272, 63, 6, 6, "#3e1b19"); disc(c, 272, 63, 4.5, 4.5, "#fff6c8"); disc(c, 272, 63, 3, 3, "#ffffff"); R(c, 271, 58, 2, 11, "#3e1b19"); R(c, 267, 62, 11, 1, "#3e1b19"); glow(272, 63, 30, 0.5);   // cửa sổ tròn gác: vẽ khung + kính trước, quầng sáng (0,5) phủ lên sau để khung nhuộm ấm, không nổi cứng trên vùng sáng
    R(c, 271, 89, 1, 1, "#4e2f1b"); R(c, 270, 90, 3, 4, "#fff2b8");   // đèn cửa chính: treo trên tường phía trên cửa, không đè lên khung cửa sổ trái
    disc(c, 246, 154, 22, 3, "rgba(255,214,130,.24)"); disc(c, 296, 154, 22, 3, "rgba(255,214,130,.24)");
  }
}
function houseWindow(c, x, y, kind) {   // cửa sổ nhìn thấy bên trong: bàn ghế sách (phòng học) / giường tủ đèn ngủ (phòng ngủ)
  const w = 20, h = 24;
  R(c, x - 2, y - 2, w + 4, h + 4, "#4e2f1b");
  if (kind === "study") {
    R(c, x, y, w, h, "#5a3822"); for (let px = 4; px < w; px += 5) R(c, x + px, y, 1, h, "#4a2c1a");
    R(c, x, y + 19, w, 5, "#784b2b"); R(c, x, y + 19, w, 1, "#4a2e1a");
    R(c, x + 7, y + 3, 8, 6, "#c9a24a"); R(c, x + 8, y + 4, 6, 4, "#9fc3c9"); R(c, x + 8, y + 7, 6, 1, "#5d8a6a");
    R(c, x + 2, y + 9, 2, 9, "#4e2f1b"); R(c, x + 2, y + 16, 5, 2, "#6b4226"); R(c, x + 3, y + 18, 1, 3, "#3a2216"); R(c, x + 6, y + 18, 1, 3, "#3a2216");
    R(c, x + 8, y + 14, 12, 2, "#a8744a"); R(c, x + 8, y + 14, 12, 1, "#c08a5a"); R(c, x + 9, y + 16, 10, 5, "#8a5a35"); R(c, x + 9, y + 16, 10, 1, "#6b4226");
    R(c, x + 9, y + 12, 4, 2, "#efe3c8"); R(c, x + 10, y + 12, 1, 2, "#8c3b3b");
    R(c, x + 14, y + 11, 3, 3, "#f2ece0"); R(c, x + 17, y + 12, 1, 1, "#f2ece0"); R(c, x + 15, y + 9, 1, 2, "rgba(255,255,255,.55)");
    R(c, x, y, w, 6, "rgba(255,226,150,.14)");
  } else {
    R(c, x, y, w, h, "#1F173B"); for (let px = 3; px < w; px += 6) R(c, x + px, y, 3, h, "#231a44");
    R(c, x, y + 19, w, 5, "#2a2045"); R(c, x, y + 19, w, 1, "#171029");
    R(c, x + 8, y + 3, 6, 6, "#10091f"); disc(c, x + 11, y + 6, 2, 2, "#f7d070");
    R(c, x + 1, y + 6, 8, 8, "rgba(247,208,112,.16)");
    R(c, x + 2, y + 13, 6, 9, "#8a72c8"); R(c, x + 2, y + 13, 6, 1, "#b59cf0"); R(c, x + 2, y + 17, 6, 1, "#4a3a7c"); R(c, x + 4, y + 19, 2, 1, "#f7d070");
    R(c, x + 4, y + 11, 2, 2, "#7a5a2a"); R(c, x + 3, y + 8, 4, 3, "#f7d070");
    R(c, x + 8, y + 17, 9, 4, "#3a2a62"); R(c, x + 8, y + 14, 8, 4, "#42367a"); R(c, x + 8, y + 14, 8, 1, "#6a58b0"); R(c, x + 12, y + 12, 4, 2, "#e6defa"); R(c, x + 16, y + 9, 2, 12, "#4a3478");
  }
  R(c, x, y, 2, h, "#d8c8a0"); R(c, x + w - 2, y, 2, h, "#d8c8a0"); R(c, x, y, w, 2, "#b8a47a");
  R(c, x - 3, y + h, w + 6, 3, "#c9955a"); R(c, x - 2, y + h + 3, w + 4, 4, "#6b4429");
  windowGarland(c, x - 2, y + h, w + 4);
}
function windowGarland(c, x0, sy, bw) {   // chân cửa sổ: bồn hoa nở trên bậu + 2 vòng dây hoa rủ trước bồn (màu hoa/lá lấy từ bảng màu sẵn có)
  const PET = ["#e8968a", "#f2d36b", "#c78ae0", "#f0f0f0"], LD = "#4f8a48", LM = "#5f9a5a", LL = "#7cbf6a";
  for (let i = 0; i < bw; i++) { const hh = 1 + ((i * 3) % 4 === 1 ? 1 : 0); R(c, x0 + i, sy - hh, 1, hh + 1, i % 3 ? LM : LD); if (i % 4 === 2) R(c, x0 + i, sy - hh - 1, 1, 1, LL); }   // tán lá gợn sóng phủ bậu
  [[2, 0], [7, 1], [12, 2], [17, 0], [21, 1]].forEach(([dx, k]) => {   // cụm hoa dấu "+" nhô trên tán lá
    const fx = x0 + dx, fy = sy - 3, col = PET[k];
    R(c, fx, fy - 1, 1, 3, col); R(c, fx - 1, fy, 3, 1, col); R(c, fx, fy, 1, 1, k === 1 ? "#fff0b8" : "#f2d36b");
  });
  const half = (bw - 1) >> 1;
  for (let s = 0; s < 2; s++) for (let t = 0; t <= half; t++) {   // 2 vòng dây hoa võng xuống trước mặt bồn
    const xx = x0 + s * half + t, yy = sy + 3 + Math.round(3 * Math.sin(Math.PI * t / half));
    R(c, xx, yy, 1, 2, t % 2 ? LM : LD); if (t % 3 === 1) R(c, xx, yy - 1, 1, 1, LL);
    if (t === 2 || t === half - 2) R(c, xx, yy + 1, 1, 1, PET[(s + t) % 3]);
    if (t === (half >> 1)) { R(c, xx - 1, yy + 1, 3, 1, PET[s ? 2 : 0]); R(c, xx, yy, 1, 3, PET[s ? 2 : 0]); R(c, xx, yy + 1, 1, 1, "#f2d36b"); }   // hoa giữa vòng
  }
  [0, half, half * 2].forEach(dx => { R(c, x0 + dx, sy + 2, 1, 2, "#e8968a"); R(c, x0 + dx, sy + 3, 1, 1, "#f2d36b"); });   // nút buộc dây hoa
}
/* ---------- Cây lớn (vẽ 1 lần vào canvas riêng 320×180 theo toạ độ gốc, rồi đặt vào cảnh) ---------- */
const TREE_DX = 26, TREE_DY = -6;   // dời cây: thân đứng đúng chỗ cũ (x≈207), cành xích đu đi qua 2 điểm treo dây
let treeArt = null;
function getTreeArt() {
  if (treeArt) return treeArt;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const Palette = {   // bảng màu của cảnh FocuSpace (vỏ cây nâu-xám, lá xanh như tán cũ)
    trunkShadow: "#3e3026", trunkDark: "#5e4a3a", trunkMid: "#7a6552", trunkLight: "#a8937c", trunkHighlight: "#bfb09a",
    foliageDeep: "#3f8a45", foliageDark: "#5aa64a", foliageMid: "#79c24f", foliageLight: "#a7dc6a", foliageBright: "#c6ec7e"
  };
    // 4. CÂY LỚN (BẢN MỚI v2) — thân cong, cành thon dần, tán lá liền khối
    // Bộ random có seed: mỗi lần tải trang cây luôn giống hệt nhau
    function makeRng(seed) {
        return function () {
            seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const rnd = makeRng(2026);
    const rr = (a, b) => a + rnd() * (b - a);
    // Vẽ 1 khối pixel (luôn làm tròn để không bị nhòe)
    const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    // Vẽ hình elip bằng từng hàng pixel
    function ell(cx, cy, rx, ry, c) {
        cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.max(1, Math.round(ry));
        ctx.fillStyle = c;
        for (let dy = -ry; dy <= ry; dy++) {
            const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 0.5)));
            ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
        }
    }
    // Noise giá trị có seed: dùng để tạo vân lá và viền lá lởm chởm
    function hash2(ix, iy, s) {
        let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
        n = Math.imul(n ^ (n >>> 13), 1274126177);
        n ^= n >>> 16;
        return (n >>> 0) / 4294967295;
    }
    function vnoise(x, y, s) {
        const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
        const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    // Vân lá: 3 tầng nhiễu từ mịn đến thô, ô ngang dẹt (3x2) giống mảng lá nhỏ
    const leafNoise = (x, y) => 0.45 * vnoise(x / 3, y / 2, 1) + 0.35 * vnoise(x / 6, y / 4, 2) + 0.2 * vnoise(x / 13, y / 9, 3);
            // 5. TÁN LÁ — hình vòm, cao nhất ở giữa. Lá mọc theo BỘ XƯƠNG CÀNH: cành chính -> cành nhỏ phân nhánh -> búi lá ở đầu cành.
    // Hai lớp: lá SAU cành (tối, vẽ trước cành) và lá TRƯỚC cành (sáng, vẽ sau cành).
    const LEAF = [Palette.foliageDeep, Palette.foliageDark, Palette.foliageMid, Palette.foliageLight, Palette.foliageBright];
    // Các mảng sáng/tối lớn trong tán, kích thước không đều (chỉ quyết định chỗ sáng - tối)
    const BIG = [ // [x, y, bán kính]
        [62, 46, 10], [78, 42, 12], [96, 34, 13], [114, 24, 14], [132, 34, 11], [148, 16, 13], [160, 30, 17],
        [178, 14, 13], [190, 32, 16], [206, 22, 14], [222, 32, 13], [238, 26, 13], [252, 38, 11], [266, 42, 8]
    ];
    const CROWN_TOP = [[52, 46], [64, 36], [84, 26], [108, 17], [138, 11], [172, 8], [204, 10], [230, 17], [246, 26], [256, 36]];
    const CROWN_BOT = [[52, 50], [66, 57], [92, 61], [122, 62], [150, 60], [182, 62], [212, 58], [238, 52], [256, 40]];
    function curveY(pts, x) {
        if (x <= pts[0][0]) return pts[0][1];
        for (let i = 1; i < pts.length; i++) {
            if (x <= pts[i][0]) {
                const a = pts[i - 1], b = pts[i];
                let f = (x - a[0]) / (b[0] - a[0]);
                f = f * f * (3 - 2 * f);
                return a[1] + (b[1] - a[1]) * f;
            }
        }
        return pts[pts.length - 1][1];
    }
    const CW = 320, CH = 70;
    const LIGHT = (() => { const v = [-0.75, -0.55, 0.45], m = Math.hypot(v[0], v[1], v[2]); return [v[0] / m, v[1] / m, v[2] / m]; })();
    const crown = new Array(CW * CH).fill(false);
    const info = new Array(CW * CH).fill(null);
    for (let x = 52; x <= 256; x++) {
        const top = curveY(CROWN_TOP, x) + (vnoise(x / 18, 0, 6) - 0.5) * 10 + (vnoise(x / 7, 0, 7) - 0.5) * 5;
        const bot = curveY(CROWN_BOT, x) + (vnoise(x / 15, 0, 8) - 0.5) * 10 + (vnoise(x / 6, 0, 9) - 0.5) * 5;
        for (let y = 0; y < CH; y++) {
            const j = (vnoise(x / 2.2, y / 1.8, 5) - 0.5) * 5; // viền lá lởm chởm
            if (y < top + j || y > bot + j * 0.8) continue;
            let best = -1e9, bn = null;
            for (const b of BIG) {
                const dx = (x - b[0]) / b[2], dy = (y - b[1]) / (b[2] * 0.9), q = 1 - (dx * dx + dy * dy);
                if (q > best) {
                    best = q;
                    const m = Math.hypot(dx, dy), s = m > 0.95 ? 0.95 / m : 1;
                    bn = { nx: dx * s, ny: dy * s, nz: Math.sqrt(Math.max(0.1, 1 - (dx * s) * (dx * s) - (dy * s) * (dy * s))) };
                }
            }
            crown[y * CW + x] = true; info[y * CW + x] = bn;
        }
    }
    // Gặm viền: ~28% điểm ảnh ở mép bị xóa
    const edgePts = [];
    for (let y = 0; y < CH; y++) {
        for (let x = 0; x < CW; x++) {
            if (!crown[y * CW + x]) continue;
            if (x === 0 || y === 0 || y === CH - 1 || !crown[y * CW + x - 1] || !crown[y * CW + x + 1] || !crown[(y - 1) * CW + x] || !crown[(y + 1) * CW + x]) edgePts.push([x, y]);
        }
    }
    edgePts.forEach(p => { if (hash2(p[0], p[1], 81) < 0.28) crown[p[1] * CW + p[0]] = false; });
    for (let pass = 0; pass < 3; pass++) {   // tỉa gọn: bỏ các mẩu lá nhô ra lẻ loi
        const rm = [];
        for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) {
            if (!crown[y * CW + x]) continue;
            const n = crown[y * CW + x - 1] + crown[y * CW + x + 1] + crown[(y - 1) * CW + x] + crown[(y + 1) * CW + x];
            if (n <= 2 && !(crown[(y - 1) * CW + x] && crown[(y + 1) * CW + x]) === false ? false : n <= 2) rm.push(y * CW + x);
        }
        rm.forEach(i => { crown[i] = false; });
    }
    const T0 = new Array(CW).fill(-1), B0 = new Array(CW).fill(-1); // đỉnh / đáy tán theo từng cột
    for (let x = 0; x < CW; x++) {
        for (let y = 0; y < CH; y++) if (crown[y * CW + x]) { if (T0[x] < 0) T0[x] = y; B0[x] = y; }
    }
    const lamb = n => Math.max(0, n.nx * LIGHT[0] + n.ny * LIGHT[1] + n.nz * LIGHT[2]);
    const depthT = (x, y) => Math.min(1, Math.max(0, (y - T0[x]) / (B0[x] - T0[x] + 1))); // 0 = đỉnh, 1 = đáy

    // --- BỘ XƯƠNG CÀNH: các cành chính (vẽ ở bước thân cây) ---
    // Cành đỡ xích đu để cuối cùng để nó được vẽ đè lên các cành khác
    const LIMBS = [
        { p: [[190, 67], [206, 58], [224, 53], [244, 42]], t0: 10, t1: 4, axis: "col", depth: 3 },   // cành lớn bên phải
        { p: [[181, 64], [181, 50], [178, 36], [176, 20]], t0: 17, t1: 5, axis: "row", depth: 2 },   // nhánh chủ đi lên giữa tán
        { p: [[178, 48], [165, 42], [150, 32], [138, 18]], t0: 7, t1: 2, axis: "col", depth: 2 },    // nhánh con trái
        { p: [[184, 46], [198, 38], [212, 30], [224, 24]], t0: 7, t1: 2, axis: "col", depth: 2 },    // nhánh con phải
        { p: [[172, 34], [166, 26], [160, 18], [158, 12]], t0: 4, t1: 2, axis: "row", depth: 2 },    // cành nhỏ trong tán
        { p: [[180, 30], [188, 22], [196, 17], [204, 14]], t0: 4, t1: 2, axis: "row", depth: 2 },
        { p: [[226, 53], [236, 50], [244, 42], [248, 38]], t0: 5, t1: 2, axis: "col", depth: 2 },    // nhánh nối cụm lá phải (dưới)
        { p: [[230, 52], [230, 42], [234, 36], [236, 31]], t0: 4, t1: 2, axis: "row", depth: 2 },    // nhánh nối cụm lá phải (trên)
        { p: [[180, 67], [150, 60], [112, 72], [84, 48]], t0: 16, t1: 4, axis: "col", depth: 3 }     // cành đỡ xích đu
    ];
    function bezAt(p, t) {
        const u = 1 - t;
        return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
                u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]];
    }
    const limbPts = [], nodes = [];
    LIMBS.forEach(L => {
        for (let i = 0; i <= 60; i++) { const q = bezAt(L.p, i / 60); limbPts.push(q); if (i % 4 === 0) nodes.push({ x: q[0], y: q[1] }); }
    });

    // --- CÀNH NHỎ PHÂN NHÁNH + BÚI LÁ Ở ĐẦU CÀNH ---
    const srng = makeRng(77), sr = (a, b) => a + srng() * (b - a);
    const twigs = [], pads = [];
    const inCrown = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < CW && y < CH && crown[y * CW + x]; };
    const normAng = a => Math.atan2(Math.sin(a), Math.cos(a));
    function grow(x, y, ang, len, depth) {
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        if (!inCrown(x2, y2)) { pads.push({ x: x, y: y, r: sr(6, 8) }); return; }  // chạm rìa tán: dừng, đặt búi lá
        twigs.push([x, y, x2, y2, depth >= 2 ? 2 : 1]);
        nodes.push({ x: x2, y: y2 });
        if (depth === 0) { pads.push({ x: x2, y: y2, r: sr(8, 12) }); return; }
        pads.push({ x: x2, y: y2, r: sr(6, 8) });                                    // lá mọc dọc theo cành con
        for (let i = 0; i < 2; i++) {
            let a = normAng(ang + (i === 0 ? -1 : 1) * sr(0.45, 0.85));
            a = a + normAng(-Math.PI / 2 - a) * 0.12;                                // cành con hơi vươn lên phía sáng
            grow(x2, y2, a, len * 0.8, depth - 1);
        }
    }
    LIMBS.forEach(L => {
        for (let t = 0.22; t <= 0.98; t += 0.17) {
            const a = bezAt(L.p, t), b = bezAt(L.p, Math.min(1, t + 0.02));
            const tang = Math.atan2(b[1] - a[1], b[0] - a[0]);
            [-1, 1].forEach(s => {
                let ang = tang + s * sr(0.5, 0.95);
                if (Math.sin(ang) > 0.35) ang = -ang;                                // cành nhỏ không mọc chúc xuống
                grow(a[0], a[1], ang, sr(10, 14), L.depth);
            });
        }
    });
    // Lấp chỗ còn trống: mỗi chỗ trống thêm một búi lá + cành nối vào điểm gần nhất của bộ xương
    const covered = (x, y) => pads.some(p => { const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85); return dx * dx + dy * dy < 0.85; });
    for (let y = 0; y < CH; y += 3) {
        for (let x = 40; x < 290; x += 3) {
            if (!crown[y * CW + x] || hash2(x, y, 91) < 0.12 || covered(x, y)) continue;
            let nb = nodes[0], bd = 1e9;
            for (const n of nodes) { const d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; nb = n; } }
            twigs.push([nb.x, nb.y, x, y, 1]);
            nodes.push({ x: x, y: y });
            pads.push({ x: x, y: y, r: sr(7, 10) });
        }
    }
    // Phần ngọn: rải thêm búi lá dọc các cành ngọn (nhánh giữa + cành nhỏ trong tán) để che kín
    LIMBS.slice(1, -1).forEach(L => {
        for (let t = 0.35; t <= 1.0; t += 0.13) {
            const q = bezAt(L.p, t);
            [-4, 4].forEach(o => { if (inCrown(q[0] + o, q[1])) pads.push({ x: q[0] + o, y: q[1] + sr(-2, 2), r: sr(7, 9), tip: true }); });
        }
    });
    // Đầu cành trái đi vào tán và ngắt: lá phủ trước đoạn cuối
    for (let t = 0.88; t <= 1.0; t += 0.05) {
        const q = bezAt(LIMBS[LIMBS.length - 1].p, t);
        pads.push({ x: q[0] - 1, y: q[1] - 1, r: sr(7, 9), tip: true });
    }
    // Đầu cành phải đi sâu vào tán lá bên phải và bị lá phủ trước
    for (let t = 0.8; t <= 1.0; t += 0.07) {
        const q = bezAt(LIMBS[0].p, t);
        pads.push({ x: q[0] + 1, y: q[1] - 1, r: sr(7, 9), tip: true });
    }
    // Búi lá nằm sát cành chính -> ra phía SAU cành; còn lại ~65% ra phía TRƯỚC cành
    pads.forEach((p, i) => {
        p.id = i;
        const nearLimb = limbPts.some(q => (q[0] - p.x) * (q[0] - p.x) + (q[1] - p.y) * (q[1] - p.y) < 7 * 7);
        p.front = p.tip ? true : (!nearLimb && hash2(i, 5, 92) > 0.5);
    });
    function drawTwigs() {
        twigs.forEach(t => {
            const n = Math.max(1, Math.round(Math.max(Math.abs(t[2] - t[0]), Math.abs(t[3] - t[1]))));
            for (let i = 0; i <= n; i++) {
                const tx = t[0] + (t[2] - t[0]) * i / n, ty = t[1] + (t[3] - t[1]) * i / n, cx = Math.round(tx);
                if (!inCrown(tx, ty) || !inCrown(tx - 3, ty) || !inCrown(tx + 3, ty) || !inCrown(tx, ty - 3) || ty > B0[cx] - 8) continue;   // chỉ giữ phần cành nằm sâu trong tán
                px(tx, ty, t[4], t[4], Palette.trunkDark);
            }
        });
    }

    // Vẽ một lớp búi lá: búi dưới vẽ trước, búi trên đè lên -> mỗi búi đổ bóng xuống búi nằm dưới nó
    function paintPads(list, b0, rimW, lampW) {
        const owner = new Array(CW * CH).fill(-1);
        list.slice().sort((a, b) => b.y - a.y).forEach(p => {
            for (let y = Math.max(0, Math.floor(p.y - p.r * 1.8)); y <= Math.min(CH - 1, Math.ceil(p.y + p.r * 1.8)); y++) {
                for (let x = Math.max(0, Math.floor(p.x - p.r * 1.8)); x <= Math.min(CW - 1, Math.ceil(p.x + p.r * 1.8)); x++) {
                    if (!crown[y * CW + x]) continue;
                    const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85);
                    const e = 0.8 + 0.4 * vnoise(x / 2.3 + p.id * 7, y / 1.9 + p.id * 3, 5); // viền lá lởm chởm
                    if (dx * dx + dy * dy < e * e) owner[y * CW + x] = p.id;
                }
            }
        });
        const tone = new Array(CW * CH).fill(-1);
        for (let y = 0; y < CH; y++) {
            for (let x = 0; x < CW; x++) {
                const id = owner[y * CW + x];
                if (id < 0) continue;
                const p = pads[id];
                const above = y > 0 ? owner[(y - 1) * CW + x] : -1, above2 = y > 1 ? owner[(y - 2) * CW + x] : -1;
                const ul1 = (y > 0 && x > 0) ? owner[(y - 1) * CW + x - 1] : -1, ul3 = (y > 2 && x > 2) ? owner[(y - 3) * CW + x - 3] : -1;
                const below = y < CH - 1 ? owner[(y + 1) * CW + x] : -1;
                const rimTop = Math.max(0, 1 - (y - T0[x]) / 5);                              // mép trên đón trăng
                const lamp = y > 34 ? Math.max(0, 1 - Math.hypot(x - 267, y - 61) / 42) : 0;   // mặt dưới gần đèn hiên
                const nx = (x - p.x) / (p.r * 1.25), ny = (y - p.y) / (p.r * 0.85);
                const lp = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + 0.55 * Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)));
                // Họa sĩ pixel: mỗi cụm = 3-4 dải tông cứng, ranh giới răng cưa (lá), cụm nào cũng khác độ sáng
                const jag = (((x * 3 + y * 2) % 4) - 1.5) * 0.045 + (hash2(x, y, 55) - 0.5) * 0.10;
                const pv = (hash2(p.id, 9, 93) - 0.5) * 0.22;
                let v = b0 + 0.30 * lamb(info[y * CW + x]) + 1.0 * (lp - 0.55) + pv + jag + rimW * rimTop + lampW * lamp - 0.08 * depthT(x, y);
                if (ul1 === -1) v += 0.20;                      // mép đón ánh sáng xiên từ trên-trái
                else if (ul1 !== id) v -= 0.18;                 // bị cụm khác chắn ở phía trên-trái: bóng đổ chéo
                else if (ul3 !== id) v -= 0.10;                 // dải bóng đổ dài hơn xuống phía dưới-phải
                if (false) v += 0;
                if (above === -1) v += 0.0;                    // mép trên cụm: đón sáng
                else if (above !== id) v -= 0.16;               // nằm dưới cụm khác: bóng đổ
                if (below !== id) v -= 0.30;                    // đáy cụm: dải tối
                const k = v < 0.14 ? 0 : v < 0.34 ? 1 : v < 0.54 ? 2 : v < 0.74 ? 3 : 4;
                tone[y * CW + x] = k;
                px(x, y, 1, 1, LEAF[k]);
            }
        }
        for (let y = 0; y < CH; y++) {                          // đốm lá nhỏ thưa
            for (let x = 0; x < CW - 1; x++) {
                if (tone[y * CW + x] < 0 || tone[y * CW + x + 1] < 0 || hash2(x, y, 72) < 0.97) continue;
                const k = tone[y * CW + x];
                px(x, y, 2, 1, LEAF[k >= 2 ? Math.min(4, k + 1) : Math.max(0, k - 1)]);
            }
        }
    }

    // --- LỚP LÁ SAU CÀNH: tối ---
    for (let y = 0; y < CH; y++) {   // nền tán tối: bảo đảm không có lỗ hổng nhìn thấu qua tán
        for (let x = 0; x < CW; x++) {
            if (!crown[y * CW + x]) continue;
            const v = 0.12 + 0.30 * lamb(info[y * CW + x]) + 0.35 * (leafNoise(x, y) - 0.5) - 0.15 * depthT(x, y);
            px(x, y, 1, 1, LEAF[v < 0.08 ? 0 : v < 0.20 ? 1 : v < 0.34 ? 2 : 3]);
        }
    }
    paintPads(pads.filter(p => !p.front), 0.15, 0.15, 0.2);


    // --- Thân cây: đường tim uốn nhẹ, loe rộng ở gốc ---
    const trunkCX = y => 181 + 3 * Math.sin(y / 18);
    const trunkW = y => y < 160 ? Math.max(18, 20 + (y - 70) * 0.17) : 35 + Math.pow(y - 160, 1.6) * 0.18;
    for (let y = 56; y < 172; y++) {
        const w = Math.round(trunkW(y));
        const x0 = Math.round(trunkCX(y) - w / 2);
        const lit = Math.round(w * 0.25);
        px(x0, y, w, 1, Palette.trunkDark);                                   // nền
        px(x0 + w - Math.round(w * 0.28), y, Math.round(w * 0.28), 1, Palette.trunkShadow);   // mép phải trong bóng
        px(x0, y, lit, 1, Palette.trunkMid);                                  // mép trái đón sáng
        px(x0, y, Math.round(lit * 0.45), 1, Palette.trunkLight);
    }
    // Vân vỏ cây: các rãnh dọc dài ngắn khác nhau
    for (let i = 0; i < 26; i++) {
        const t = rr(-0.45, 0.42), y0 = Math.round(rr(66, 168)), len = Math.round(rr(6, 18));
        const c = t > 0.2 ? Palette.trunkShadow : t < -0.2 ? Palette.trunkMid : (t < 0.25 ? Palette.trunkShadow : Palette.trunkDark);
        for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) + t * trunkW(y), y, 1, 1, c);
    }
    // Vệt sáng nhất ở viền phải (hướng đèn nhà)
    for (let i = 0; i < 12; i++) {
        const y0 = Math.round(rr(66, 168)), len = Math.round(rr(5, 14));
        for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) - trunkW(y) / 2 + 0.5, y, 1, 1, Palette.trunkHighlight);
    }

    // --- Cành: đường cong Bezier, độ dày nhỏ dần từ gốc đến ngọn ---
    // axis "col": cành nằm ngang, tô từng cột (sáng mặt trên, tối mặt dưới)
    // axis "row": cành dựng đứng, tô từng hàng (sáng bên phải, tối bên trái)
    function limb(p, t0, t1, axis) {
        const spans = {};
        for (let i = 0; i <= 400; i++) {
            const t = i / 400, u = 1 - t;
            const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0];
            const y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
            const major = Math.round(axis === "col" ? x : y), minor = axis === "col" ? y : x;
            spans[major] = { minor: minor, th: t0 + (t1 - t0) * Math.pow(t, 0.9) };
        }
        const put = (maj, min, len, c) => axis === "col" ? px(maj, min, 1, len, c) : px(min, maj, len, 1, c);
        const litLow = axis === "col";
        Object.keys(spans).forEach(k => {
            const maj = +k, s = spans[k];
            const lo = Math.round(s.minor - s.th / 2), hi = Math.round(s.minor + s.th / 2), n = hi - lo + 1;
            const edge = n >= 7 ? 2 : 1;
            put(maj, lo, n, Palette.trunkDark);
            if (litLow) {
                put(maj, lo, edge, Palette.trunkMid);
                if (n >= 9) put(maj, lo, 1, Palette.trunkLight);
                put(maj, hi - edge + 1, edge, Palette.trunkShadow);
            } else {
                put(maj, lo, edge, Palette.trunkMid);
                if (n >= 9) put(maj, lo, 1, Palette.trunkLight);
                put(maj, hi - edge + 1, edge, Palette.trunkShadow);
            }
            // Vân sần nhỏ trên cành
            if (n >= 5 && hash2(maj, 7, 11) > 0.82) put(maj, lo + Math.floor(n / 2), 1, Palette.trunkShadow);
        });
    }
    LIMBS.forEach(L => limb(L.p, L.t0, L.t1, L.axis));

    // Mắt gỗ
    ell(176, 130, 2, 3, Palette.trunkShadow);
    px(178, 131, 1, 2, Palette.trunkLight);

    // Rễ nổi: các gờ chạy theo phần loe của gốc
    [[0.85, Palette.trunkShadow, 2], [0.5, Palette.trunkShadow, 1], [-0.05, Palette.trunkShadow, 1],
     [-0.45, Palette.trunkLight, 2], [-0.85, Palette.trunkMid, 1]].forEach(([f, c, wd]) => {
        for (let y = 158; y < 172; y++) px(trunkCX(y) + f * trunkW(y) / 2, y, wd, 1, c);
    });
    // Rêu ở gốc, phía tối
    for (let i = 0; i < 14; i++) {
        const y = Math.round(rr(150, 178));
        rr(0, 8); // bỏ rêu trên thân (giữ lệnh rr để không đổi chuỗi ngẫu nhiên)
    }

    // --- LỚP LÁ TRƯỚC CÀNH: sáng ---
    paintPads(pads.filter(p => p.front), 0.52, 0.45, 0.6);
    // Lá phủ che nửa trên của cành xích đu và cành phải (phần mép dưới tán rủ xuống đè lên cành)
    // Texture "chùm lá" giống phần tán phía trên: các chùm nhỏ sáng phía trên-trái trên nền xanh đậm
    function clumpy(x, y) {
        const cx0 = Math.floor(x / 11), cy0 = Math.floor(y / 7);
        let best = null, bd = 1e9;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            const gx = cx0 + i, gy = cy0 + j;
            if (hash2(gx, gy, 41) < 0.35) continue;
            const c = { x: gx * 11 + hash2(gx, gy, 42) * 8, y: gy * 7 + hash2(gx, gy, 43) * 5, rx: 4 + hash2(gx, gy, 44) * 3, ry: 2.5 + hash2(gx, gy, 45) * 1.5 };
            const nx = (x - c.x) / c.rx, ny = (y - c.y) / c.ry, d = nx * nx + ny * ny;
            const e = 0.85 + 0.35 * vnoise(x / 1.7 + gx * 3, y / 1.5 + gy * 5, 6);
            if (d < e && d < bd) { bd = d; best = { nx, ny, d }; }
        }
        if (!best) return hash2(x, y, 46) < 0.04 ? LEAF[1] : LEAF[0];
        const v = -0.6 * best.ny - 0.3 * best.nx + 0.3 * (1 - best.d) + (hash2(x, y, 47) - 0.5) * 0.15;
        return v > 0.55 ? LEAF[3] : v > 0.15 ? LEAF[2] : LEAF[1];
    }
    const coverBot = {};
    [LIMBS[LIMBS.length - 1], LIMBS[0]].forEach(L => {
        const cover = new Map();
        for (let i = 0; i <= 400; i++) {
            const t = i / 400, q = bezAt(L.p, t), th = L.t0 + (L.t1 - L.t0) * t;
            const x = Math.round(q[0]);
            if (x < 84 || x > 232 || (x > 166 && x < 194)) continue;
            const top = Math.round(q[1] - th / 2), mid = Math.round(q[1] - th * 0.02);
            const prev = cover.get(x);
            if (!prev || mid > prev[1]) cover.set(x, [top - 1, mid]);
        }
        const img = ctx.getImageData(0, 0, 320, CH).data;
        const leafSet = new Set(LEAF);
        const hex = (x, y) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
        cover.forEach(([top0, mid], x) => {
            let top = top0;
            const bottom = mid + (hash2(x, 7, 17) < 0.35 ? 1 : 0) - (hash2(x, 8, 18) < 0.3 ? 1 : 0);
            let t2 = top;                                             // lấp khe hở giữa lớp phủ và tán ngay trên
            for (let k = 1; k <= 6 && top - k > 0; k++) if (leafSet.has(hex(x, top - k))) { t2 = top - k + 1; break; }
            top = t2;
            const h = bottom - top + 2;
            coverBot[x] = bottom;
            for (let y = top; y <= bottom; y++) {
                // tông nền của tán (xanh vừa) + đốm lá thưa, không chép mảng sáng để tránh lặp texture
                const c = clumpy(x, y);
                px(x, y, 1, 1, c);
            }
        });
    });
    // Chỗ nối cành với thân: lấp lá xuống cùng tầng với hai bên, cùng tông nền
    {
        const xl = 166, xr = 194, yl = coverBot[xl - 1] ?? coverBot[xl - 2], yr = coverBot[xr + 1] ?? coverBot[xr + 2];
        for (let x = xl - 2; x <= xr + 2; x++) {
            const f = (x - xl) / (xr - xl), bot = Math.round(yl + (yr - yl) * Math.min(1, Math.max(0, f))) + (hash2(x, 9, 25) < 0.3 ? 1 : 0);
            for (let y = bot - 9; y <= bot; y++) {
                px(x, y, 1, 1, clumpy(x, y));
            }
        }
    }
    // Vùng ngay trên chỗ nối: đổi mảng lá sáng về tông nền cho giống hai bên
    {
        const img = ctx.getImageData(0, 0, 320, CH).data, bright = new Set([LEAF[2], LEAF[3], LEAF[4]]);
        const hex = (x, y) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
        for (let x = 146; x <= 200; x++) for (let y = 40; y <= 58; y++) {
            if (!bright.has(hex(x, y))) continue;
            px(x, y, 1, 1, clumpy(x, y));
        }
    }

  px(trunkCX(171) - trunkW(171) / 2, 171, Math.round(trunkW(171)), 1, Palette.trunkShadow);   // mép đáy gốc
  px(189, 66, 1, 5, Palette.trunkDark); px(189, 71, 1, 2, Palette.trunkShadow);   // vá cột pixel hở giữa thân và cành phải (đồng màu với cành)
  const top = T0.map(y => y < 0 ? -1 : y + TREE_DY);
  return (treeArt = { cv, top });
}
function drawTreeFg(c, sc) {
  disc(c, 208, 161, 42, 7, "rgba(0,0,0,.20)");
  const t = getTreeArt();
  c.drawImage(t.cv, TREE_DX, TREE_DY);
  if (sc === "glacier") t.top.forEach((y, x) => { if (y >= 0) { const d = 2 + ((x * 7) % 5 > 2 ? 1 : 0); R(c, x + TREE_DX, y, 1, d, "#f6fbff"); R(c, x + TREE_DX, y + d, 1, 1, "#bcd2e8"); } });   // tuyết đọng trên mép tán
}
function drawApples(c) {   // táo chín to (8×7) trên tán cây — vẽ ở lớp trên cùng, đè lên dây xích đu
  [[94, 34], [116, 24], [130, 46], [150, 30], [166, 46], [210, 38], [226, 30]].forEach(([x0, y0]) => { const x = x0 + 12, y = y0 + 6;   // dời sang phải, xuống dưới cho nằm giữa tán mới
    R(c, x + 3, y - 3, 1, 3, "#5a3a1c"); R(c, x + 4, y - 3, 3, 2, "#3f8a3a"); R(c, x + 5, y - 4, 2, 1, "#5aa84a");
    R(c, x + 1, y, 6, 7, "#d8322e"); R(c, x, y + 1, 8, 5, "#d8322e"); R(c, x + 3, y, 2, 1, "#a82424");
    R(c, x + 1, y + 1, 2, 2, "#ff8a7a"); R(c, x + 1, y + 3, 1, 1, "#ff8a7a");
    R(c, x + 6, y + 3, 1, 3, "#a82424"); R(c, x + 2, y + 6, 4, 1, "#a82424"); R(c, x + 5, y + 5, 1, 1, "#a82424");
  });
}
function drawForegroundOut(c, sc) {
  if (sc === "beach") { palm(c, 24, 131, 74, 1, 1.4, true); palm(c, 66, 139, 112, -1, 1.7, true); palm(c, 24, 131, 74, 1, 1.4); palm(c, 66, 139, 112, -1, 1.7); drawSandCastle(c, 112, 151); }   // dừa nằm ở lớp trước, đè lên sóng
  if (sc === "hill") drawHillPath(c);
  else if (sc !== "glacier") (sc === "beach" ? [[250, 160, 7], [236, 167, 7], [222, 172, 8], [206, 176, 8]] : [[272, 160, 8], [250, 170, 8], [220, 176, 8], [188, 175, 8], [160, 168, 7]]).forEach(([x, y, rx]) => { disc(c, x, y, rx, 2.5, "#a99a7e"); disc(c, x, y - 0.5, rx - 1, 2, "#bfb092"); });   // lối đá từ cửa nhà; Thành phố + Khu rừng: vòng trước gốc cây tới xích đu theo đường của Đồi ven biển, thưa hơn (5 viên), giữ màu cũ
  drawHouseFg(c, sc); if (sc !== "beach") drawTreeFg(c, sc); else drawSurfboard(c);
}
const fgCache = document.createElement("canvas"); fgCache.width = W; fgCache.height = H;
function drawStaticOut(c) { const sc = state.out.scene; drawSky(c, sc); drawSceneBack(c, sc); drawGround(c, sc); drawSceneFront(c, sc); }
function drawOutBackdrop() {
  bg.clearRect(0, 0, W, H); drawStaticOut(bg);
  const f = fgCache.getContext("2d"); f.clearRect(0, 0, W, H); drawForegroundOut(f, state.out.scene);
}

/* ---------- Hoạt họa khung cảnh (nằm sau cây và nhà) ---------- */
function gull(c, x, y, f) { const up = f % 6 < 3; R(c, x, y + (up ? 0 : 1), 2, 1, "#4a5662"); R(c, x + 2, y + 1, 1, 1, "#4a5662"); R(c, x + 3, y + (up ? 0 : 1), 2, 1, "#4a5662"); }
function birdFly(c, x, y, f) { const up = f % 4 < 2; R(c, x, y + (up ? 0 : 1), 1, 1, "#33302e"); R(c, x + 1, y + 1, 1, 1, "#33302e"); R(c, x + 2, y + (up ? 0 : 1), 1, 1, "#33302e"); }
function drawCityAnim(c, f) {
  CITY.wins.forEach((w, i) => { if (i % 9 === 0 && ((f >> 3) + w.ph) % 7 === 0) R(c, w.x, w.y, 2, 2, w.lit ? "#232850" : "#fff0b0"); });
  CARS.forEach(k => {
    const span = W + 40, x = ((k.off + f * k.v) % span + span) % span - 20, y = k.y;
    R(c, x + 2, y, 6, 1, k.col); R(c, x, y + 1, 10, 3, k.col); R(c, x + 3, y + 1, 2, 1, "#cfe6f2"); R(c, x + 6, y + 1, 2, 1, "#cfe6f2");
    R(c, x + 1, y + 4, 2, 1, "#15151a"); R(c, x + 7, y + 4, 2, 1, "#15151a");
  });
}
function drawForestAnim(c, f) {
  c.save();
  for (let i = 0; i < 4; i++) {   // chùm nắng xuyên qua tán rừng
    const x = 30 + i * 34, a = 0.05 + 0.035 * Math.sin(f * 0.06 + i * 1.7);
    c.fillStyle = `rgba(255,246,190,${a})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 12, 0); c.lineTo(x + 72, HZ); c.lineTo(x + 54, HZ); c.closePath(); c.fill();
  }
  c.restore();
  for (let i = 0; i < 12; i++) R(c, 10 + ((i * 53 + f * 0.3 * (1 + i % 3)) % 300), 40 + ((i * 37) % 60) + Math.sin(f * 0.1 + i) * 3, 1, 1, "rgba(255,250,210,.7)");   // bụi sáng lơ lửng
  [[0.9, 30, 0], [0.6, 46, 140]].forEach(([sp, y, o]) => birdFly(c, ((o + f * sp) % (W + 30)) - 15, y + Math.round(Math.sin(f * 0.12 + o) * 2), f));
}
function drawBeachAnim(c, f) {
  for (let i = 0; i < 16; i++) if (((f >> 1) + i * 3) % 7 < 3) R(c, 62 + ((i * 13) % 36), 78 + ((i * 11) % 22), 2, 1, "#ffffff");   // nắng lấp lánh trên sóng
  for (let i = 0; i < 10; i++) {   // vệt nắng phản chiếu: các vạch ngang đứt đoạn, dài sáng ở gần mặt trời, ngắn và cam dần xuống dưới
    const y = 78 + i * 2, w = 26 - i * 2, sh = Math.round(Math.sin(f * 0.12 + i * 1.7) * 2), col = i < 3 ? "#ffe08a" : i < 6 ? "#ffc070" : "#f59a58";
    const gap = 2 + ((i * 7 + (f >> 2)) % 5);   // khe hở chạy qua lại tạo lấp lánh
    R(c, 98 - w / 2 + sh, y, gap + 3, 1, col); R(c, 98 - w / 2 + sh + gap + 5, y, w - gap - 5, 1, col);
    if (i % 3 === 1) R(c, 98 - w / 2 - 4 - sh, y, 2, 1, col);
  }
  const bx = ((60 + f * 0.4) % (W + 60)) - 30;   // thuyền trôi hết màn hình rồi quay lại từ mép trái
  R(c, bx, 76, 10, 2, "#3a2a2a"); R(c, bx + 1, 78, 8, 1, "rgba(255,255,255,.45)"); R(c, bx + 4, 67, 1, 9, "#e8e8e8");
  for (let i = 0; i < 8; i++) R(c, bx + 5, 68 + i, Math.round(1 + i * 0.6), 1, "#ffffff");
  [[0.8, 40, 0], [0.55, 54, 170]].forEach(([sp, y, o]) => gull(c, ((o + f * sp) % (W + 40)) - 20, y + Math.round(Math.sin(f * 0.1 + o) * 3), f));
  for (let k = 0; k < 3; k++) {   // bọt sóng
    const y = 97 + k * 2 + Math.round(Math.sin(f * 0.1 + k * 1.3) * 1.5);
    for (let x = (k * 23) % 40; x < W; x += 40) R(c, x, y, 18 + k * 4, 1, `rgba(255,255,255,${0.75 - k * 0.2})`);
  }
  const edge = HZ + Math.round(2 + Math.sin(f * 0.1) * 2);
  R(c, 0, edge, W, 1, "rgba(255,255,255,.8)"); R(c, 0, edge + 1, W, 1, "rgba(255,255,255,.35)");
}
function bigCloud(c, x, y, s, base) {   // mây tích to đáy phẳng, có bóng dưới
  c.save(); c.beginPath(); c.rect(0, 0, W, base); c.clip();
  const B = [[0, 0, 22, 12], [18, -6, 18, 12], [-18, -3, 16, 9], [34, 0, 14, 8], [-32, 2, 12, 7], [8, -12, 14, 9]];
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s, y + dy * s + 3, rx * s, ry * s, "#cfe3e8"));
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s, y + dy * s, rx * s, ry * s, "#eef7f4"));
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s - 2, y + dy * s - 3, rx * s * 0.6, ry * s * 0.5, "#ffffff"));
  c.restore();
}
function drawHillAnim(c, f) {   // mây to trôi chậm + sóng biển gợn
  [[0.03, 78, 1.9, 40, 86], [0.05, 44, 1.3, 190, 90], [0.04, 20, 1.0, 100, 90], [0.06, 62, 1.1, 280, 90]].forEach(([sp, y, sc2, o, base]) => bigCloud(c, ((o + f * sp * 2.5) % (W + 150)) - 60, y, sc2, base));
  const seaX = y => { for (let x = W; x >= 0; x--) if (hillTop(x) > y) return x; return -1; };
  for (let i = 0; i < 16; i++) {   // vệt sóng trượt ngang
    const y = 88 + (i * 7) % 60, mx = seaX(y); if (mx < 6) continue;
    const w = 8 + (i % 4) * 5, x = ((f * 0.18 * (1 + i % 3) + i * 47) % (W + 40)) - 20; if (x > mx - 2) continue;
    R(c, x, y, Math.min(w, mx - x), 1, `rgba(255,255,255,${0.28 + 0.2 * Math.sin(f * 0.1 + i)})`);
  }
  for (let i = 0; i < 10; i++) if (((f >> 1) + i * 3) % 7 < 3) R(c, 34 + (i * 13) % 40, 108 + (i * 7) % 18, 2, 1, "#ffffff");   // nắng lấp lánh bên trái
}
function drawGlacierAnim(c, f) {
  for (let k = 0; k < 26; k++) {   // ánh sáng lấp lánh trên hồ
    const x = 6 + (k * 41) % 205, y = 108 + (k * 23) % 46; if (y >= ety(x) - 2) continue;
    if (((f >> 1) + k * 3) % 7 < 2) R(c, x, y, 3 + (k % 3), 1, k % 3 ? "#f2c27a" : "#cfe6ff");
  }
}
const leaves = Array.from({ length: 9 }, (_, i) => ({ x: 104 + Math.random() * 112, y: 40 + Math.random() * 100, s: 0.3 + Math.random() * 0.4, p: Math.random() * 6, c: ["#7cc468", "#a9d65a", "#e0c24a"][i % 3] }));
const flakes = Array.from({ length: 80 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.4 + Math.random() * 0.8, big: Math.random() < 0.25 }));
function drawLeaves(c, f) {
  leaves.forEach(l => {
    l.y += l.s; l.x += Math.sin((f + l.p * 5) * 0.15) * 0.6;
    if (l.y > 156) { l.y = 66 + Math.random() * 8; l.x = 104 + Math.random() * 112; }
    R(c, l.x, l.y, 2, 1, l.c); R(c, l.x + 1, l.y + 1, 1, 1, l.c);
  });
}
function drawSnow(c, f) {
  flakes.forEach(s => { s.y += s.s; s.x += Math.sin((f + s.y) * 0.1) * 0.4; if (s.y > H) { s.y = -2; s.x = Math.random() * W; } R(c, s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1, "rgba(255,255,255,.92)"); });
}
function drawSmoke(c, f) {
  for (let i = 0; i < 6; i++) {
    const k = (f * 0.7 + i * 7) % 42, r = 1.5 + k / 12;
    disc(c, 299 + Math.sin((f + i * 5) * 0.12) * 2 + k * 0.18, 37 - k * 0.75, r, r, `rgba(236,236,242,${Math.max(0, 0.55 - k / 80)})`);
  }
}

/* ---------- Người ngồi xích đu cầm sách, đeo tai nghe ---------- */
function drawBookOpen(c, x, y) {
  R(c, x, y + 2, 24, 5, "#8c3b3b");
  R(c, x + 1, y, 11, 5, "#efe3c8"); R(c, x + 12, y, 11, 5, "#e6d8ba"); R(c, x + 12, y, 1, 5, "#b9a988");
  for (let k = 0; k < 3; k++) { R(c, x + 3, y + 1 + k, 7, 1, "rgba(120,100,80,.35)"); R(c, x + 14, y + 1 + k, 7, 1, "rgba(120,100,80,.35)"); }
  if (flipFrame >= 0) {   // lật trang giống phòng học
    const p = [[166, 6], [163, 7], [160, 8], [156, 7], [152, 6]][flipFrame] || [160, 8];
    R(c, Math.min(p[0], 160), y - p[1] + 4, Math.abs(p[0] - 160) + 1, p[1] - 2, "#fff6e0");
  }
}
function drawBeachReader(c, f) {   // ghế sọc theo bản gốc (rút gọn) vẽ sau lưng, người giữ nguyên như bản FocuSpace
  const OL = "#231c17", WL = "#b17847", WM = "#8e5a32";
  const wood = (x, y, w, h) => { R(c, x, y, w, h, OL); R(c, x + 1, y + 1, w - 2, h - 2, WL); if (w > 3) R(c, x + 1, y + h - 2, w - 2, 1, WM); else R(c, x + w - 2, y + 1, 1, h - 2, WM); };
  disc(c, 160, 152, 30, 3, "rgba(110,80,40,.3)");
  R(c, 143, 89, 34, 53, OL);
  for (let x = 144; x < 176; x++) { const k = (x - 144) % 8; R(c, x, 90, 1, 51, k === 3 || k === 4 ? "#d12d2b" : k === 5 ? "#d86a68" : "#eeeded"); }
  R(c, 144, 90, 32, 1, "#a0a9a7"); R(c, 144, 108, 32, 32, "rgba(90,30,30,.25)");
  wood(140, 84, 4, 68); wood(176, 84, 4, 68); wood(140, 140, 40, 4);
  const b = (f % 30) < 15 ? 0 : 1, sw = Math.round(Math.sin(f * 0.1 - 0.9));
  R(c, 151, 142, 8, 6, "#e3b48a"); R(c, 161, 142, 8, 6, "#e3b48a"); R(c, 151, 142, 1, 6, "#cfa078"); R(c, 168, 142, 1, 6, "#cfa078");   // cẳng chân buông xuống mặt đá
  R(c, 150 + sw, 148, 10, 3, "#e3b48a"); R(c, 160 + sw, 148, 10, 3, "#e3b48a"); R(c, 150 + sw, 151, 10, 1, "#8a5a35"); R(c, 160 + sw, 151, 10, 1, "#8a5a35");   // bàn chân đung đưa
  R(c, 150, 139, 8, 4, "#f0c39b"); R(c, 162, 139, 8, 4, "#f0c39b");             // đầu gối nhô ra trước
  R(c, 147, 127, 26, 13, "#2f7ab0"); R(c, 147, 138, 26, 1, "#f6f0f2"); R(c, 159, 127, 2, 13, "#256290");   // quần đùi (đùi hướng về phía người xem)
  R(c, 149, 110 + b, 22, 19 - b, "#e8825a"); R(c, 147, 112 + b, 26, 17 - b, "#e8825a"); R(c, 147, 112 + b, 2, 17 - b, "#c96a46"); R(c, 171, 112 + b, 2, 17 - b, "#c96a46"); R(c, 156, 110 + b, 8, 2, "#f6e3c8");
  R(c, 157, 108 + b, 6, 3, "#e3b48a");
  drawHead(c, 94 + b);
  R(c, 145, 114 + b, 4, 8 - b, "#d9714c"); R(c, 171, 114 + b, 4, 8 - b, "#d9714c");
  drawBookOpen(c, 148, 121);
  R(c, 146, 121, 5, 3, "#f0c39b"); R(c, 169, 121, 5, 3, "#f0c39b");
  if (state.headphone.on) drawHeadNotes(c, f, 0, 14);
}
function drawSwing(c, f) {
  const dx = Math.round(Math.sin(f * 0.1) * 3), b = (f % 30) < 15 ? 0 : 1;   // dx: độ đưa của xích đu, b: nhịp thở
  [140, 179].forEach(x => {
    const ay = x < 160 ? 57 : 59;   // điểm treo nằm đúng trên cành xích đu của cây mới
    pline(c, x, ay, x + dx, 130, "#c9a96a"); pline(c, x + 1, ay, x + 1 + dx, 130, "#a8884a");
    R(c, x - 1, ay - 2, 4, 4, "#8a6a3a"); R(c, x - 1, ay - 2, 4, 1, "#a8884a");
  });
  R(c, 136 + dx, 130, 48, 4, "#8a5a35"); R(c, 136 + dx, 130, 48, 1, "#a8744a"); R(c, 136 + dx, 133, 48, 1, "#5c3a23");
  c.save(); c.translate(dx, 0);
  const kick = Math.round(Math.sin(f * 0.1 - 0.9) * 1.5);
  R(c, 149, 132, 10, 15, "#3f5a7a"); R(c, 161, 132, 10, 15, "#3f5a7a"); R(c, 149, 132, 1, 15, "#334a66"); R(c, 170, 132, 1, 15, "#334a66"); R(c, 159, 132, 2, 15, "#2f435c");
  R(c, 147 + kick, 146, 12, 6, "#3a2a22"); R(c, 161 + kick, 146, 12, 6, "#3a2a22"); R(c, 147 + kick, 146, 12, 1, "#5a463a"); R(c, 161 + kick, 146, 12, 1, "#5a463a");
  R(c, 147, 127, 26, 7, "#3f5a7a");
  R(c, 149, 110 + b, 22, 19 - b, "#4f7a74"); R(c, 147, 112 + b, 26, 17 - b, "#4f7a74"); R(c, 147, 112 + b, 2, 17 - b, "#40655f"); R(c, 171, 112 + b, 2, 17 - b, "#40655f"); R(c, 156, 110 + b, 8, 2, "#e8dcc4");
  R(c, 157, 108 + b, 6, 3, "#e3b48a");
  drawHead(c, 94 + b);
  R(c, 145, 114 + b, 4, 8 - b, "#47706a"); R(c, 171, 114 + b, 4, 8 - b, "#47706a");
  drawBookOpen(c, 148, 121);
  R(c, 146, 121, 5, 3, "#f0c39b"); R(c, 169, 121, 5, 3, "#f0c39b");
  c.restore();
  if (state.headphone.on) drawHeadNotes(c, f, dx, 14);
}
function drawOutAnim(c, f) {
  const sc = state.out.scene;
  CLOUDS[sc].forEach(([sp, y, w, o]) => cloud(c, ((o + f * sp * (sc === "beach" ? 4.5 : 2.5)) % (W + 70)) - 40, y, w, sc === "beach" ? "#ffd9c8" : sc === "city" ? "#8f7fb0" : "#ffffff", sc === "glacier" ? "#cfe0ee" : sc === "beach" ? "#e8a8a0" : sc === "city" ? "#5c5088" : "#dfeaf2"));
  if (sc === "city") drawCityAnim(c, f); else if (sc === "forest") drawForestAnim(c, f); else if (sc === "beach") drawBeachAnim(c, f); else if (sc === "hill") drawHillAnim(c, f); else drawGlacierAnim(c, f);
  c.drawImage(fgCache, 0, 0);
  drawSmoke(c, f);
  if (sc === "beach") drawBeachReader(c, f); else drawSwing(c, f);
  if (sc === "forest") drawApples(c);
  if (sc === "glacier") drawSnow(c, f); else if (sc !== "beach") drawLeaves(c, f);   // núi băng: tuyết rơi
}
function drawLightOut(f) {
  const c = li, tint = { city: "20,20,70", forest: "40,90,60", beach: "255,170,120", glacier: "255,190,120", hill: "255,240,210" }[state.out.scene], tA = { city: 0.30, forest: 0.07, beach: 0.10, glacier: 0.07, hill: 0.04 }[state.out.scene];
  c.clearRect(0, 0, 160, 90);
  c.fillStyle = `rgba(${tint},${tA})`; c.fillRect(0, 0, 160, 90);
  const g = c.createRadialGradient(80, 48, 30, 80, 48, 100); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(6,10,8,.38)");
  c.fillStyle = g; c.fillRect(0, 0, 160, 90);
  if (state.out.scene === "city") {   // tối: đục lỗ sáng quanh cửa sổ nhà và đèn đường
    c.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a) => { const g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, `rgba(0,0,0,${a})`); g2.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g2; c.fillRect(0, 0, 160, 90); };
    hole(123, 54, 22, 0.7); hole(148, 54, 22, 0.7); hole(136, 32, 15, 0.95);
    [24, 82, 140, 198, 256, 314].forEach(x => hole(x / 2, 43, 15, 0.85));
    c.globalCompositeOperation = "source-over";
  } else
  for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(255,250,200,${0.05 + 0.04 * Math.sin(f * 0.2 + i)})`; c.fillRect(62 + (i * 7) % 28, 66 + (i * 5) % 14, 3, 1); }   // nắng loang lổ qua tán cây
}

/* ---------- Âm thanh nền khung cảnh (vòng lặp liền mạch: trộn đuôi vào đầu) ---------- */
function mkLoopBuf(sec, fill, ch = 2) {
  if (!ctx) return null;
  const len = Math.floor(sec * SR), X = Math.floor(0.4 * SR), b = ctx.createBuffer(ch, len, SR);
  for (let c = 0; c < ch; c++) {
    const tmp = new Float32Array(len + X); fill(tmp, len + X, c);
    const out = b.getChannelData(c);
    for (let i = 0; i < len; i++) out[i] = tmp[i];
    for (let i = 0; i < X; i++) { const w = (i / X) * Math.PI / 2; out[i] = tmp[i] * Math.sin(w) + tmp[len + i] * Math.cos(w); }
  }
  return b;
}
const pg = (pos, c) => c ? 0.25 + 0.75 * pos : 0.25 + 0.75 * (1 - pos);   // pos 0 = trái, 1 = phải
function cityFill(d, len, c) {   // đường phố đông xe: chỉ còn tiếng ù trầm của dòng xe, nhấp nhô chậm (không tiếng xì, không tiếng xe lướt qua)
  const r = rng(131 + c * 5); let b = 0, b2 = 0, b3 = 0, a1 = 0, a2 = 0, lo = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, w = r() * 2 - 1, dens = 0.85 + 0.15 * Math.sin(2 * Math.PI * t / 11 + c) * Math.sin(2 * Math.PI * t / 7);
    b = 0.99 * b + 0.01 * w; b2 = 0.97 * b2 + 0.03 * b; b3 = 0.97 * b3 + 0.03 * b2;   // lọc thấp 3 lần: cắt sạch tiếng xè xè
    a1 = 0.9 * a1 + 0.1 * w; a2 = 0.9 * a2 + 0.1 * a1; lo = 0.99 * lo + 0.01 * a2;   // tiếng lốp xe lăn trên đường: dải ~80–700 Hz, đã lọc mềm để không xè
    d[i] = (b3 * 6.5 + (a2 - lo) * 1.5) * dens;
  }
}
function hornFill(d, len, c) {   // còi xe ở xa: 2 tông, 1–2 tiếng ngắn, lọc thấp cho đục
  const beeps = [[0.05, 0.28], [0.45, 0.2]]; let m = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR; let v = 0;
    for (const [t0, D] of beeps) { const u = (t - t0) / D; if (u > 0 && u < 1) { const e = Math.min(1, u * 12, (1 - u) * 8); for (let k = 1; k <= 5; k += 2) v += (Math.sin(2 * Math.PI * 405 * k * t) + Math.sin(2 * Math.PI * 510 * k * t)) / k * e; } }
    m = 0.85 * m + 0.15 * v; d[i] = m * 0.07 * (c ? 0.8 : 1);
  }
}
function scheduleCityExtras() {   // thỉnh thoảng có tiếng còi xe rất nhỏ ở khung cảnh thành phố: 30–50 giây một lần, trung bình 40 giây (trước 16/11: ~60 giây, xen tiếng nói chuyện)
  setTimeout(() => {
    if (ctx && ROOM.cur === "out" && state.out.scene === "city" && state.out.on) sceneEm.oneShot(BUF.horn, (0.35 + Math.random() * 0.25) * 1.5 * SCENE_GAIN);
    scheduleCityExtras();
  }, (30 + Math.random() * 20) * 1000);
}
lazyBuf({ horn: () => mkBuf(0.8, hornFill) });
if (ctx) scheduleCityExtras();
function forestFill(d, len, c) {
  const LOOP = 16, r = rng(141 + c * 5), rs = rng(911); let p = 0, q = 0, u = 0;
  for (let i = 0; i < len; i++) {   // gió xào xạc qua tán lá
    const t = i / SR, w = r() * 2 - 1, g = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 8 + c * 0.9 - 0.6), 2);
    p = 0.55 * p + 0.45 * w; q = 0.9 * q + 0.1 * p; u = 0.99 * u + 0.01 * w;
    d[i] = ((p - q) * (0.08 + 0.4 * g) + u * 4 * (0.25 + 0.75 * g)) * 0.4;   // gió xào xạc nhỏ lại
  }
  for (let k = 0; k < 9; k++) {   // chim hót
    const t0 = 0.4 + rs() * (LOOP - 2), base = 2200 + rs() * 2200, n = 2 + Math.floor(rs() * 5), gap = 0.09 + rs() * 0.08, pos = rs(), amp = 0.06 + rs() * 0.09, sw = 500 + rs() * 1400, kind = rs();
    for (let j = 0; j < n; j++) {
      const s0 = Math.floor((t0 + j * gap) * SR), nn = Math.floor((0.05 + 0.03 * kind) * SR); let ph = 0;
      for (let i = 0; i < nn && s0 + i < len; i++) {
        const u2 = i / nn; ph += 2 * Math.PI * (base + sw * (kind < 0.5 ? u2 : 0.5 - u2) * Math.sin(Math.PI * u2)) / SR;
        d[s0 + i] += Math.sin(ph) * Math.sin(Math.PI * u2) * amp * pg(pos, c);
      }
    }
  }
  [[4.5, 0.7], [11.2, 0.3]].forEach(([t0, pos]) => {   // cu gáy
    [[783, 0], [622, 0.34], [783, 1.2], [622, 1.54]].forEach(([f0, off]) => {
      const s0 = Math.floor((t0 + off) * SR), nn = Math.floor(0.22 * SR);
      for (let i = 0; i < nn && s0 + i < len; i++) { const u2 = i / nn; d[s0 + i] += Math.sin(2 * Math.PI * f0 * i / SR + 2 * Math.sin(2 * Math.PI * 6 * i / SR)) * Math.pow(Math.sin(Math.PI * u2), 0.7) * 0.06 * pg(pos, c); }
    });
  });
  const rw = rng(940 + c);   // chim gõ kiến
  for (let k = 0; k < 9; k++) {
    const s0 = Math.floor((7.7 + k / 18) * SR), nn = Math.floor(0.014 * SR);
    for (let i = 0; i < nn && s0 + i < len; i++) { const t = i / SR; d[s0 + i] += ((rw() * 2 - 1) * 0.5 + Math.sin(2 * Math.PI * 1400 * t)) * Math.exp(-t / 0.003) * 0.1 * pg(0.15, c); }
  }
}
function beachFill(d, len, c) {
  const LOOP = 16, r = rng(151 + c * 5), rs = rng(921); let p = 0, q = 0, h = 0;
  for (let i = 0; i < len; i++) {   // sóng vỗ: chu kỳ 8 giây, hai tai lệch pha
    const t = i / SR, w = r() * 2 - 1, ph = 2 * Math.PI * t / 8 + c * 0.9 - 1.2;
    const sw = Math.pow(0.5 + 0.5 * Math.sin(ph), 2.2), back = Math.pow(Math.max(0, Math.sin(ph - 1.1)), 2);
    p = 0.9 * p + 0.1 * w; q = 0.995 * q + 0.005 * w; h = 0.6 * h + 0.4 * w;
    d[i] = q * 7 * (0.3 + 0.9 * sw) + (p - q) * 0.3 * sw * sw + (h - p) * 0.18 * back;
  }
  for (let k = 0; k < 5; k++) {   // hải âu kêu
    const t0 = 1 + rs() * (LOOP - 3), pos = rs(), amp = 0.025 + rs() * 0.025;
    for (let j = 0; j < 3; j++) {
      const s0 = Math.floor((t0 + j * 0.22) * SR), nn = Math.floor(0.2 * SR); let ph = 0;
      for (let i = 0; i < nn && s0 + i < len; i++) {
        const u = i / nn; ph += 2 * Math.PI * (2300 - 900 * u + 80 * Math.sin(2 * Math.PI * 14 * u)) / SR;
        d[s0 + i] += (Math.sin(ph) * 0.7 + Math.sin(2 * ph) * 0.3) * Math.pow(Math.sin(Math.PI * u), 0.8) * amp * pg(pos, c);
      }
    }
  }
}
function glacierFill(d, len, c) {   // núi băng tuyết rơi: không khí lặng, gió xa trên sườn núi rất êm, tiếng "sss" tuyết rơi cực khẽ, hợp âm dịu kiểu lofi
  const r = rng(161 + c * 5); let a = 0, v = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, w = r() * 2 - 1;
    a = 0.993 * a + 0.007 * w;                     // không khí lặng, trầm
    v = 0.9997 * v + 0.0003 * w;                   // gió xa trên sườn núi
    s1 = 0.6 * s1 + 0.4 * w; s2 = 0.97 * s2 + 0.03 * s1;   // tuyết rơi: dải nhiễu cao rất nhỏ (s1 - s2)
    const breeze = 0.6 + 0.4 * Math.sin(2 * Math.PI * t / 9 + c) * Math.sin(2 * Math.PI * t / 6 + 1);
    d[i] = a * 1.6 + v * 9 * breeze + (s1 - s2) * 0.012;
  }
  [146.833, 220, 261.611, 329.611].forEach((fr, j) => {   // hợp âm Dm9 dịu
    for (let i = 0; i < len; i++) { const t = i / SR; d[i] += Math.sin(2 * Math.PI * fr * t + c * 0.5) * 0.009 * (0.55 + 0.45 * Math.sin(2 * Math.PI * t / 6 + j)); }
  });
}
const sceneBufs = {};
function hillFill(d, len, c) {   // biển xa lặng: sóng vỗ thưa và êm, gió nhẹ trên đồi cỏ
  const r = rng(171 + c * 5); let p = 0, q = 0, v = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR, w = r() * 2 - 1, sw = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 10 + c * 0.8), 2);
    p = 0.95 * p + 0.05 * w; q = 0.997 * q + 0.003 * w; v = 0.9995 * v + 0.0005 * w;
    d[i] = q * 6 * (0.35 + 0.65 * sw) + p * 0.5 * (0.2 + 0.5 * sw) + v * 10 * (0.6 + 0.4 * Math.sin(2 * Math.PI * t / 10 + 1));
  }
}
function sceneBuf(id) {
  if (!ctx || !audioWanted) return null;
  if (!sceneBufs[id]) sceneBufs[id] = { city: () => mkLoopBuf(30, cityFill), forest: () => mkLoopBuf(16, forestFill), beach: () => mkLoopBuf(16, beachFill), glacier: () => mkLoopBuf(18, glacierFill), hill: () => mkLoopBuf(20, hillFill) }[id]();
  return sceneBufs[id];
}

function tick() {
  frame++;
  blink = frame % 42 === 0;
  if (ROOM.cur === "study") {
    if (frame % 90 === 0) flipFrame = 0; else if (flipFrame >= 0) { flipFrame++; if (flipFrame > 4) flipFrame = -1; }
    curtAmt += clamp((CURT_T[state.curtain] || 0) - curtAmt, -0.15, 0.15);
    an.clearRect(0, 0, W, H);
    drawWindow(an, frame);
    drawCurtains(an, curtAmt, "study");
    drawFire(an, frame);
    drawCharacter(an, frame);
    if (state.headphone.on) drawHeadNotes(an, frame);
    an.drawImage(deskCache, 0, 0);
    drawDeskTop(an, frame);
    drawLight(frame);
  } else if (ROOM.cur === "bed") {
    curtBed += clamp(({ open: 0, half: 0.5, closed: 1 })[state.bed.curtain] - curtBed, -0.15, 0.15);
    an.clearRect(0, 0, W, H);
    drawBedAnim(an, frame);
    drawLightBed(frame);
  } else {
    if (frame % 90 === 0) flipFrame = 0; else if (flipFrame >= 0) { flipFrame++; if (flipFrame > 4) flipFrame = -1; }
    an.clearRect(0, 0, W, H);
    drawOutAnim(an, frame);
    drawLightOut(frame);
  }
  itemsById.forEach(drawItemSprite);
}
let lastT = 0, loopPaused = !!window.__focuspacePauseLoop;   // chỉ kiểm thử bật, để vẽ tất định từ lúc tải (docs/ENGINE-REFACTOR.md, Bước 0)
function loop(t) {
  if (!loopPaused && !document.hidden && t - lastT >= 100) { lastT = t; tick(); }
  requestAnimationFrame(loop);
}

/* ============================================================
   PHÒNG: cấu hình từng phòng
   ============================================================ */
const ROOM = { cur: state.room, busy: false };
const ROOMCFG = {
  study: {
    name: "Phòng học",
    sound: ["tv", "cat", "clock"],
    list: () => state.items, setList: v => { state.items = v; },
    get surfaces() { return Placement.studyGeometry(state.fireSide).surfaces; },   // mặt bàn + mặt trên lò sưởi (areas/items-audio/engine/placement.ts)
    shelves: Placement.STUDY_SHELVES,   // 3 tầng giá treo tường: đồ kéo lại gần sẽ tự khớp vào
    fixed: {
      window:    { x: 112, y: 6,  w: 96, h: 74, label: "Cửa sổ · thời tiết & rèm" },
      fireplace: { x: 272, y: 40, w: 50, h: 80, label: "Lò sưởi" },   // khớp hình lò: mặt lò y 40 → đáy chân lò y 120
      rug:       { x: 66,  y: 150, w: 188, h: 26, label: "Thảm · đổi họa tiết" },
      headphone: { x: 146, y: 73, w: 28, h: 20, label: "Tai nghe · nhạc Lo-fi" },
    },
  },
  bed: {
    name: "Phòng ngủ",
    sound: ["radio", "diffuser", "vinyl", "musicbox", "fan", "cat", "clock"],
    list: () => state.bed.items, setList: v => { state.bed.items = v; },
    shelves: Placement.BED_GEOMETRY.shelves,     // giá treo tường + ngăn trên tủ đầu giường (placement.ts)
    surfaces: Placement.BED_GEOMETRY.surfaces,   // mặt tủ đầu giường, mặt chăn
    fixed: {
      window:  { x: 122, y: 6,  w: 76, h: 68, label: "Cửa sổ · thời tiết & rèm" },
      bedlamp: { x: 285, y: 96, w: 18, h: 28, label: "Đèn ngủ · bật/tắt" },
      wallclock: { x: 215, y: 26, w: 25, h: 25, label: "Đồng hồ treo tường" },
      rug:     { x: 174, y: 124, w: 142, h: 49, label: "Thảm · đổi họa tiết" },   // khớp thảm vẽ ở drawBedRug (x 174–316, đáy y 173); mép trên chừa 2 px cho đèn ngủ
    },
  },
  out: {
    name: "Sân vườn",
    sound: [],
    list: () => [], setList: () => {},
    surfaces: [], shelves: [],
    fixed: {
      headphone: { x: 146, y: 87, w: 28,  h: 23,  label: "Tai nghe · nhạc Lo-fi" },
    },
  },
};

/* ============================================================
   KHUNG PHÒNG + TỶ LỆ HIỂN THỊ
   ============================================================ */
const room = $("room"), itemsEl = $("items"), stageWrap = $("stageWrap");
let S = 2;
function layout() {
  const r = box(stageWrap);
  const maxW = Math.max(200, r.width - 10), maxH = Math.max(112, r.height - 10);
  let w = Math.min(maxW, maxH * W / H);
  if (!isRot() && window.innerWidth <= 720) w = maxW;
  S = w / W;
  room.style.width = w + "px"; room.style.height = (w * H / W) + "px";
  itemsById.forEach(placeObj);
  hotspots.forEach(placeHot);
}
new ResizeObserver(layout).observe(stageWrap);

/* ---------- Nguồn âm cố định của từng phòng ---------- */
const FS = ROOMCFG.study.fixed;
const windowEm = new Emitter(160, 46, true, roomOut.study, LISTENERS.study, true);    // âm nền ngoài cửa sổ
const fireEm = new Emitter(FS.fireplace.x + 24, FS.fireplace.y + 50, false, roomOut.study, LISTENERS.study, true);   // lò sưởi: âm nền
const headEm = new Emitter(160, 100, false, roomOut.study, LISTENERS.study);          // tai nghe nằm đúng điểm nghe: pan = 0, gain = 1
const wallClockEm = new Emitter(227, 37, false, roomOut.bed, LISTENERS.bed, true);    // tích tắc: âm nền
const bedWindowEm = new Emitter(160, 42, true, roomOut.bed, LISTENERS.bed, true);     // âm nền ngoài cửa sổ
const sceneEm = new Emitter(160, 60, false, roomOut.out, LISTENERS.out);              // âm thanh khung cảnh: ngay phía sau lưng, nghe đều hai tai
const SCENE_GAIN = 0.5;   // mọi tiếng của khung cảnh sân vườn còn 50%
sceneEm.scale = SCENE_GAIN;
const outHeadEm = new Emitter(160, 100, false, roomOut.out, LISTENERS.out);           // tai nghe của người ngồi xích đu (dùng chung cài đặt với tai nghe phòng học)
const BED_WEATHERS = [
  { id: "stars", label: "Đêm sao",  sub: "Tiếng dế mèn" },
  { id: "rain",  label: "Mưa đêm",  sub: "Tiếng mưa trên mái" },
  { id: "wind",  label: "Tuyết rơi", sub: "Tiếng gió nhẹ" },
];
const BED_WEATHER_BUF = { stars: "stars", rain: "roof", wind: "wind" };
function applyWindow() { windowEm.play(BUF.clear && BUF[state.weather]); windowEm.setLevel(state.windowOn, state.windowVol); }
function applyBedWindow() { bedWindowEm.play(BUF.stars && BUF[BED_WEATHER_BUF[state.bed.weather]]); bedWindowEm.setLevel(state.bed.windowOn, state.bed.windowVol); }
function redrawBg() { bg.clearRect(0, 0, W, H); if (ROOM.cur === "study") drawStatic(bg); else if (ROOM.cur === "bed") drawStaticBed(bg); else drawOutBackdrop(); }
function applyFire() { FS.fireplace.x = state.fireSide === "left" ? 6 : 272; fireEm.setPos(FS.fireplace.x + 23, 90); fireEm.play(BUF.fire); fireEm.setLevel(state.fireOn, state.fireVol); }
function applyFire0() { fireEm.play(BUF.fire); fireEm.setLevel(state.fireOn, state.fireVol); }
function applyHeadphone() {
  const h = state.headphone, b = lofiBuf("lofi", h.track);
  headEm.play(b, LOFI_XF); headEm.setLevel(h.on, h.vol);
  outHeadEm.play(b, LOFI_XF); outHeadEm.setLevel(h.on, h.vol);   // cùng một tai nghe, nghe được cả trong nhà lẫn ngoài sân
}
function applyScene() { const so = state.out; sceneEm.play(sceneBuf(so.scene)); sceneEm.setLevel(so.on, so.vol); }
function applyRadio() { itemsById.forEach(o => { if (o.data.type === "radio") applyItemAudio(o); }); }
function applyWallClock() { wallClockEm.setLevel(state.bed.clock.on, state.bed.clock.vol); }   // tiếng tích tắc phát từng giây (xem vòng lặp đồng hồ treo tường)
function playClick() {
  if (!ctx || !BUF.click) return;
  const s = ctx.createBufferSource(); s.buffer = BUF.click; const g = ctx.createGain(); g.gain.value = 0.8; s.connect(g); g.connect(master); s.start();
}
if (ctx) {
  applyWindow(); applyFire(); applyBedWindow(); applyHeadphone(); applyWallClock(); applyScene();   // chỉ đặt mức âm; bộ đệm dựng sau cú nhấp đầu (startAudio)
  ["study", "bed", "out"].forEach(k => { roomOut[k].gain.value = ROOM.cur === k ? 1 : 0; });
}
function startAudio() {   // sau cú nhấp đầu: dựng và gắn âm thanh, mỗi nguồn một tác vụ riêng để không chặn luồng chính lâu
  const steps = [() => itemsById.forEach(applyItemAudio), applyHeadphone, applyWindow, applyFire, applyBedWindow, applyWallClock, applyScene];
  steps.forEach((f, i) => setTimeout(f, i * 50));
  SCENE_IDS.forEach((id, i) => setTimeout(() => sceneBuf(id), 1500 + 400 * i));   // dựng sẵn âm các khung cảnh còn lại, mỗi cảnh một nhịp
}

/* ---------- Vùng bấm cố định (cửa sổ, lò sưởi, kệ sách, đèn ngủ) ---------- */
let hotspots = [];
function buildHotspots() {
  hotspots.forEach(b => b.remove()); hotspots = [];
  Object.entries(ROOMCFG[ROOM.cur].fixed).forEach(([key, d]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "hot"; b.setAttribute("aria-label", d.label);
    b.innerHTML = `<span class="tag">${d.label}</span>`;
    b._d = d; b._key = key;
    b.addEventListener("click", e => { e.stopPropagation(); openPop(key, b); });
    itemsEl.appendChild(b); hotspots.push(b);
  });
}
function placeHot(b) { const d = b._d; Object.assign(b.style, { left: d.x * S + "px", top: d.y * S + "px", width: d.w * S + "px", height: d.h * S + "px" }); }

/* ---------- Đồ vật di động ---------- */
const itemsById = new Map();
function emCenter(d) { const t = TYPES[d.type]; return [d.x + t.w / 2, d.y + t.h / 2]; }
/* Quy tắc đặt đồ:
   - Đèn, ly cà phê (phòng học): chỉ trượt dọc mặt bàn.
   - Đồ khác: thả lên một mặt phẳng (mặt bàn, mặt tủ đầu giường, mặt chăn) thì tự đặt sát mặt đó;
     thả phía trước thì đứng trên sàn; chỗ khác đứng trên sàn. */
function clampPos(d) {   // quy tắc đặt đồ BR-03→06: areas/items-audio/engine/placement.ts
  const cfg = ROOMCFG[ROOM.cur];
  Object.assign(d, Placement.clampPos(d, TYPES[d.type], ROOM.cur, cfg, cfg.list(), TYPES.catbed));
}
function syncCats(bedObj) {   // kéo giường mèo thì mèo đang nằm trên đó đi theo
  const b = bedObj.data; if (b.type !== "catbed") return;
  ROOMCFG[ROOM.cur].list().forEach(d => {
    if (d.type !== "cat" || d.bedId !== b.id) return;
    d.x = b.x + 3; d.y = b.y + 8 - TYPES.cat.h;
    const o = itemsById.get(d.id); if (o) { placeObj(o); if (o.em) o.em.setPos(...emCenter(d)); }
  });
}
function spawn(d) {
  clampPos(d);
  const t = TYPES[d.type];
  const el = document.createElement("button");
  el.type = "button"; el.className = "obj"; el.setAttribute("aria-label", t.name + " — kéo để di chuyển, Enter để mở bảng điều khiển");
  const cv = document.createElement("canvas"); cv.width = t.w; cv.height = t.h; el.appendChild(cv);
  itemsEl.appendChild(el);
  const em = t.sound ? new Emitter(...emCenter(d), t.hp, roomOut[ROOM.cur], LISTENERS[ROOM.cur], t.bg) : null;
  if (em && t.gain) em.scale = t.gain;
  const o = { data: d, el, ctx: cv.getContext("2d"), em };
  itemsById.set(d.id, o);
  if (d.type === "lamp") lampObj = o;
  placeObj(o); drawItemSprite(o);
  applyItemAudio(o);
  bindDrag(o);
  return o;
}
function itemBuffer(d) {
  switch (d.type) {
    case "headphone": case "radio": return lofiBuf("lofi", d.track);
    case "vinyl": return lofiBuf("sleep", d.track);
    case "diffuser": return BUF.bubble;
    default: return BUF[d.type];
  }
}
function applyItemAudio(o) {
  if (!ctx || !o.em) return;
  o.em.play(itemBuffer(o.data), ["radio", "vinyl"].includes(o.data.type) ? LOFI_XF : 0.3);
  o.em.setLevel(o.data.on, o.data.vol);
  if (o.data.type === "cat") {   // rù rù theo lượt: vừa bật (hoặc vừa có âm thanh) thì rù rù ngay, tắt thì dừng lịch
    if (!o.data.on || !o.em.cur) catPurrStop(o.em); else if (!o.em.pt) catPurrStart(o.em);
  }
}
function placeObj(o) {
  const t = TYPES[o.data.type];
  o.el.style.width = t.w * S + "px"; o.el.style.height = t.h * S + "px";
  o.el.style.transform = `translate3d(${o.data.x * S}px,${o.data.y * S}px,0)`;
  o.el.style.zIndex = 10 + Math.round(o.data.y + t.h) + (o.data.type === "cat" && o.data.bedId ? 3 : 0); // Auto Z-index theo trục Y; mèo đang nằm trong giường mèo luôn nằm trên giường
}
function removeItem(id) {
  const o = itemsById.get(id); if (!o || TYPES[o.data.type].fixed) return;
  if (o.em) o.em.destroy();
  o.el.remove(); itemsById.delete(id);
  const cfg = ROOMCFG[ROOM.cur]; cfg.setList(cfg.list().filter(i => i.id !== id));
  closePop(); save();
}
/* Thông báo ngắn cho người dùng (ví dụ phòng đã đủ đồ): trang Căn phòng (Room.tsx) hiện ở ô role="status" dưới màn hình */
function notify(msg) { window.dispatchEvent(new CustomEvent("focuspace:notice", { detail: msg })); }
function addItem(type, x, y) {
  if (!Placement.canAdd(ROOMCFG[ROOM.cur].list().length)) { notify(Placement.ROOM_FULL_MESSAGE); return; }   // BR-06 / AC-04.2: phòng đủ 25 đồ thì không thêm, chỉ thông báo
  if (!Placement.canPlaceIn(type, ROOM.cur)) return;   // BR-05: giường mèo chỉ ở Phòng ngủ
  const t = TYPES[type];
  const d = { id: uid(), type, x: x - t.w / 2, y: y - t.h / 2, on: type !== "clock", vol: t.vol ?? 0.5, track: 0 };   // đồng hồ: tích tắc mặc định tắt
  if (type === "frame") d.art = Math.random() * ART_N | 0;   // mỗi khung ảnh mới nhận một tranh ngẫu nhiên
  clampPos(d); ROOMCFG[ROOM.cur].list().push(d); spawn(d); save();
}

/* ---------- Kéo thả ---------- */
const toolbar = $("toolbar"), tray = $("tray");
const meter = document.createElement("div"); meter.className = "drag-meter"; meter.hidden = true;
meter.innerHTML = `<div class="meter-row"><span>Trái</span><span id="mtxt"></span><span>Phải</span></div><div class="meter"><i id="mdot"></i></div>`;
document.body.appendChild(meter);
function toLogical(e) { const r = box(room), p = pt(e); return [(p.x - r.left) / S, (p.y - r.top) / S]; }
function inRect(el, e) { if (el.hidden) return false; const r = box(el), p = pt(e); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; }
function overTrash(e) { return inRect(toolbar, e) || inRect(tray, e); }   // thả đồ lên thanh công cụ = xóa
function panLabel(p) { return Math.abs(p) < 0.05 ? "Chính giữa" : (p < 0 ? "Trái " : "Phải ") + Math.round(Math.abs(p) * 100) + "%"; }
function showMeter(e, sp) {
  meter.hidden = false;
  const p = pt(e), v = vp();
  meter.style.left = clamp(p.x + 16, 8, v.w - 170) + "px";
  meter.style.top = clamp(p.y + 20, 8, v.h - 50) + "px";
  $("mdot").style.left = ((sp.pan + 1) / 2 * 100) + "%";
  $("mtxt").textContent = sp.bg ? "Âm nền · nghe đều hai tai" : panLabel(sp.pan) + " · gain " + sp.gain.toFixed(2);
}
function bindDrag(o) {
  const t = TYPES[o.data.type];
  let start = null, off = [0, 0], moved = false;
  o.el.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    e.preventDefault(); o.el.setPointerCapture(e.pointerId); o.el.focus({ preventScroll: true });
    const [lx, ly] = toLogical(e); start = [e.clientX, e.clientY]; off = [lx - o.data.x, ly - o.data.y]; moved = false;
  });
  o.el.addEventListener("pointermove", e => {
    if (!start) return;
    if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 4) return;
    if (!moved) { moved = true; o.el.classList.add("dragging"); closePop(); }
    const [lx, ly] = toLogical(e);
    o.data.x = lx - off[0]; o.data.y = ly - off[1]; clampPos(o.data); placeObj(o); syncCats(o);
    toolbar.classList.toggle("is-drop", !t.fixed && overTrash(e));
    if (o.em) { o.em.setPos(...emCenter(o.data)); showMeter(e, o.em.sp); }
  });
  const end = e => {
    if (!start) return;
    start = null; o.el.classList.remove("dragging"); meter.hidden = true;
    if (!moved) { if (o.data.type === "cat") wakeCat(o); openPop(o.data.id, o.el); return; }
    const del = !t.fixed && overTrash(e); toolbar.classList.remove("is-drop");
    if (del) removeItem(o.data.id); else save(); // tự lưu mỗi khi thả chuột
  };
  o.el.addEventListener("pointerup", end);
  o.el.addEventListener("pointercancel", end);
  o.el.addEventListener("click", e => { if (e.detail === 0) openPop(o.data.id, o.el); }); // kích hoạt bằng bàn phím
  o.el.addEventListener("keydown", e => {
    const step = e.shiftKey ? 8 : 2, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (k) { e.preventDefault(); o.data.x += k[0]; o.data.y += k[1]; clampPos(o.data); placeObj(o); syncCats(o); if (o.em) o.em.setPos(...emCenter(o.data)); save(); }
    if ((e.key === "Delete" || e.key === "Backspace") && !t.fixed) removeItem(o.data.id);
  });
}

/* ---------- Floating Icon Toolbar + khay đồ vật ---------- */
let trayKind = null;
function trayDef(kind) { const d = TRAYS[kind]; return kind === "sound" ? { ...d, types: ROOMCFG[ROOM.cur].sound } : { ...d, types: d.types.filter(t => !TYPES[t].bedOnly || ROOM.cur === "bed") }; }
function closeTray() {
  trayKind = null; tray.hidden = true; toolbar.classList.remove("tray-open");
  toolbar.querySelectorAll(".tb-btn").forEach(b => b.setAttribute("aria-pressed", "false"));
}
function mixerRows() {
  const cur = ROOM.cur, rows = [], push = (label, get, set) => rows.push({ label, get, set });
  rows.push({ label: "Âm lượng tổng", master: true, get: () => [state.masterOn, state.masterVol], set: (on, v) => { state.masterOn = on; state.masterVol = v; if (ctx) ramp(master.gain, masterGainOf(), 0.1); } });   // điều khiển toàn bộ âm thanh
  if (cur === "study") {
    push("Cửa sổ · " + WEATHERS.find(w => w.id === state.weather).label, () => [state.windowOn, state.windowVol], (on, v) => { state.windowOn = on; state.windowVol = v; applyWindow(); });
    push("Lò sưởi", () => [state.fireOn, state.fireVol], (on, v) => { state.fireOn = on; state.fireVol = v; applyFire(); });
  } else if (cur === "bed") {
    const bs = state.bed;
    push("Cửa sổ · " + BED_WEATHERS.find(w => w.id === bs.weather).label, () => [bs.windowOn, bs.windowVol], (on, v) => { bs.windowOn = on; bs.windowVol = v; applyBedWindow(); });
    push("Đồng hồ tích tắc", () => [bs.clock.on, bs.clock.vol], (on, v) => { bs.clock.on = on; bs.clock.vol = v; applyWallClock(); });
  } else {
    const so = state.out;
    push("Khung cảnh · " + SCENES.find(x => x.id === so.scene).label, () => [so.on, so.vol], (on, v) => { so.on = on; so.vol = v; applyScene(); });
  }
  if (cur !== "bed") push("Tai nghe", () => [state.headphone.on, state.headphone.vol], (on, v) => { state.headphone.on = on; state.headphone.vol = v; applyHeadphone(); });
  ROOMCFG[cur].list().forEach(d => {
    const t = TYPES[d.type]; if (!t.sound) return;
    push(t.name, () => [d.on, d.vol], (on, v) => { d.on = on; d.vol = v; const o = itemsById.get(d.id); if (o) applyItemAudio(o); });
  });
  return rows;
}
function updateMix() {
  const n = mixerRows().filter(r => { const [on, v] = r.get(); return !r.master && on && v > 0; }).length;
  $("mixCount").textContent = n + " nguồn âm thanh";
}
setInterval(updateMix, 700);
function renderMixer() {
  const rows = mixerRows();
  tray.innerHTML = `<h3>Bảng âm lượng</h3><p class="note">Dòng đầu chỉnh âm lượng cả phòng, các dòng dưới chỉnh từng nguồn.</p><div class="mix">${rows.map((r, i) => { const [on, v] = r.get(); return `<div class="mrow${r.master ? " master" : ""}"><div class="row"><span>${r.label}</span><button type="button" class="switch" role="switch" data-mi="${i}" aria-checked="${on}" aria-label="${r.label}"></button></div><div class="mvrow"><input type="range" min="0" max="100" value="${Math.round(v * 100)}" data-mv="${i}" aria-label="Âm lượng ${r.label}"><output class="mpct" id="mp${i}">${Math.round(v * 100)}%</output></div></div>`; }).join("")}</div>`;
  tray.querySelectorAll("[data-mi]").forEach(b => b.addEventListener("click", () => {
    const r = rows[+b.dataset.mi], [on, v] = r.get(); r.set(!on, v); b.setAttribute("aria-checked", String(!on)); save(); updateMix();
  }));
  tray.querySelectorAll("[data-mv]").forEach(el => {
    el.addEventListener("input", () => { const r = rows[+el.dataset.mv]; r.set(r.get()[0], el.value / 100); $("mp" + el.dataset.mv).textContent = el.value + "%"; });
    el.addEventListener("change", () => { save(); updateMix(); });
  });
}
function drawScenePreview(c2, sc) {
  const t = document.createElement("canvas"); t.width = W; t.height = H; const c = t.getContext("2d");
  drawSky(c, sc); drawSceneBack(c, sc); drawGround(c, sc); drawSceneFront(c, sc); drawForegroundOut(c, sc); if (sc === "forest") drawApples(c);
  c2.imageSmoothingEnabled = false; c2.drawImage(t, 0, 0, c2.canvas.width, c2.canvas.height);
}
function renderSceneTray() {
  tray.innerHTML = `<h3>Khung cảnh</h3><p class="note">Bấm vào ảnh để đổi khung cảnh.</p><div class="scenes">${SCENES.map(s => `<button type="button" class="scn" data-sc="${s.id}" aria-pressed="${state.out.scene === s.id}"><canvas width="160" height="90"></canvas><b>${s.label}</b><small>${s.sub}</small></button>`).join("")}</div>`;
  tray.querySelectorAll(".scn").forEach(b => { drawScenePreview(b.querySelector("canvas").getContext("2d"), b.dataset.sc); b.addEventListener("click", () => setScene(b.dataset.sc)); });
}
function openTray(kind) {
  closePop();
  trayKind = kind;
  tray.hidden = false; toolbar.classList.add("tray-open");
  toolbar.querySelectorAll(".tb-btn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tray === kind)));
  tray.classList.toggle("wide", kind === "mixer" || kind === "scene");
  if (kind === "mixer") renderMixer();
  else if (kind === "scene") renderSceneTray();
  else {
    const def = trayDef(kind);
    tray.innerHTML = `<h3>${def.title}</h3><p class="note">${def.note}</p><div class="cards"></div>`;
    const cards = tray.querySelector(".cards");
    def.types.forEach(type => cards.appendChild(makeCard(type)));
  }
}
function makeCard(type) {
  const t = TYPES[type];
  const b = document.createElement("button");
  b.type = "button"; b.className = "card"; b.setAttribute("aria-label", "Thêm " + t.name);
  const cv = document.createElement("canvas"); paintType(cv, type, false);
  const sc = Math.min(40 / t.w, 32 / t.h); cv.style.width = t.w * sc + "px"; cv.style.height = t.h * sc + "px";
  b.innerHTML = `<span class="ico"></span><span class="nm">${t.name}</span>`;
  b.querySelector(".ico").appendChild(cv);
  let ghost = null, moved = false, start = null;
  b.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    e.preventDefault(); b.setPointerCapture(e.pointerId); start = [e.clientX, e.clientY]; moved = false;
  });
  b.addEventListener("pointermove", e => {
    if (!start) return;
    if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 4) return;
    if (!ghost) {
      moved = true; closePop();
      ghost = document.createElement("div"); ghost.className = "ghost";
      const g = document.createElement("canvas"); paintType(g, type, true);
      ghost.appendChild(g); document.body.appendChild(ghost);
    }
    const p = pt(e);
    Object.assign(ghost.style, { width: t.w * S + "px", height: t.h * S + "px", left: p.x - t.w * S / 2 + "px", top: p.y - t.h * S / 2 + "px" });
    const [lx, ly] = toLogical(e);
    if (t.sound && lx >= 0 && lx <= W && ly >= 0 && ly <= H) showMeter(e, spatial(lx, ly, LISTENERS[ROOM.cur])); else meter.hidden = true;
  });
  const end = e => {
    if (!start) return; start = null; meter.hidden = true;
    if (ghost) { ghost.remove(); ghost = null; }
    const [lx, ly] = toLogical(e);
    if (moved) { if (lx >= 0 && lx <= W && ly >= 0 && ly <= H) { addItem(type, lx, ly); closeTray(); } }
    else { addItem(type, 60 + Math.random() * 200, 160); closeTray(); }   // bấm thẳng: đặt vào chỗ mặc định
  };
  b.addEventListener("pointerup", end);
  b.addEventListener("pointercancel", end);
  b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addItem(type, 60 + Math.random() * 200, 160); closeTray(); } });
  return b;
}
toolbar.querySelectorAll(".tb-btn").forEach(b => b.addEventListener("click", () => {
  if (trayKind === b.dataset.tray) closeTray(); else openTray(b.dataset.tray);
}));
document.addEventListener("pointerdown", e => { if (trayKind && !toolbar.contains(e.target) && !tray.contains(e.target)) closeTray(); });

/* ============================================================
   POMODORO (phòng học) + HẸN GIỜ NGỦ (phòng ngủ)
   ============================================================ */
function fmt(s) { s = Math.max(0, s); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
const PHASE_LABEL = { focus: "Focus", short: "Nghỉ ngắn", long: "Nghỉ dài" };
function savePomoCfg() { try { localStorage.setItem(POMO_KEY, JSON.stringify(pomoCfg)); } catch { /* trình duyệt chặn lưu: vẫn dùng trong phiên */ } }
function pomoToggle() {
  if (pomo.running) { pomo.running = false; pomo.remaining = Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000)); }
  else { pomo.running = true; pomo.endAt = Date.now() + pomo.remaining * 1000; tel.pomodoroStart(pomo.mode, phaseSeconds(pomoCfg, pomo.mode)); }   // phiên đã mở (tiếp tục sau Tạm dừng) thì telemetry bỏ qua
  renderPomo();
}
function pomoPause() { if (pomo.running) pomoToggle(); }
function pomoSetPhase(phase) { pomo.mode = phase; pomo.running = false; pomo.remaining = phaseSeconds(pomoCfg, phase); renderPomo(); }
function pomoReset() { tel.pomodoroEnd("reset"); pomo.done = 0; pomoSetPhase("focus"); }   // Đặt lại vòng: về phiên Focus đầu tiên (AC-05.4)
function pomoSkip() { if (pomo.mode === "focus") return; tel.pomodoroEnd("reset"); if (pomo.mode === "long") pomo.done = 0; pomoSetPhase("focus"); }
/* Đổi nhịp: đang dừng thì áp dụng ngay; đang chạy thì phiên hiện tại giữ nguyên, nhịp mới dùng từ phiên sau (AC-05.5) */
function pomoSetRhythm(id) {
  pomoCfg = { ...pomoCfg, rhythm: id }; savePomoCfg();
  if (!pomo.running) { if (pomo.done >= rhythmOf(pomoCfg).rounds) pomo.done = 0; pomo.remaining = phaseSeconds(pomoCfg, pomo.mode); }
  renderPomo();
}
function pomoSetCustom(key, minutes) {
  pomoCfg = setCustom(pomoCfg, key, minutes); savePomoCfg();
  if (!pomo.running && pomoCfg.rhythm === "custom" && key === pomo.mode) pomo.remaining = phaseSeconds(pomoCfg, pomo.mode);
  renderPomo();
}
function pomoPhaseLine() {
  const n = rhythmOf(pomoCfg).rounds;
  return pomo.mode === "focus" ? `Focus · phiên ${Math.min(pomo.done + 1, n)} / ${n}` : PHASE_LABEL[pomo.mode];
}
function tickClocks() {   // một tiếng tích tắc mỗi khi số giây giảm; tiếng "tích" và "tắc" xen kẽ
  pomo.tk = !pomo.tk;
  itemsById.forEach(o => { if (o.data.type === "clock" && o.em) o.em.oneShot(pomo.tk ? BUF.tick : BUF.tock, 1, true); });
}
function renderPomoTime() {   // mỗi nhịp đếm chỉ cập nhật số giờ, không dựng lại bảng Nhịp học
  $("pomoMiniTime").textContent = fmt(pomo.remaining);
  const big = document.getElementById("pomoBig"); if (big) big.textContent = fmt(pomo.remaining);
}
function renderPomo() {
  const n = rhythmOf(pomoCfg).rounds, done = Math.min(pomo.done, n);
  $("pomoMiniMode").textContent = PHASE_LABEL[pomo.mode];
  $("pomoMiniBtn").textContent = pomo.running ? "Tạm dừng" : "Bắt đầu";
  const dots = $("pomoDots");
  dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < done ? "done" : pomo.mode === "focus" && i === done ? "cur" : ""}"></i>`).join("");
  dots.setAttribute("aria-label", `Vòng này: ${done} / ${n} phiên Focus`);
  const pb = document.getElementById("pomoPlay"); if (pb) pb.textContent = pomo.running ? "Tạm dừng" : "Bắt đầu";
  const ph = document.getElementById("pomoPhase"); if (ph) ph.textContent = pomoPhaseLine();
  renderPomoTime();
  if (!$("pomoPanel").hidden) renderPomoPanel();
}

/* Bảng Nhịp học: bấm số giờ trên header để mở / đóng; điện thoại hiện thành bảng trượt từ dưới lên (room.css) */
const CHEV_X = `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const CUSTOM_ROWS = [["focus", "Focus", 5], ["short", "Nghỉ ngắn", 1], ["long", "Nghỉ dài", 5]];
function renderPomoPanel() {
  const panel = $("pomoPanel"), r = rhythmOf(pomoCfg), n = r.rounds, done = Math.min(pomo.done, n);
  const a = document.activeElement, keep = a && panel.contains(a) ? ["data-rh", "data-cu", "data-pp"].map(k => a.getAttribute(k) && `[${k}="${a.getAttribute(k)}"]${a.dataset.d ? `[data-d="${a.dataset.d}"]` : ""}`).find(Boolean) : null;
  const list = RHYTHM_IDS.map(id => {
    const x = id === "custom" ? null : RHYTHMS[id], on = pomoCfg.rhythm === id;
    const desc = x ? `${x.focus} / ${x.short} phút · nghỉ dài ${x.long} sau ${x.rounds} phiên` : "Tự đặt 3 thời lượng, nghỉ dài sau 4 phiên";
    return `<button type="button" role="radio" aria-checked="${on}" data-rh="${id}"><span class="pp-dot"></span><span><b>${x ? x.name : "Tùy chỉnh"}</b><small>${desc}</small></span></button>`;
  }).join("");
  const custom = pomoCfg.rhythm !== "custom" ? "" : `<div class="pp-custom">${CUSTOM_ROWS.map(([k, l, s]) => `<div class="pp-row"><span>${l}</span><span class="stp"><button type="button" data-cu="${k}" data-d="-${s}" aria-label="Giảm ${s} phút ${l.toLowerCase()}">−</button><output>${pomoCfg.custom[k]} phút</output><button type="button" data-cu="${k}" data-d="${s}" aria-label="Tăng ${s} phút ${l.toLowerCase()}">+</button></span></div>`).join("")}</div>`;
  let bar = "";
  for (let i = 0; i < n; i++) {
    const last = i === n - 1, bp = last ? "long" : "short";
    bar += `<i class="f${i < done ? " done" : ""}${pomo.mode === "focus" && i === done ? " cur" : ""}" style="flex:${r.focus}"></i>`;
    bar += `<i class="b${i < done - 1 || (pomo.mode === "focus" && i < done) ? " done" : ""}${pomo.mode === bp && i === done - 1 ? " cur" : ""}" style="flex:${last ? r.long : r.short}"></i>`;
  }
  panel.innerHTML = `<div class="pp-head"><span>Nhịp học</span><button type="button" class="pp-x" data-pp="close" aria-label="Đóng">${CHEV_X}</button></div>
    <div class="pp-list" role="radiogroup" aria-label="Chọn nhịp học">${list}</div>${custom}
    <div class="pp-track"><small>Vòng này: ${done} / ${n} phiên Focus</small><div class="pp-bar" aria-hidden="true">${bar}</div></div>
    ${pomo.running ? `<p class="pp-note" role="status">Phiên đang chạy giữ nguyên; nhịp mới áp dụng từ phiên sau.</p>` : ""}
    <div class="pp-actions">${pomo.mode !== "focus" ? `<button type="button" class="btn" data-pp="skip">Bỏ qua lượt nghỉ</button>` : ""}<button type="button" class="btn" data-pp="reset">Đặt lại vòng</button></div>`;
  if (keep) { const el = panel.querySelector(keep); if (el) el.focus(); }
}
function openPomoPanel(open) {
  const panel = $("pomoPanel"), trig = $("pomoTrig");
  if (open === undefined) open = panel.hidden;
  panel.hidden = !open; trig.setAttribute("aria-expanded", String(open));
  if (open) { closePop(); closeTray(); renderPomoPanel(); const c = panel.querySelector('[aria-checked="true"]'); if (c) c.focus(); }
}
$("pomoTrig").addEventListener("click", () => openPomoPanel());
$("pomoPanel").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.rh) pomoSetRhythm(b.dataset.rh);
  else if (b.dataset.cu) pomoSetCustom(b.dataset.cu, pomoCfg.custom[b.dataset.cu] + +b.dataset.d);
  else if (b.dataset.pp === "skip") pomoSkip();
  else if (b.dataset.pp === "reset") pomoReset();
  else if (b.dataset.pp === "close") { openPomoPanel(false); $("pomoTrig").focus(); }
});
$("pomoPanel").addEventListener("keydown", e => { if (e.key === "Escape") { openPomoPanel(false); $("pomoTrig").focus(); } });
document.addEventListener("pointerdown", e => { if (!$("pomoPanel").hidden && !e.target.closest(".pomo-mini")) openPomoPanel(false); });
$("pomoMiniBtn").addEventListener("click", pomoToggle);
setInterval(() => {
  if (!pomo.running) return;
  const prev = pomo.remaining;
  pomo.remaining = Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000));
  if (shouldTick(pomo.running, prev, pomo.remaining)) tickClocks();
  if (pomo.remaining <= 0) {   // hết giờ: chuông, sang giai đoạn kế tiếp của vòng và dừng chờ bấm Bắt đầu (AC-05.3, AC-05.7)
    if (ctx && BUF.bell) { const s = ctx.createBufferSource(); s.buffer = BUF.bell; const g = ctx.createGain(); g.gain.value = 0.8; s.connect(g); g.connect(master); s.start(); }
    tel.pomodoroEnd("completed");   // AC-05.3
    const nx = nextPhase(pomo.mode, pomo.done, rhythmOf(pomoCfg).rounds);
    pomo.done = nx.done; pomoSetPhase(nx.phase);
    return;
  }
  renderPomoTime();
}, 250);

/* Hẹn giờ ngủ (chỉ Phòng ngủ): chọn Tắt/15/30/60 phút ở bảng mở từ header hoặc popover đồng hồ treo tường. Hai phút cuối, toàn bộ âm thanh nhỏ dần đều về 0 rồi dừng hẳn. */
const sleep = { ...SleepTimer.SLEEP_OFF };   // min: mức đã chọn; chọn xong chờ bấm Bắt đầu như Pomodoro (logic: areas/bedroom/engine/sleepTimer.ts)
function sleepRem() { return SleepTimer.sleepRemaining(sleep, Date.now()); }
function renderSleep() {
  const el = $("sleepMini"), rem = sleepRem();
  document.querySelectorAll("[data-sl]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.sl === sleep.min)));
  document.querySelectorAll("[data-sleep-time]").forEach(t => { t.textContent = sleep.min ? fmt(rem) : "--:--"; });
  document.querySelectorAll("[data-sleep-play]").forEach(b => { b.hidden = !sleep.min; b.textContent = sleep.running ? "Tạm dừng" : "Bắt đầu"; });
  el.classList.toggle("fading", sleep.running && rem <= SleepTimer.FADE_SEC);
}
function sleepSet(min) {   // chọn mức: hiện số phút, chờ bấm Bắt đầu
  Object.assign(sleep, SleepTimer.sleepSet(min));
  if (ctx) ramp(fade.gain, 1, 0.2);
  renderSleep(); if (!$("sleepPanel").hidden) renderSleepPanel();
}
function sleepToggle() {   // Bắt đầu / Tạm dừng; tạm dừng trong 2 phút cuối thì âm thanh trở lại mức bình thường
  if (!sleep.min) return;
  const wasRunning = sleep.running;
  Object.assign(sleep, SleepTimer.sleepToggle(sleep, Date.now()));
  if (wasRunning && ctx) ramp(fade.gain, 1, 0.2);
  if (!wasRunning && sleep.running) tel.track("sleep_timer_set");
  renderSleep();
}
/* Bảng Hẹn giờ ngủ: cùng kiểu bảng Nhịp học của Pomodoro, bấm số giờ trên header để mở */
const SLEEP_OPTS = SleepTimer.SLEEP_OPTIONS.map(m => m ? [m, m + " phút", "Nhỏ dần trong 2 phút cuối rồi tắt"] : [0, "Tắt", "Âm thanh phát liên tục"]);
function renderSleepPanel() {
  const panel = $("sleepPanel"), a = document.activeElement, keep = a && panel.contains(a) && a.dataset.slp;
  panel.innerHTML = `<div class="pp-head"><span>Hẹn giờ ngủ</span><button type="button" class="pp-x" data-pp="close" aria-label="Đóng">${CHEV_X}</button></div>
    <div class="pp-list" role="radiogroup" aria-label="Chọn hẹn giờ ngủ">${SLEEP_OPTS.map(([m, l, d]) => `<button type="button" role="radio" aria-checked="${sleep.min === m}" data-slp="${m}"><span class="pp-dot"></span><span><b>${l}</b><small>${d}</small></span></button>`).join("")}</div>`;
  if (keep) { const el = panel.querySelector(`[data-slp="${keep}"]`); if (el) el.focus(); }
}
function openSleepPanel(open) {
  const panel = $("sleepPanel"), trig = $("sleepTrig");
  if (open === undefined) open = panel.hidden;
  panel.hidden = !open; trig.setAttribute("aria-expanded", String(open));
  if (open) { closePop(); closeTray(); renderSleepPanel(); const c = panel.querySelector('[aria-checked="true"]'); if (c) c.focus(); }
}
$("sleepTrig").addEventListener("click", () => openSleepPanel());
$("sleepPlay").addEventListener("click", sleepToggle);
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-sleep-play]"); if (b && b.id !== "sleepPlay") sleepToggle(); });
$("sleepPanel").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.slp !== undefined) { sleepSet(+b.dataset.slp); openSleepPanel(false); $("sleepTrig").focus(); }
  else if (b.dataset.pp === "close") { openSleepPanel(false); $("sleepTrig").focus(); }
});
$("sleepPanel").addEventListener("keydown", e => { if (e.key === "Escape") { openSleepPanel(false); $("sleepTrig").focus(); } });
document.addEventListener("pointerdown", e => { if (!$("sleepPanel").hidden && !e.target.closest(".sleep-mini")) openSleepPanel(false); });
function sleepCancel() { if (sleep.min) sleepSet(0); }
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-sl]"); if (b) sleepSet(+b.dataset.sl);
});
setInterval(() => {
  if (!sleep.running) return;
  const now = Date.now(), rem = (sleep.endAt - now) / 1000;
  if (SleepTimer.sleepFinished(sleep, now)) {
    Object.assign(sleep, SleepTimer.SLEEP_OFF);
    tel.track("sleep_timer_completed");
    if (ctx) {
      ramp(fade.gain, 0, 0.1);
      setTimeout(() => ctx.suspend().then(() => {
        fade.gain.value = 1; audioReady = false;
        $("sleepNote").hidden = false;   // "Hết giờ ngủ · chạm để bật lại âm thanh" (AC-06.1)
      }).catch(() => {}), 150);
    }
    renderSleep(); return;
  }
  if (rem <= SleepTimer.FADE_SEC && ctx) ramp(fade.gain, SleepTimer.sleepGain(rem), 0.25);   // 2 phút cuối âm tổng giảm dần
  renderSleep();
}, 250);
let wallTk = false;
setInterval(() => { if (ctx && audioReady && ROOM.cur === "bed" && state.bed.clock.on) { wallTk = !wallTk; wallClockEm.oneShot(wallTk ? BUF.tick : BUF.tock, 1, true); } }, 1000);

/* ============================================================
   POPOVER (FEAT-04)
   ============================================================ */
let pop = null, popKey = null, popAnchor = null;
function closePop() { if (pop) { pop.remove(); pop = null; popKey = null; popAnchor = null; } }
document.addEventListener("pointerdown", e => { if (pop && !pop.contains(e.target) && !e.target.closest(".obj,.hot")) closePop(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") { closePop(); closeTray(); } });

function sw(id, on, label) { return `<div class="row"><span>${label}</span><button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}" aria-label="${label}"></button></div>`; }
function volRow(id, v) { return `<div class="vol"><div class="row"><label class="lbl" for="${id}">Âm lượng</label><span id="${id}Val">${Math.round(v * 100)}%</span></div><input type="range" id="${id}" min="0" max="100" value="${Math.round(v * 100)}"></div>`; }
function spatialRow(em) {
  const sp = em.sp;
  if (sp.bg) return `<div class="spatial"><span>Âm nền: nghe đều hai tai ở mọi vị trí</span></div>`;
  return `<div class="spatial"><div class="meter-row"><span>Trái</span><span>Phải</span></div><div class="meter"><i style="left:${(sp.pan + 1) / 2 * 100}%"></i></div></div>`;   // v5.17: chỉ giữ thanh Trái/Phải, bỏ chữ "Trái 83%" ở giữa và dòng số suy giảm, khoảng cách
}
function bindSwitch(id, get, set) {
  const el = pop.querySelector("#" + id);
  el.addEventListener("click", () => { set(!get()); el.setAttribute("aria-checked", get()); save(); });
}
function bindVol(id, set) {
  const el = pop.querySelector("#" + id), lab = pop.querySelector("#" + id + "Val");
  el.addEventListener("input", () => { set(el.value / 100); lab.textContent = el.value + "%"; });
  el.addEventListener("change", save);
}
function bindPomo() {
  const pp = pop.querySelector("#pomoPlay"); if (pp) { pp.addEventListener("click", pomoToggle); pop.querySelector("#pomoReset").addEventListener("click", pomoReset); }
}
/* Popover đồ vật Đồng hồ Pomodoro: chỉ điều khiển phiên; đổi nhịp ở bảng Nhịp học trên header */
const pomoBox = () => `<div class="pomo-box"><div class="pp-phase" id="pomoPhase">${pomoPhaseLine()}</div><div class="big" id="pomoBig">${fmt(pomo.remaining)}</div><div class="actions"><button type="button" class="btn primary" id="pomoPlay">${pomo.running ? "Tạm dừng" : "Bắt đầu"}</button><button type="button" class="btn" id="pomoReset">Đặt lại vòng</button></div></div>`;
const CURTAIN_LABELS = { study: [["open", "Mở"], ["half", "Che một phần"], ["closed", "Che kín"]], bed: [["open", "Mở"], ["half", "Che một phần"], ["closed", "Che kín"]] };

function openPop(key, anchor) {
  if (popKey === key) { closePop(); return; }
  closePop(); closeTray();
  let o = null;
  if (!["window", "fireplace", "rug", "bedlamp", "headphone", "wallclock"].includes(key)) { o = itemsById.get(key); if (!o || o.data.type === "cup") return; }
  pop = document.createElement("div"); pop.className = "pop"; pop.setAttribute("role", "dialog"); popKey = key; popAnchor = anchor;
  const head = (t, d) => `<h3>${t}<button type="button" class="x" aria-label="Đóng">×</button></h3>${d ? `<p class="desc">${d}</p>` : ""}`;
  let html = "", bind = () => {};
  if (key === "window") {
    const bed = ROOM.cur === "bed", bs = state.bed;
    const weathers = bed ? BED_WEATHERS : WEATHERS, curW = bed ? bs.weather : state.weather, curC = bed ? bs.curtain : state.curtain;
    html = head(bed ? "Cửa sổ phòng ngủ" : "Cửa sổ lớn", bed ? "Đổi bầu trời đêm và kéo rèm." : "Đổi thời tiết và kéo rèm.") +
      `<div class="seg${bed ? "" : " cols2"}" role="group" aria-label="Thời tiết">${weathers.map(w => `<button type="button" data-w="${w.id}"${w.sub ? ` title="${w.sub}"` : ""} aria-pressed="${curW === w.id}">${w.label}</button>`).join("")}</div>` +
      (bed ? `<p class="desc" id="wSub">${BED_WEATHERS.find(w => w.id === curW).sub}</p>` : "") +
      `<div class="row"><span class="lbl">Rèm cửa</span></div><div class="seg" role="group" aria-label="Rèm cửa">${CURTAIN_LABELS[bed ? "bed" : "study"].map(([v, l]) => `<button type="button" data-c="${v}" aria-pressed="${curC === v}">${l}</button>`).join("")}</div>` +
      sw("wOn", bed ? bs.windowOn : state.windowOn, "Âm thanh ngoài trời") + volRow("wVol", bed ? bs.windowVol : state.windowVol);
    bind = () => {
      pop.querySelectorAll("[data-w]").forEach(b => b.addEventListener("click", () => {
        if (bed) { bs.weather = b.dataset.w; applyBedWindow(); const sub = pop.querySelector("#wSub"); if (sub) sub.textContent = BED_WEATHERS.find(w => w.id === bs.weather).sub; }
        else { state.weather = b.dataset.w; applyWindow(); }
        save();
        pop.querySelectorAll("[data-w]").forEach(x => x.setAttribute("aria-pressed", x === b));
      }));
      pop.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => {
        if (bed) bs.curtain = b.dataset.c; else state.curtain = b.dataset.c;
        save();
        pop.querySelectorAll("[data-c]").forEach(x => x.setAttribute("aria-pressed", x === b));
      }));
      if (bed) {
        bindSwitch("wOn", () => bs.windowOn, v => { bs.windowOn = v; applyBedWindow(); });
        bindVol("wVol", v => { bs.windowVol = v; applyBedWindow(); });
      } else {
        bindSwitch("wOn", () => state.windowOn, v => { state.windowOn = v; applyWindow(); });
        bindVol("wVol", v => { state.windowVol = v; applyWindow(); });
      }
    };
  } else if (key === "bedlamp") {
    html = head("Đèn ngủ", "Tắt đèn thì phòng chỉ còn ánh trăng.") + sw("bOn", state.bed.lampOn, "Bật đèn");
    bind = () => bindSwitch("bOn", () => state.bed.lampOn, v => { state.bed.lampOn = v; playClick(); });
  } else if (key === "headphone") {
    const isH = true, st = state.headphone, em = headEm, apply = applyHeadphone;
    html = head(isH ? "Tai nghe" : "Radio", isH ? "Phát nhạc Lo-fi qua tai nghe." : "Phát nhạc Lo-fi.") +
      sw("rOn", st.on, isH ? "Phát nhạc" : "Bật radio") + volRow("rVol", st.vol) +
      `<div class="row"><span class="lbl">Bài Lo-fi</span></div><div class="seg list" role="group" aria-label="Chọn bài">${LOFI.map((l, i) => `<button type="button" data-t="${i}" data-kind="lofi" aria-pressed="${(st.track | 0) === i}">${l.name}</button>`).join("")}</div>` +
      (isH ? "" : spatialRow(em));
    bind = () => {
      bindSwitch("rOn", () => st.on, v => { st.on = v; apply(); });
      bindVol("rVol", v => { st.vol = v; em.setLevel(st.on, v); });
      pop.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => {
        st.track = +b.dataset.t; apply(); save();
        pop.querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", x === b));
        renderTrackBusy();
      }));
    };
  } else if (key === "wallclock") {
    const wc = state.bed.clock;
    html = head("Đồng hồ treo tường", "Có tiếng tích tắc. Đặt hẹn giờ ngủ tại đây.") + sw("wcOn", wc.on, "Tiếng tích tắc") + volRow("wcVol", wc.vol) +
      `<div class="section"><h4>Hẹn giờ ngủ</h4><div class="pomo-box"><div class="seg" role="group" aria-label="Hẹn giờ ngủ">${[0, 15, 30, 60].map(m => `<button type="button" data-sl="${m}" aria-pressed="${sleep.min === m}">${m ? m + "p" : "Tắt"}</button>`).join("")}</div><div class="big" data-sleep-time>${sleep.min ? fmt(sleepRem()) : "--:--"}</div><button type="button" class="btn primary" data-sleep-play${sleep.min ? "" : " hidden"}>${sleep.running ? "Tạm dừng" : "Bắt đầu"}</button></div></div>`;
    bind = () => {
      bindSwitch("wcOn", () => wc.on, v => { wc.on = v; applyWallClock(); });
      bindVol("wcVol", v => { wc.vol = v; applyWallClock(); });
    };
  } else if (key === "fireplace") {
    html = head("Lò sưởi", "Tiếng củi cháy.") + sw("fOn", state.fireOn, "Đốt lửa") + volRow("fVol", state.fireVol)  + `<div class="section"><h4>Vị trí lò sưởi</h4><div class="seg cols2"><button id="fSideL" aria-pressed="${state.fireSide === "left"}">Bên trái</button><button id="fSideR" aria-pressed="${state.fireSide !== "left"}">Bên phải</button></div></div>`;
    bind = () => {
      [["fSideL", "left"], ["fSideR", "right"]].forEach(([id, v]) => pop.querySelector("#" + id).addEventListener("click", () => { state.fireSide = v; applyFire(); redrawBg(); buildHotspots(); layout(); save(); closePop(); }));
      bindSwitch("fOn", () => state.fireOn, v => { state.fireOn = v; applyFire(); });
      bindVol("fVol", v => { state.fireVol = v; applyFire(); });
    };
  } else if (key === "rug") {
    const bed = ROOM.cur === "bed", list = bed ? RUGS : STUDY_RUGS, cur = bed ? state.rug : state.studyRug;
    html = head("Thảm", bed ? "Chọn họa tiết thảm dưới giường." : "Chọn họa tiết thảm dưới bàn.") + `<div class="seg cols2">${list.map((r, i) => `<button id="rug${i}" aria-pressed="${cur === i}">${r.n}</button>`).join("")}</div>`;
    bind = () => list.forEach((r, i) => pop.querySelector("#rug" + i).addEventListener("click", () => { if (bed) state.rug = i; else state.studyRug = i; redrawBg(); save(); const a = popAnchor; closePop(); openPop("rug", a); }));
  } else if (o.data.type === "lamp") {
    html = head("Đèn bàn", "Chiếu sáng bàn học. Kéo để dời dọc mặt bàn.") + sw("lOn", state.lampOn, "Bật đèn");
    bind = () => bindSwitch("lOn", () => state.lampOn, v => { state.lampOn = v; playClick(); });
  } else if (o.data.type === "clock") {
    const d = o.data;
    html = head("Đồng hồ Pomodoro", "Dùng chung thời gian với Pomodoro góc trên phải.") + sw("iOn", d.on, "Tiếng tích tắc khi đếm") + volRow("iVol", d.vol) + `<div class="section"><h4>Pomodoro</h4>${pomoBox()}</div><button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;
    bind = () => {
      bindSwitch("iOn", () => d.on, v => { d.on = v; applyItemAudio(o); });
      bindVol("iVol", v => { d.vol = v; o.em.setLevel(d.on, v); });
      bindPomo();
      pop.querySelector("#iDel").addEventListener("click", () => removeItem(d.id));
    };
  } else if (!TYPES[o.data.type].sound) {
    const d = o.data, t = TYPES[d.type];
    html = head(t.name, d.type === "frame" ? "Mỗi khung ảnh có một bức tranh ngẫu nhiên." : "Không phát âm thanh.") + (d.type === "frame" ? `<button type="button" class="btn" id="iArt">Đổi bức tranh khác</button> ` : "") + `<button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;
    bind = () => {
      pop.querySelector("#iDel").addEventListener("click", () => removeItem(d.id));
      const ba = pop.querySelector("#iArt"); if (ba) ba.addEventListener("click", () => { d.art = (d.art + 1 + (Math.random() * (ART_N - 1) | 0)) % ART_N; drawItemSprite(o); save(); });
    };
  } else {
    const d = o.data, t = TYPES[d.type];
    const onLabel = { tv: "Bật tivi", headphone: "Phát nhạc", cat: "Tiếng rù rù", diffuser: "Bật máy xông", vinyl: "Phát đĩa than", musicbox: "Bật hộp nhạc", fan: "Bật quạt", radio: "Bật radio" }[d.type];
    const tracks = d.type === "headphone" || d.type === "radio" ? LOFI : d.type === "vinyl" ? SLEEP_LOFI : null;
    html = head(t.name, t.sub + ".") + sw("iOn", d.on, onLabel) + volRow("iVol", d.vol);
    if (d.type === "cat") html += `<div class="row"><span class="lbl">Màu lông</span></div><div class="seg" role="group" aria-label="Chọn màu lông">${CAT_COATS.map((k, i) => `<button type="button" data-coat="${i}" aria-pressed="${(d.coat | 0) === i}">${k.n}</button>`).join("")}</div>`;
    if (tracks) html += `<div class="row"><span class="lbl">${d.type === "vinyl" ? "Bài nhạc" : "Bài Lo-fi"}</span></div><div class="seg list" role="group" aria-label="Chọn bài">${tracks.map((l, i) => `<button type="button" data-t="${i}" data-kind="${d.type === "vinyl" ? "sleep" : "lofi"}" aria-pressed="${(d.track | 0) === i}">${l.name}</button>`).join("")}</div>`;
    html += spatialRow(o.em) + `<button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;
    bind = () => {
      bindSwitch("iOn", () => d.on, v => { d.on = v; applyItemAudio(o); });
      bindVol("iVol", v => { d.vol = v; o.em.setLevel(d.on, v); });
      pop.querySelector("#iDel").addEventListener("click", () => removeItem(d.id));
      pop.querySelectorAll("[data-coat]").forEach(b => b.addEventListener("click", () => {   // đổi màu lông như đổi họa tiết thảm
        d.coat = +b.dataset.coat; drawItemSprite(o); save();
        pop.querySelectorAll("[data-coat]").forEach(x => x.setAttribute("aria-pressed", x === b));
      }));
      pop.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => {
        d.track = +b.dataset.t; applyItemAudio(o); save();
        pop.querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", x === b));
        renderTrackBusy();
      }));
    };
  }
  pop.innerHTML = html;
  document.body.appendChild(pop);
  renderTrackBusy();
  pop.querySelector(".x").addEventListener("click", closePop);
  bind();
  const a = box(anchor), p = box(pop), { w: vw, h: vh } = vp();
  let x = a.right + 12; if (x + p.width > vw - 8) x = a.left - p.width - 12; if (x < 8) x = clamp(a.left + a.width / 2 - p.width / 2, 8, vw - p.width - 8);
  let y = clamp(a.top + a.height / 2 - p.height / 2, 8, Math.max(8, vh - p.height - 8));
  pop.style.left = x + "px"; pop.style.top = y + "px";
}

/* ============================================================
   CHUYỂN PHÒNG (Room Switcher)
   ============================================================ */
const roomNav = $("roomNav"), fadeEl = $("fade");
const ICON_MOON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/><rect x="16" y="3" width="2" height="2"/><rect x="19" y="7" width="1" height="1"/></svg>`;
const ICON_BOOK = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H3z"/><path d="M21 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/></svg>`;
const ICON_TREE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a6 6 0 0 0-5.6 8.1A4.5 4.5 0 0 0 7.5 19H11v3h2v-3h3.5a4.5 4.5 0 0 0 1.1-8.9A6 6 0 0 0 12 2z"/></svg>`;
const ICON_HOME = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/><rect x="16" y="4" width="2" height="4"/></svg>`;
const NAV = [["bed", "Phòng ngủ", ICON_MOON], ["study", "Phòng học", ICON_BOOK], ["out", "Sân vườn", ICON_TREE]];
roomNav.innerHTML = NAV.map(([k, l, ic]) => `<button type="button" class="tb-btn" data-go="${k}" aria-label="${l}" aria-pressed="false">${ic}<span class="tb-tip">${l}</span></button>`).join("");
roomNav.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => switchRoom(b.dataset.go)));
function renderRoomUI() {
  const cur = ROOM.cur, out = cur === "out";
  document.body.dataset.room = cur;
  $("roomName").textContent = ROOMCFG[cur].name;
  document.querySelector(".pomo-mini").hidden = cur === "bed";   // Phòng học + Sân vườn dùng chung Pomodoro; Phòng ngủ chỉ có Hẹn giờ ngủ
  $("sleepMini").hidden = cur !== "bed";
  toolbar.querySelectorAll("[data-tray]").forEach(b => { const k = b.dataset.tray; b.hidden = out ? (k === "sound" || k === "decor") : k === "scene"; });
  roomNav.querySelectorAll("[data-go]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.go === cur)));
  closeTray(); updateMix();
}
function renderSceneMini() { document.querySelectorAll("[data-sc]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.sc === state.out.scene))); }
function setScene(id) {
  if (!SCENE_IDS.includes(id) || id === state.out.scene) return;
  state.out.scene = id;
  drawOutBackdrop(); applyScene(); renderSceneMini();
  const sub = document.getElementById("scSub"); if (sub) sub.textContent = SCENES.find(s => s.id === id).sub;
  save();
}
function setupRoom() {
  tel.track("room_visit", ROOM.cur);
  renderRoomUI();
  applyFire(); redrawBg();
  buildHotspots();
  ROOMCFG[ROOM.cur].list().forEach(spawn);
  layout();
  an.clearRect(0, 0, W, H); li.clearRect(0, 0, 160, 90); tick();   // xóa khung hình/ánh sáng của phòng trước, vẽ ngay phòng mới (hết dư ảnh)
}
function teardownRoom() {
  itemsById.forEach(o => { o.el.remove(); if (o.em) o.em.destroy(); });
  itemsById.clear(); lampObj = null;
}

/* ---------- Mũi tên đi giữa các phòng (Phòng ngủ ← Phòng học → Sân vườn; bấm cửa nhà để vào) — bảng NAVS ở areas/study/engine/rooms.ts ---------- */
function buildNav() {
  document.querySelectorAll(".nav-arrow,.nav-door").forEach(n => n.remove());
  (NAVS[ROOM.cur] || []).forEach(n => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", n.label);
    if (n.door) { b.className = "nav-door"; b.innerHTML = `<span class="tag">${n.label}</span>`; }
    else { b.className = "nav-arrow " + n.d; b.innerHTML = `<svg viewBox="0 0 6 10" fill="currentColor" shape-rendering="crispEdges">${n.d === "l" ? '<path d="M4 0h2v2H4zM2 2h2v2H2zM0 4h2v2H0zM2 6h2v2H2zM4 8h2v2H4z"/>' : '<path d="M0 0h2v2H0zM2 2h2v2H2zM4 4h2v2H4zM2 6h2v2H2zM0 8h2v2H0z"/>'}</svg><span class="tag">${n.label}</span>`; }
    b.addEventListener("click", e => { e.stopPropagation(); switchRoom(n.to); });
    (n.door ? roomEl : document.querySelector(".main")).appendChild(b);
  });
}
const roomEl = document.getElementById("room");
function switchRoom(to) {
  if (!canSwitch(ROOM.cur, to, ROOM.busy)) return;   // đang chuyển thì bỏ qua lệnh mới (AC-01.2)
  ROOM.busy = true; closePop(); closeTray(); sleepCancel(); openPomoPanel(false); openSleepPanel(false);
  if (pausesPomodoro(to)) pomoPause();   // vào Phòng ngủ: Pomodoro tự tạm dừng, giữ số giờ còn lại (AC-05.8)
  state.lastIndoor = lastIndoorAfter(ROOM.cur, to, state.lastIndoor);   // nhớ phòng trong nhà gần nhất để vào lại
  if (ctx) { ramp(roomOut[ROOM.cur].gain, 0, 0.3); ramp(roomOut[to].gain, 1, 0.3); }   // cross-fade âm thanh nền
  fadeEl.classList.add("on");                                                          // mờ tối 0.3s
  setTimeout(() => {
    teardownRoom(); ROOM.cur = to; state.room = to; setupRoom(); buildNav(); save(false);   // chuyển phòng không tính là tương tác đồ vật
    fadeEl.classList.remove("on");
    setTimeout(() => { ROOM.busy = false; }, 320);
  }, 320);
}

/* ============================================================
   KHỞI ĐỘNG
   ============================================================ */
renderPomo(); renderSleep();
setupRoom(); buildNav();
requestAnimationFrame(loop);
// Nhạc Lo-fi: bài đang chọn của tai nghe, radio, đĩa than đã được dựng nền qua lofiBuf() khi gắn âm thanh lúc khởi động
// Hook kiểm thử
window.__focuspace = { tel, spatial, state, D_MAX, W_HALF, LISTENERS, itemsById, windowEm, bedWindowEm, sceneEm, outHeadEm, setScene, sceneBuf, roomOut, fade, sleep, ROOM, switchRoom,
  sleepRemaining: s => { sleep.running = true; sleep.endAt = Date.now() + s * 1000; }, pomo, get pomoCfg() { return pomoCfg; }, pomoSetRhythm, pomoSetCustom, pomoSkip, pomoReset, fireEm, lofiCache,
  setCatPurrSpeed: (on, off = on) => { catPurrSpeed.on = on; catPurrSpeed.off = off; },
  // Vẽ tất định cho ảnh mẫu, đo hiệu năng: dừng vòng lặp rồi gọi tick() n lần (docs/ENGINE-REFACTOR.md, Bước 0)
  renderFrames: (n = 1, fromStart = true) => { loopPaused = true; if (fromStart) frame = 0; for (let i = 0; i < n; i++) tick(); return frame; },
  resumeLoop: () => { loopPaused = false; },
  // Trang /dev/sprites (chỉ bản dev) vẽ từng đồ vật bằng đúng hàm vẽ của engine (docs/ENGINE-REFACTOR.md, Bước 1)
  itemTypes: () => Object.keys(TYPES).map(k => ({ type: k, name: TYPES[k].name, group: TYPES[k].group, w: TYPES[k].w, h: TYPES[k].h, sound: !!TYPES[k].sound, animated: !!SPRITES[k] || k === "candle" })),
  paintItem: (cv, type, data = {}, f = 0) => {
    const t = TYPES[type]; if (!t) return;
    if (cv.width !== t.w) cv.width = t.w;
    if (cv.height !== t.h) cv.height = t.h;
    const c = cv.getContext("2d"), lamp0 = state.lampOn;
    if (type === "lamp") state.lampOn = data.on !== false;   // đèn bàn đọc trạng thái phòng, trả lại ngay sau khi vẽ
    if (data.wake != null) catWake.set("dev", f - data.wake);   // mèo: số nhịp kể từ lúc được bấm
    try {
      if (SPRITES[type]) SPRITES[type](c, { id: "dev", on: true, ...data }, f);
      else { c.clearRect(0, 0, t.w, t.h); DECOR_DRAW[type](c, f, data); }
    } finally { state.lampOn = lamp0; catWake.delete("dev"); }
  },
  catPurrState: () => [...itemsById.values()].filter(o => o.data.type === "cat" && o.em)
    .map(o => ({ purring: !!o.em.purring, gain: o.em.input ? o.em.input.gain.value : 0, bursts: o.em.bursts || 0 })) };
}
