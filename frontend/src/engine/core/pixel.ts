/**
 * Hàm vẽ pixel dùng chung cho engine và hình phòng (chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e), khối "PIXEL HELPERS").
 * Toạ độ theo pixel logic của phòng 320×180; mọi hình khối đều thẳng hàng với lưới pixel.
 */
export type Ctx = CanvasRenderingContext2D;

/** Hình chữ nhật đặc (toạ độ, kích thước làm tròn xuống số nguyên). */
export function R(c: Ctx, x: number, y: number, w: number, h: number, col: string): void {
  c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0);
}

/** Hình elip đặc tô theo từng pixel (không khử răng cưa). */
export function disc(c: Ctx, cx: number, cy: number, rx: number, ry: number | undefined, col: string): void {
  ry = ry ?? rx; c.fillStyle = col;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) c.fillRect(x, y, 1, 1);
    }
}

/** Đoạn thẳng 1 pixel. */
export function pline(c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) R(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, col);
}

/** Tam giác cân (ngọn cây thông) đáy ở `base`, cao `h`. */
export function tri(c: Ctx, cx: number, base: number, h: number, col: string): void {
  for (let k = 0; k < h; k++) { const hw = k >> 1; R(c, cx - hw, base - h + k, hw * 2 + 1, 1, col); }
}

/** Số ngẫu nhiên có hạt (mulberry32): cùng hạt cho cùng dãy, để hình "ngẫu nhiên" (vân gỗ…) giống nhau mỗi lần vẽ. */
export function rng(seed: number): () => number {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** Số giả ngẫu nhiên 0–1 theo ô lưới (ix, iy) và hạt s: cùng ô cho cùng số. */
export function hash2(ix: number, iy: number, s: number): number {
  let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967295;
}

/** Nhiễu mượt 0–1: nội suy hash2 ở bốn góc ô. */
export function vnoise(x: number, y: number, s: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
