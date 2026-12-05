/**
 * Nhân vật đọc sách đeo tai nghe (dùng chung Phòng học và Sân vườn): đầu, nốt nhạc, sách mở lật trang.
 * Chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e) (Bước 4e). Đầu vẽ từ dữ liệu pixel (data/characters/head.ts hoặc đầu người dùng tự vẽ, FR-PAGE-09); thân, tay, tai nghe, sách vẫn vẽ bằng code.
 */
import { R, type Ctx } from "../../core/pixel";
import { drawArt } from "../../core/pixelRenderer";
import { DEFAULT_HEAD } from "../characters/head";
import type { ItemArt } from "../types";

/** Đầu nhân vật đang dùng: đầu mặc định hoặc đầu người dùng tự vẽ ở Xưởng vẽ (FR-PAGE-09), engine đặt lúc khởi động. */
let head: ItemArt = DEFAULT_HEAD;
export function setHeadArt(art: ItemArt): void { head = art; }

/** Đầu (hình pixel 22×20 đặt ở x 149, y hy − 3) + tai nghe vẽ bằng code đè lên; hy = y đỉnh khuôn mặt, blink = nhịp chớp mắt */
export function drawHead(c: Ctx, hy: number, blink: boolean, tick = 0): void {
  drawArt(c, head, blink ? "blink" : "open", tick, "", 149, hy - 3);
  // tai nghe
  R(c, 151, hy - 5, 18, 2, "#2b2b33"); R(c, 151, hy - 5, 18, 1, "#f3a84b"); R(c, 149, hy - 3, 3, 6, "#2b2b33"); R(c, 168, hy - 3, 3, 6, "#2b2b33");
  R(c, 146, hy + 3, 5, 10, "#2b2b33"); R(c, 169, hy + 3, 5, 10, "#2b2b33"); R(c, 146, hy + 5, 2, 6, "#f3a84b"); R(c, 172, hy + 5, 2, 6, "#f3a84b"); R(c, 151, hy + 5, 1, 6, "#8a5a3a"); R(c, 168, hy + 5, 1, 6, "#8a5a3a"); R(c, 147, hy + 3, 3, 1, "#5a5a66"); R(c, 170, hy + 3, 3, 1, "#5a5a66");
}

/** Đầu ngủ (không tai nghe, mắt nhắm) cho Phòng ngủ; góc trên trái tại (x, y). */
export function drawSleepHead(c: Ctx, x: number, y: number, tick = 0): void {
  drawArt(c, head, "sleep", tick, "", x, y);
}

/** Nốt nhạc bay lên khi tai nghe đang phát (ox, oy: dịch vị trí đầu nhân vật) */
export function drawHeadNotes(c: Ctx, f: number, ox = 0, oy = 0): void {
  for (let i = 0; i < 3; i++) {
    const k = (f + i * 4) % 12, x = ox + 174 + i * 4 + Math.round(Math.sin((f + i) * 0.6) * 1.5), y = oy + 76 - k, col = `rgba(247,208,112,${1 - k / 13})`;
    R(c, x, y, 1, 3, col); R(c, x - 1, y + 3, 2, 1, col);
  }
}

/** Trang sách đang lật (flipFrame 0–4; -1 = không lật): x, chiều cao trang */
const FLIP = [[166, 6], [163, 7], [160, 8], [156, 7], [152, 6]];

/** Sách mở trên tay người ngồi xích đu (Sân vườn) */
export function drawBookOpen(c: Ctx, x: number, y: number, flipFrame: number): void {
  R(c, x, y + 2, 24, 5, "#8c3b3b");
  R(c, x + 1, y, 11, 5, "#efe3c8"); R(c, x + 12, y, 11, 5, "#e6d8ba"); R(c, x + 12, y, 1, 5, "#b9a988");
  for (let k = 0; k < 3; k++) { R(c, x + 3, y + 1 + k, 7, 1, "rgba(120,100,80,.35)"); R(c, x + 14, y + 1 + k, 7, 1, "rgba(120,100,80,.35)"); }
  if (flipFrame >= 0) {   // lật trang giống phòng học
    const p = FLIP[flipFrame] || [160, 8];
    R(c, Math.min(p[0], 160), y - p[1] + 4, Math.abs(p[0] - 160) + 1, p[1] - 2, "#fff6e0");
  }
}

/** Sách mở + lật trang + bàn tay trên bàn học (đèn và ly cà phê là đồ vật kéo được, vẽ ở lớp DOM) */
export function drawDeskTop(c: Ctx, flipFrame: number): void {
  R(c, 148, 110, 24, 5, "#8c3b3b");
  R(c, 149, 109, 11, 5, "#efe3c8"); R(c, 160, 109, 11, 5, "#e6d8ba"); R(c, 160, 109, 1, 5, "#b9a988");
  for (let y = 110; y < 113; y++) { R(c, 151, y, 7, 1, "rgba(120,100,80,.35)"); R(c, 162, y, 7, 1, "rgba(120,100,80,.35)"); }
  if (flipFrame >= 0) {
    const pts = FLIP[flipFrame] || [160, 8];
    R(c, Math.min(pts[0], 160), 109 - pts[1] + 4, Math.abs(pts[0] - 160) + 1, pts[1] - 2, "#fff6e0");
  }
  R(c, 146, 111, 5, 3, "#f0c39b"); R(c, 169, 111, 5, 3, "#f0c39b");
}

/** Nhân vật ngồi bàn học: áo len, tay, cổ, đầu (thở theo nhịp) */
export function drawCharacter(c: Ctx, f: number, blink: boolean): void {
  const b = (f % 30) < 15 ? 0 : 1; // nhịp thở
  // thân áo len
  R(c, 149, 96 + b, 22, 20, "#4f7a74"); R(c, 147, 98 + b, 26, 18, "#4f7a74"); R(c, 147, 98 + b, 2, 18, "#40655f"); R(c, 171, 98 + b, 2, 18, "#40655f");
  R(c, 156, 96 + b, 8, 2, "#e8dcc4");
  // tay áo xuôi xuống bàn
  R(c, 145, 101 + b, 4, 13 - b, "#47706a"); R(c, 171, 101 + b, 4, 13 - b, "#47706a");
  // cổ + đầu
  R(c, 157, 94 + b, 6, 3, "#e3b48a");
  drawHead(c, 80 + b, blink, f);
}
