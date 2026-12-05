/**
 * Nhân vật đọc sách đeo tai nghe (dùng chung Phòng học và Sân vườn — Bước 5.6):
 * đầu (pixel data), tai nghe, nốt nhạc, áo len, sách mở lật trang.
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
  // Quai tai nghe (khung tím than + viền vàng đồng bắt sáng trên-trái)
  R(c, 151, hy - 5, 18, 2, "#272442");
  R(c, 151, hy - 5, 18, 1, "#d9a452");
  R(c, 152, hy - 5, 8, 1, "#f2d58a");
  R(c, 149, hy - 3, 3, 6, "#272442");
  R(c, 149, hy - 3, 1, 6, "#48446b");
  R(c, 168, hy - 3, 3, 6, "#272442");
  R(c, 170, hy - 3, 1, 6, "#141224");
  // Chụp tai trái & phải
  R(c, 146, hy + 3, 5, 10, "#272442");
  R(c, 169, hy + 3, 5, 10, "#272442");
  R(c, 147, hy + 3, 3, 1, "#7c7a9e");
  R(c, 170, hy + 3, 3, 1, "#48446b");
  R(c, 146, hy + 5, 2, 6, "#d9a452");
  R(c, 146, hy + 5, 1, 4, "#f2d58a");
  R(c, 172, hy + 5, 2, 6, "#d9a452");
  R(c, 173, hy + 8, 1, 3, "#966144");
  // Đệm tai áp má
  R(c, 151, hy + 5, 1, 6, "#6b4031");
  R(c, 168, hy + 5, 1, 6, "#422823");
}

/** Đầu ngủ (không tai nghe, mắt nhắm) cho Phòng ngủ; góc trên trái tại (x, y). */
export function drawSleepHead(c: Ctx, x: number, y: number, tick = 0): void {
  drawArt(c, head, "sleep", tick, "", x, y);
}

/** Nốt nhạc bay lên khi tai nghe đang phát (ox, oy: dịch vị trí đầu nhân vật) */
export function drawHeadNotes(c: Ctx, f: number, ox = 0, oy = 0): void {
  for (let i = 0; i < 3; i++) {
    const k = (f + i * 4) % 12;
    const x = ox + 174 + i * 4 + Math.round(Math.sin((f + i) * 0.6) * 1.5);
    const y = oy + 76 - k;
    const col = `rgba(242,213,138,${1 - k / 13})`;
    R(c, x, y, 1, 3, col);
    R(c, x - 1, y + 3, 2, 1, col);
  }
}

/** Trang sách đang lật (flipFrame 0–4; -1 = không lật): x, chiều cao trang */
const FLIP = [[166, 6], [163, 7], [160, 8], [156, 7], [152, 6]];

/** Sách mở trên tay người ngồi xích đu (Sân vườn) */
export function drawBookOpen(c: Ctx, x: number, y: number, flipFrame: number): void {
  R(c, x, y + 2, 24, 5, "#6e3136");
  R(c, x, y + 2, 24, 1, "#8a3e40");
  R(c, x + 1, y, 11, 5, "#fff4d6");
  R(c, x + 12, y, 11, 5, "#e8d8be");
  R(c, x + 12, y, 1, 5, "#b8a48c");
  for (let k = 0; k < 3; k++) {
    R(c, x + 3, y + 1 + k, 7, 1, "rgba(66,40,35,.28)");
    R(c, x + 14, y + 1 + k, 7, 1, "rgba(66,40,35,.32)");
  }
  if (flipFrame >= 0) {
    const p = FLIP[flipFrame] || [160, 8];
    R(c, Math.min(p[0], 160), y - p[1] + 4, Math.abs(p[0] - 160) + 1, p[1] - 2, "#fff4d6");
  }
}

/** Sách mở + lật trang + bàn tay trên bàn học */
export function drawDeskTop(c: Ctx, flipFrame: number): void {
  // Bóng sách tiếp xúc mặt bàn
  R(c, 148, 114, 24, 2, "rgba(20,18,36,.24)");
  // Bìa sách đỏ rượu
  R(c, 148, 110, 24, 5, "#6e3136");
  R(c, 148, 110, 24, 1, "#8a3e40");
  // Trang giấy (trái sáng hơn phải theo hướng sáng trên-trái)
  R(c, 149, 109, 11, 5, "#fff4d6");
  R(c, 160, 109, 11, 5, "#e8d8be");
  R(c, 160, 109, 1, 5, "#b8a48c");
  for (let y = 110; y < 113; y++) {
    R(c, 151, y, 7, 1, "rgba(66,40,35,.26)");
    R(c, 162, y, 7, 1, "rgba(66,40,35,.32)");
  }
  if (flipFrame >= 0) {
    const pts = FLIP[flipFrame] || [160, 8];
    const fx = Math.min(pts[0], 160);
    const fw = Math.abs(pts[0] - 160) + 1;
    R(c, fx, 109 - pts[1] + 4, fw, pts[1] - 2, "#fff4d6");
    R(c, fx + fw - 1, 109 - pts[1] + 4, 1, pts[1] - 2, "#e8d8be");
  }
  // Hai bàn tay giữ mép sách (có bắt sáng trên & bóng tiếp bàn)
  R(c, 146, 111, 5, 3, "#e8b892");
  R(c, 146, 111, 4, 1, "#f7d6b5");
  R(c, 146, 113, 5, 1, "#c48864");
  R(c, 169, 111, 5, 3, "#e8b892");
  R(c, 169, 111, 4, 1, "#f7d6b5");
  R(c, 169, 113, 5, 1, "#c48864");
}

/** Nhân vật ngồi bàn học: áo len, tay, cổ, đầu (thở theo nhịp) */
export function drawCharacter(c: Ctx, f: number, blink: boolean): void {
  const b = (f % 30) < 15 ? 0 : 1; // nhịp thở
  // Thân áo len xanh cổ vịt (bắt sáng vai trái, bóng bên phải)
  R(c, 149, 96 + b, 22, 20, "#356b60");
  R(c, 147, 98 + b, 26, 18, "#356b60");
  R(c, 149, 96 + b, 10, 2, "#4c8a7a");
  R(c, 147, 98 + b, 2, 18, "#4c8a7a");
  R(c, 171, 98 + b, 2, 18, "#1e3b38");
  // Đường gân áo len nhẹ ở thân
  R(c, 152, 102 + b, 1, 12, "#2f5f55");
  R(c, 167, 102 + b, 1, 12, "#1e3b38");
  // Cổ áo kem có gờ sáng
  R(c, 156, 96 + b, 8, 2, "#e8d8be");
  R(c, 156, 96 + b, 8, 1, "#fff4d6");
  // Tay áo xuôi xuống bàn
  R(c, 145, 101 + b, 4, 13 - b, "#356b60");
  R(c, 145, 101 + b, 1, 13 - b, "#4c8a7a");
  R(c, 148, 102 + b, 1, 12 - b, "#1e3b38");
  R(c, 171, 101 + b, 4, 13 - b, "#2a564d");
  R(c, 174, 101 + b, 1, 13 - b, "#1e3b38");
  // Cổ (có bóng cằm hắt xuống) + đầu
  R(c, 157, 94 + b, 6, 3, "#e8b892");
  R(c, 157, 94 + b, 6, 1, "#c48864");
  drawHead(c, 80 + b, blink, f);
}