import type { ArtState, ItemArt, Palette } from "../data/types";

/**
 * Vẽ đồ vật từ dữ liệu pixel (docs/ENGINE-REFACTOR.md, Bước 2). Mỗi khung hình giải mã một lần thành canvas phụ,
 * cache theo từng dữ liệu hình rồi `biến thể:trạng thái:khung` (đầu nhân vật tự vẽ cùng type "head" nhưng khác dữ liệu); mỗi lần vẽ chỉ còn drawImage.
 */

/** Khung hình đang hiện ở nhịp `tick` (engine 10 nhịp/giây). */
export function frameIndex(st: ArtState, tick: number): number {
  return st.ticks > 0 ? Math.floor(tick / st.ticks) % st.frames.length : 0;
}

/** "#rgb" | "#rrggbb" | "#rrggbbaa" → [r, g, b, a]. */
export function parseColor(hex: string): [number, number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((x) => x + x).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) throw new Error(`Màu không hợp lệ: ${hex}`);
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) : 255];
}

/** Giải mã một khung hình thành mảng RGBA (như ImageData.data). Hàm thuần. */
export function decodeFrame(rows: string[], palette: Palette): { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> } {
  const width = rows[0]?.length ?? 0, height = rows.length;
  const data = new Uint8ClampedArray(width * height * 4);
  const rgba = new Map<string, [number, number, number, number] | null>();
  rows.forEach((row, y) => {
    if (row.length !== width) throw new Error(`Hàng ${y} dài ${row.length}, cần ${width}`);
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      if (!rgba.has(ch)) {
        if (!(ch in palette)) throw new Error(`Ký tự "${ch}" không có trong bảng màu`);
        const col = palette[ch];
        rgba.set(ch, col == null ? null : parseColor(col));
      }
      const c = rgba.get(ch);
      if (c) data.set(c, (y * width + x) * 4);
    }
  });
  return { width, height, data };
}

/** Kiểm tra dữ liệu hình: trả về danh sách lỗi (rỗng = hợp lệ). Hàm thuần. */
export function validateArt(art: ItemArt, size?: { width: number; height: number }): string[] {
  const err: string[] = [];
  const pal = [art.palette, ...Object.values(art.variants ?? {})];
  for (const p of pal) for (const [ch, col] of Object.entries(p)) {
    if (ch.length !== 1) err.push(`Khoá bảng màu "${ch}" phải là 1 ký tự`);
    if (col != null) try { parseColor(col); } catch (e) { err.push((e as Error).message); }
  }
  for (const v of Object.values(art.variants ?? {})) for (const ch of Object.keys(v)) {
    if (!(ch in art.palette)) err.push(`Biến thể đổi ký tự "${ch}" không có trong bảng màu gốc`);
  }
  if (!Object.keys(art.states).length) err.push("Chưa có trạng thái nào");
  for (const [name, st] of Object.entries(art.states)) {
    if (!st.frames.length) err.push(`${name}: chưa có khung hình`);
    if (!Number.isInteger(st.ticks) || st.ticks < 0) err.push(`${name}: ticks phải là số nguyên ≥ 0`);
    st.frames.forEach((rows, i) => {
      if (size && (rows.length !== size.height || rows.some((r) => r.length !== size.width)))
        err.push(`${name}[${i}]: cần ${size.width}×${size.height}`);
      try { decodeFrame(rows, art.palette); } catch (e) { err.push(`${name}[${i}]: ${(e as Error).message}`); }
    });
  }
  return err;
}

/** Một khung hình thành canvas cỡ thật (1 pixel logic = 1 pixel). */
export function frameCanvas(rows: string[], palette: Palette): HTMLCanvasElement {
  const img = decodeFrame(rows, palette), cv = document.createElement("canvas");
  cv.width = img.width; cv.height = img.height;
  cv.getContext("2d")!.putImageData(new ImageData(img.data, img.width, img.height), 0, 0);
  return cv;
}

const cache = new WeakMap<ItemArt, Map<string, HTMLCanvasElement>>();

function cachedFrame(art: ItemArt, state: string, i: number, variant: string): HTMLCanvasElement {
  let byArt = cache.get(art);
  if (!byArt) cache.set(art, (byArt = new Map()));
  const key = `${variant}:${state}:${i}`;
  let cv = byArt.get(key);
  if (!cv) {
    cv = frameCanvas(art.states[state].frames[i], { ...art.palette, ...art.variants?.[variant] });
    byArt.set(key, cv);
  }
  return cv;
}

/** Vẽ đồ vật ở trạng thái `state` (không có thì trạng thái đầu), nhịp `tick`, lên ctx tại (x, y). Không xoá nền. */
export function drawArt(ctx: CanvasRenderingContext2D, art: ItemArt, state: string, tick: number, variant = "", x = 0, y = 0): void {
  const name = art.states[state] ? state : Object.keys(art.states)[0];
  ctx.drawImage(cachedFrame(art, name, frameIndex(art.states[name], tick), variant), x, y);
}
