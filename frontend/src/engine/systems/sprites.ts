/**
 * Vẽ đồ vật lên canvas riêng w×h của nó: khung hình từ dữ liệu (engine/data/items, core/pixelRenderer.ts)
 * + phần đổi theo giờ / ngẫu nhiên / góc quay liên tục (ITEM_FX) vẽ đè mỗi nhịp. Chép nguyên từ engine cũ (Bước 4e).
 */
import { R, disc, pline, type Ctx } from "../core/pixel";
import { drawArt } from "../core/pixelRenderer";
import { ART_N, TYPES } from "../core/config";
import { fmt } from "../core/viewport";
import { ITEM_ART } from "../data/items";
import { CAT_WAKE_END, catPose } from "../../areas/items-audio/engine/catPose";
import type { Phase } from "../../areas/study/engine/pomodoro";

/** Phần dữ liệu đồ vật mà hình cần (ItemData hoặc dữ liệu thử của /dev/sprites) */
export interface SpriteData { id?: string; on?: boolean; art?: number; coat?: number; fx?: boolean }
export interface SpriteEnv {
  lampOn: boolean;                     // đèn bàn theo đèn của phòng
  catWake: Map<string, number>;        // mèo đang thức: id → nhịp bắt đầu (không lưu vào localStorage)
  pomo: { remaining: number; running: boolean; mode: Phase };   // mặt đồng hồ Pomodoro
}
type Fx = (c: Ctx, it: SpriteData, f: number, env: SpriteEnv) => void;

const DIGITS: Record<string, string> = { "0":"111101101101111","1":"010110010010111","2":"111001111100111","3":"111001111001111","4":"101101111001001","5":"111100111001111","6":"111100111101111","7":"111001010010010","8":"111101111101111","9":"111101111001111" };
function drawText(c: Ctx, str: string, x: number, y: number, col: string): void {
  for (const ch of str) {
    if (ch === ":") { R(c, x, y + 1, 1, 1, col); R(c, x, y + 3, 1, 1, col); x += 2; continue; }
    if (ch === " ") { x += 2; continue; }
    const g = DIGITS[ch]; if (!g) continue;
    for (let i = 0; i < 15; i++) if (g[i] === "1") R(c, x + (i % 3), y + ((i / 3) | 0), 1, 1, col);
    x += 4;
  }
}

/* Phần hình của đồ vật đổi theo giờ / ngẫu nhiên / góc quay liên tục — không ghi được thành khung hình cố định,
   vẽ đè lên khung hình (dữ liệu ở engine/data/items) mỗi nhịp. Hook paintItem({ fx: false }) bỏ qua để chụp phần tĩnh. */
export const ITEM_FX: Record<string, Fx> = {
  tv(c, it, f) {   // nhiễu sóng + vạch quét
    if (!it.on) return;
    for (let y = 9; y < 21; y++) for (let x = 3; x < 18; x++) {
      const v = Math.random(); R(c, x, y, 1, 1, v < 0.33 ? "#c2c6de" : v < 0.66 ? "#7c7a9e" : "#48446b");
    }
    R(c, 3, 9 + (f % 12), 15, 1, "rgba(255,244,214,.30)");
  },
  clock(c, _it, f, env) {   // thời gian còn lại của Pomodoro, dấu ":" nhấp nháy khi đang chạy
    const p = env.pomo, txt = fmt(p.remaining).replace(":", (p.running && f % 10 >= 5) ? " " : ":");
    drawText(c, txt, 4, 3, p.mode === "focus" ? "#8cc26e" : "#66d9e8");
  },
  fan(c, it, f) {   // cánh quạt quay (tắt: cánh đứng yên nằm trong khung hình)
    if (!it.on) return;
    const ang = f * 0.45;
    for (let k = 0; k < 3; k++) { const t = ang + k * 2.094; pline(c, 9, 9, 9 + Math.cos(t) * 6.5, 9 + Math.sin(t) * 6.5, "#c2c6de"); }
    disc(c, 9, 9, 1.6, 1.6, "#48446b");
  },
  vinyl(c, it, f) {   // chấm sáng chạy vòng trên đĩa, rồi vẽ lại cần đĩa đè lên
    if (!it.on) return;
    const a = f * 0.35; R(c, Math.round(11 + Math.cos(a) * 7), Math.round(5 + Math.sin(a) * 2.5), 1, 1, "#f2d58a");
    pline(c, 23, 1, 16, 4, "#c2c6de"); R(c, 22, 0, 3, 2, "#7c7a9e");
  },
};

/** Trạng thái + biến thể hình của đồ vật ở nhịp f */
function artPose(type: string, it: SpriteData, f: number, env: SpriteEnv): { state: string; variant: string } {
  const st = ITEM_ART[type].states;
  if (type === "lamp") return { state: env.lampOn ? "on" : "off", variant: "" };   // đèn bàn theo đèn của phòng
  if (type === "frame") return { state: "art" + (((it.art ?? 0) | 0) % ART_N), variant: "" };   // mỗi khung giữ tranh của nó
  if (st.on && st.off) return { state: it.on ? "on" : "off", variant: "" };
  if (type !== "cat") return { state: "", variant: "" };   // trạng thái mặc định
  const id = it.id ?? "";
  let w = env.catWake.has(id) ? f - env.catWake.get(id)! : -1;   // số nhịp (10 FPS) kể từ lúc được bấm
  if (w > CAT_WAKE_END) { env.catWake.delete(id); w = -1; }
  return { state: catPose(f, w, !!it.on), variant: String((it.coat ?? 0) | 0) };
}

/** Vẽ một đồ vật lên canvas riêng w×h của nó (xoá nền trước) */
export function paintSprite(c: CanvasRenderingContext2D, type: string, it: SpriteData, f: number, env: SpriteEnv): void {
  const p = artPose(type, it, f, env);
  c.clearRect(0, 0, TYPES[type].w, TYPES[type].h); drawArt(c, ITEM_ART[type], p.state, f, p.variant);
  if (ITEM_FX[type] && it.fx !== false) ITEM_FX[type](c, it, f, env);
}

/** Hình đồ vật trong khay (thẻ kéo thả, bóng ma khi kéo); đồ trang trí: tranh ngẫu nhiên cho khung ảnh */
export function paintType(cv: HTMLCanvasElement, type: string, on: boolean, env: SpriteEnv): void {
  const t = TYPES[type]; cv.width = t.w; cv.height = t.h;
  const c = cv.getContext("2d")!;
  paintSprite(c, type, t.group === "decor" ? { on, art: Math.random() * ART_N | 0 } : { on }, 0, env);
}
