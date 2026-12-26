/**
 * Bóng cây lớn ở Sân vườn (PRD v6.17): chiếu đúng hình tán xuống mặt đất theo phối cảnh, mép làm mượt,
 * màu bóng theo nền từng cảnh (ngả lam / lục, không xám — docs/ART-STYLE.md §3), có đốm nắng lọt qua khe lá.
 * Vẽ một lần vào tiền cảnh (fgCache), trước nhà gỗ để nhà che phần bóng phía sau.
 * Phần tính mặt nạ là hàm thuần (projectCanopy, smoothMask, sunSpots) để test được không cần canvas.
 */
import { H, W } from "../../core/config";
import { rng, type Ctx } from "../../core/pixel";
import type { OutScene } from "./out";

export type TreeScene = Exclude<OutScene, "beach">;

/** Màu bóng (rgb), độ đậm, hệ số ép dọc theo phối cảnh mặt đất, độ lệch ngang theo độ cao, tâm bóng trên đất. */
interface ShadowLook { rgb: string; a: number; k: number; kx: number; gy: number }
export const SHADOW_LOOK: Record<TreeScene, ShadowLook> = {
  city:    { rgb: "12,16,44",  a: 0.36, k: 0.42, kx: 0.16, gy: 163 },   // trăng / nắng chiều trên–trái → bóng lệch phải
  forest:  { rgb: "18,48,42",  a: 0.38, k: 0.42, kx: 0.05, gy: 162 },   // cỏ xanh: xanh rêu ngả lam
  glacier: { rgb: "64,98,160", a: 0.32, k: 0.42, kx: 0.05, gy: 162 },   // tuyết: lam
  hill:    { rgb: "28,84,86",  a: 0.34, k: 0.42, kx: 0.05, gy: 162 },   // cỏ sáng: xanh ngọc
};

/** Bóng tiếp đất quanh gốc cây (toạ độ cảnh). */
const ROOT = { x: 207, y: 165, rx: 20, ry: 3.6 };

/**
 * Chiếu tán xuống đất. alpha: độ phủ của hình cây (W×H, toạ độ gốc), đặt vào cảnh lệch ngang dx
 * (lệch dọc không ảnh hưởng: tâm bóng đặt thẳng bằng gy).
 * Tán = đoạn hàng rộng (> 30 px) đầu tiên; thân và gốc loe bên dưới không tính.
 * Trả về mặt nạ W×H (1 = có bóng), đã lấp khe làm tròn và thêm bóng tiếp đất quanh gốc.
 */
export function projectCanopy(alpha: ArrayLike<number>, dx: number, L: ShadowLook): Uint8Array {
  const rows: number[] = [];
  for (let y = 0; y < H; y++) { let n = 0; for (let x = 0; x < W; x++) if (alpha[y * W + x] > 0) n++; rows.push(n); }
  const yt = rows.findIndex(n => n > 0);
  let yb = rows.findIndex(n => n > 30);
  const m = new Uint8Array(W * H);
  if (yt < 0 || yb < 0) return m;
  while (yb + 1 < H && rows[yb + 1] > 30) yb++;
  const ym = (yt + yb) / 2;
  for (let y = yt; y <= yb; y++) for (let x = 0; x < W; x++) {
    if (alpha[y * W + x] === 0) continue;
    const X = Math.round(x + dx + (yb - y) * L.kx), Y = Math.round(L.gy + (y - ym) * L.k);
    if (X >= 0 && X < W && Y >= 0 && Y < H) m[Y * W + X] = 1;
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {   // lấp khe 1 px do làm tròn
    const i = y * W + x;
    if (!m[i] && ((m[i - 1] && m[i + 1]) || (m[i - W] && m[i + W]))) m[i] = 1;
  }
  for (let y = Math.floor(ROOT.y - ROOT.ry); y <= ROOT.y + ROOT.ry; y++) for (let x = ROOT.x - ROOT.rx; x <= ROOT.x + ROOT.rx; x++) {
    const u = (x - ROOT.x) / ROOT.rx, v = (y - ROOT.y) / ROOT.ry;
    if (u * u + v * v <= 1) m[y * W + x] = 1;
  }
  return m;
}

/** Làm mượt mép: giữ pixel khi ≥ 5/9 ô quanh nó có bóng (bỏ chấm lẻ, gai răng cưa ở mép, lấp khuyết nhỏ). */
export function smoothMask(m: Uint8Array, passes = 2): Uint8Array {
  let a = m;
  for (let p = 0; p < passes; p++) {
    const b = new Uint8Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let n = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += a[(y + j) * W + x + i];
      b[y * W + x] = n >= 5 ? 1 : 0;
    }
    a = b;
  }
  return a;
}

interface Spot { x: number; y: number; w: number; h: number }

/** Đốm nắng: ~11 đốm rải trong lòng bóng (cách mép ≥ 2 px), không chạm gốc cây, không sát nhau. */
export function sunSpots(m: Uint8Array, seed = 707): Spot[] {
  const inner: number[] = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x;
    if (m[i] && m[i - 2] && m[i + 2] && m[i - 2 * W] && m[i + 2 * W]) inner.push(i);
  }
  const r = rng(seed), out: Spot[] = [];
  for (let n = 0; n < 400 && inner.length && out.length < 11; n++) {
    const i = inner[Math.floor(r() * inner.length)], x = i % W, y = (i / W) | 0;
    if (Math.abs(x - ROOT.x) < ROOT.rx + 2 && y > ROOT.y - ROOT.ry - 4) continue;
    if (out.some(s => Math.abs(s.x - x) < 12 && Math.abs(s.y - y) < 4)) continue;
    const big = r() < 0.4;
    out.push({ x, y, w: big ? 5 : 2 + Math.floor(r() * 2), h: big ? 2 : 1 });
  }
  return out;
}

const cache = new Map<TreeScene, { m: Uint8Array; hole: Uint8Array }>();

function build(sc: TreeScene, tree: { cv: HTMLCanvasElement; dx: number; dy: number }) {
  const got = cache.get(sc);
  if (got) return got;
  const d = tree.cv.getContext("2d")!.getImageData(0, 0, W, H).data;
  const alpha = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) alpha[i] = d[i * 4 + 3];
  const m = smoothMask(projectCanopy(alpha, tree.dx, SHADOW_LOOK[sc]));
  const hole = new Uint8Array(W * H);
  sunSpots(m).forEach(s => {
    for (let y = 0; y < s.h; y++) {
      const inset = s.h === 2 && s.w > 3 && y === 1 ? 1 : 0;   // đốm to: hàng dưới hẹp hơn → bầu dục pixel
      for (let x = inset; x < s.w - inset; x++) hole[(s.y + y) * W + s.x + x - (s.w >> 1)] = 1;
    }
  });
  const v = { m, hole };
  cache.set(sc, v);
  return v;
}

/** Vẽ bóng cây lớn lên mặt đất (tiền cảnh Sân vườn). tree: hình cây và độ dời khi đặt vào cảnh. */
export function paintTreeShadow(c: Ctx, sc: TreeScene, tree: { cv: HTMLCanvasElement; dx: number; dy: number }): void {
  const { m, hole } = build(sc, tree), L = SHADOW_LOOK[sc];
  const full = `rgba(${L.rgb},${L.a})`, soft = `rgba(${L.rgb},${(L.a * 0.6).toFixed(3)})`, warm = "rgba(255,236,170,.16)";
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (!m[i]) continue;
    const edge = !m[i - 1] || !m[i + 1] || !m[i - W] || !m[i + W];
    c.fillStyle = hole[i] ? warm
      : edge || hole[i - 1] || hole[i + 1] || hole[i - W] || hole[i + W] ? soft   // mép ngoài và viền đốm: nửa bóng, liền nét
      : full;
    c.fillRect(x, y, 1, 1);
  }
}
