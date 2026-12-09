/**
 * Tô tán cây lớn ở Sân vườn (PRD v6.18): cả tán là MỘT khối, ánh sáng chung cho cả khối, texture nhúm lá.
 * - Hình khối: dựng một mặt cong từ hình bóng tán (càng xa mép càng phồng), ánh sáng trên–trái (docs/ART-STYLE.md §3):
 *   đỉnh, phía trên–trái sáng; lõi, mặt dưới tối; vài mảng sáng tối lớn, mềm trong cùng một khối.
 * - Texture: nhúm lá bè ngang, đuôi rủ chéo ra ngoài tán, xếp so le — chỉ dùng làm ngưỡng chuyển giữa hai bậc màu
 *   (nhúm sáng hiện dần trên nền tối), không tạo khối riêng; bỏ chấm lẻ.
 * - Màu theo cảnh (CANOPY_LOOK): xanh dịu cho Khu rừng, Núi băng; màu cũ cho Đồi ven biển; màu đêm cho Thành phố.
 * canopyTones là hàm thuần (mặt nạ → bậc màu) để test không cần canvas; out.ts tô màu vào canvas cây.
 */
import type { TreeScene } from "./treeShadow";

/**
 * palette: 5 màu lá tối → sáng · tuft: cỡ nhúm lá (px) · contrast: độ tương phản sáng tối của khối ·
 * vary: độ mạnh của mảng sáng tối lớn · R: độ phồng của khối (px) · bias: dịch cả khối tối / sáng hơn ·
 * rim: viền sáng ở đỉnh tán (ánh trăng ban đêm)
 */
export interface CanopyLook { palette: string[]; tuft: number; contrast: number; vary: number; R: number; bias: number; rim: number }

/** Màu lá trước v6.18 (vẫn dùng cho Đồi ven biển). */
export const LEAF_CLASSIC = ["#25573c", "#387846", "#569e4f", "#85c260", "#bde37d"];
const BASE = { tuft: 6, contrast: 1.8, vary: 0.45, R: 16, bias: 0, rim: 0 };
const SAGE = { ...BASE, palette: ["#2c5452", "#3d7062", "#578f6e", "#80b478", "#b0d48f"], tuft: 5 };

export const CANOPY_LOOK: Record<TreeScene, CanopyLook> = {
  forest: SAGE,                                   // xanh dịu: bóng ngả lam lục, sáng ngả vàng lục
  glacier: SAGE,
  hill: { ...BASE, palette: LEAF_CLASSIC },
  city: {                                         // đêm: lá chìm trong tối, đỉnh tán bắt ánh trăng lạnh từ trên–trái
    ...BASE, palette: ["#13222c", "#1a3236", "#24473f", "#35624f", "#5b8a78"],
    contrast: 1.4, vary: 0.35, bias: -0.12, rim: 0.4,
  },
};

function hash2(ix: number, iy: number, s: number) {
  let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967295;
}
function vnoise(x: number, y: number, s: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Khoảng cách (chamfer 3-4, đơn vị px) từ mỗi pixel trong mặt nạ tới pixel ngoài gần nhất. */
function distField(m: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = m[i] ? 1e6 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
  }
  for (let i = 0; i < w * h; i++) d[i] /= 3;
  return d;
}

function boxBlur(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) { s += a[y * w + xx]; n++; } }
    t[y * w + x] = s / n;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) { s += t[yy * w + x]; n++; } }
    o[y * w + x] = s / n;
  }
  return o;
}

/**
 * Ngưỡng hình nhúm lá (0 ở giữa nhúm → 1 ở mép): nhúm bè ngang, nửa trên tròn, nửa dưới thon rủ xuống và chéo
 * ra phía ngoài tán; xếp so le, vị trí, độ to và thời điểm lật màu lệch ngẫu nhiên → ranh màu lởm chởm như lá.
 */
function tuftThreshold(x: number, y: number, cx0: number, size: number) {
  const CW = Math.round(size * 2.2), CH = Math.round(size * 1.3);
  let best = 1;
  const r0 = Math.floor(y / CH);
  for (let r = r0 - 1; r <= r0 + 1; r++) {
    const off = (r & 1) * (CW >> 1);
    const c0 = Math.floor((x - off) / CW);
    for (let c = c0 - 1; c <= c0 + 1; c++) {
      const k = 0.8 + 0.45 * hash2(c, r, 35);
      const cx = c * CW + off + CW / 2 + (hash2(c, r, 32) - 0.5) * CW * 0.6, cy = r * CH + CH / 2 + (hash2(c, r, 33) - 0.5) * CH * 0.7;
      let dy = (y - cy) / (size * 0.7 * k);
      const droop = Math.max(0, dy);
      const tilt = ((cx - cx0) / 100) * size * 0.8 * droop;
      const dx = (x - cx - tilt) / (size * 1.15 * k * (1 - 0.45 * Math.min(1, droop)));
      if (dy > 0) dy *= 0.75;
      const t = Math.hypot(dx, dy) * (0.9 + 0.25 * vnoise(x / 1.6, y / 1.3, 36)) * 0.8 + hash2(c, r, 34) * 0.3;
      if (t < best) best = t;
    }
  }
  return Math.min(1, best);
}

const LIGHT = (() => { const v = [-0.5, -0.8, 0.55], m = Math.hypot(v[0], v[1], v[2]); return v.map(k => k / m); })();

/**
 * Bậc màu (0 … palette.length − 1) cho từng pixel lá; −1 = không phải lá.
 * leaf: 1 = pixel lá; solid: 1 = pixel có hình (lá, cành) — cành nằm lọt trong tán vẫn tính là thân khối.
 */
export function canopyTones(leaf: Uint8Array, solid: Uint8Array, w: number, h: number, look: CanopyLook): Int8Array {
  const { tuft, contrast, vary, R, bias, rim } = look, N = look.palette.length - 1;
  const top = new Array(w).fill(-1), bot = new Array(w).fill(-1);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (leaf[y * w + x]) { if (top[x] < 0) top[x] = y; bot[x] = y; }
  const crown = new Uint8Array(w * h);
  let xl = w, xr = 0;
  for (let x = 0; x < w; x++) {
    if (top[x] < 0) continue;
    xl = Math.min(xl, x); xr = Math.max(xr, x);
    for (let y = top[x]; y <= bot[x]; y++) if (solid[y * w + x] || leaf[y * w + x]) crown[y * w + x] = 1;
  }
  const tone = new Int8Array(w * h).fill(-1);
  if (xr < xl) return tone;
  const cx0 = (xl + xr) / 2;

  // Mặt cong của cả khối: phồng theo khoảng cách tới mép (mặt cắt tròn), làm mượt
  const dist = distField(crown, w, h), hgt = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const q = Math.min(dist[i], R) / R; hgt[i] = crown[i] ? R * Math.sqrt(1 - (1 - q) * (1 - q)) : 0; }
  const hs = boxBlur(boxBlur(hgt, w, h, 2), w, h, 2);

  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!leaf[i]) continue;
    const gx = (hs[y * w + Math.min(w - 1, x + 1)] - hs[y * w + Math.max(0, x - 1)]) / 2;
    const gy = ((y < h - 1 ? hs[i + w] : hs[i]) - (y > 0 ? hs[i - w] : hs[i])) / 2;
    const lam = (-gx * LIGHT[0] - gy * LIGHT[1] + 0.9 * LIGHT[2]) / Math.hypot(gx, gy, 0.9);
    const depth = (y - top[x]) / Math.max(1, bot[x] - top[x]);
    let v = 0.62 + bias + contrast * 0.75 * (lam - 0.62);
    v += rim * Math.max(0, 1 - (y - top[x]) / 3) * (1 - (0.6 * (x - xl)) / Math.max(1, xr - xl));   // ánh trăng ở đỉnh
    v -= 0.30 * Math.max(0, depth - 0.5);                      // mặt dưới, lõi tán khuất sáng
    v -= (0.10 * (x - cx0)) / 100;                             // ánh trên–trái: nửa phải tối hơn chút
    v += (vnoise(x / 40, y / 18, 4) - 0.5) * vary;             // mảng sáng tối lớn, mềm trong cùng một khối
    const f = Math.max(0, Math.min(N - 1e-3, v * N));
    const base = Math.floor(f);
    tone[i] = base + (f - base > tuftThreshold(x, y, cx0, tuft) ? 1 : 0);
  }
  // Bỏ chấm lẻ (pixel khác màu cả 4 ô kề, xung quanh toàn lá)
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, t = tone[i];
    if (t < 0) continue;
    const nb = [tone[i - 1], tone[i + 1], tone[i - w], tone[i + w]].filter(n => n >= 0);
    if (nb.length < 3 || nb.includes(t)) continue;
    tone[i] = nb.sort((p, q) => Math.abs(p - t) - Math.abs(q - t))[0];
  }
  return tone;
}
