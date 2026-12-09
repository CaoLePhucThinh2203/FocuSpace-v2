/**
 * Hàm thuần cho trình vẽ pixel (PixelEditor: /dev/pixel cho đồ vật, /studio cho nhân vật): sửa ô, thêm màu, đếm màu, xuất / đọc file TS của ItemArt.
 * Định dạng file giống công cụ chụp (engine/tools/capture.ts `artSource`) để dán đè vào engine/data/items/<mã>.ts.
 */
import type { ItemArt, Palette } from "../../../engine/data/types";
import { CHARS, artSource } from "../../../engine/tools/capture";

/** Đổi ô (x, y) thành ký tự `ch`; ngoài khung thì trả lại đúng mảng cũ. */
export function setPixel(rows: string[], x: number, y: number, ch: string): string[] {
  if (y < 0 || y >= rows.length || x < 0 || x >= rows[y].length || rows[y][x] === ch) return rows;
  const out = rows.slice();
  out[y] = rows[y].slice(0, x) + ch + rows[y].slice(x + 1);
  return out;
}

/** Tô ô (x, y); `mirror` thì tô cả ô đối xứng qua trục dọc giữa hình (vẽ hai nửa mặt, thân cân đối). */
export function paintPixel(rows: string[], x: number, y: number, ch: string, mirror: boolean): string[] {
  const out = setPixel(rows, x, y, ch);
  return mirror ? setPixel(out, (rows[y]?.length ?? 0) - 1 - x, y, ch) : out;
}

/** Đổ màu: đổi cả vùng liền (4 hướng) cùng ký tự với ô (x, y) thành `ch`; không đổi gì thì trả lại đúng mảng cũ. */
export function floodFill(rows: string[], x: number, y: number, ch: string): string[] {
  if (y < 0 || y >= rows.length || x < 0 || x >= rows[y].length) return rows;
  const from = rows[y][x];
  if (from === ch) return rows;
  const grid = rows.map((r) => [...r]), stack: [number, number][] = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    if (grid[cy]?.[cx] !== from) continue;
    grid[cy][cx] = ch;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return grid.map((r) => r.join(""));
}

/** Cỡ ô lớn nhất (pixel màn hình cho 1 pixel hình) để hình w×h vừa khung availW×availH, giới hạn trong [min, max]. */
export function fitCell(w: number, h: number, availW: number, availH: number, min = 4, max = 32): number {
  return Math.max(min, Math.min(max, Math.floor(Math.min(availW / w, availH / h))));
}

/** Ký tự đầu tiên trong CHARS chưa có trong bảng màu. */
export function nextFreeChar(palette: Palette): string {
  const ch = [...CHARS].find((c) => !(c in palette));
  if (!ch) throw new Error("Hết ký tự cho bảng màu");
  return ch;
}

/** Thêm màu vào bảng gốc với ký tự mới; trả về dữ liệu mới và ký tự đó. */
export function addColor(art: ItemArt, color: string): { art: ItemArt; ch: string } {
  const ch = nextFreeChar(art.palette);
  return { art: { ...art, palette: { ...art.palette, [ch]: color } }, ch };
}

/** Số màu khác nhau thật sự xuất hiện trong mọi khung, theo bảng màu của biến thể ("" = gốc). */
export function colorsUsed(art: ItemArt, variant: string): number {
  const pal = { ...art.palette, ...art.variants?.[variant] }, used = new Set<string>();
  for (const st of Object.values(art.states)) for (const rows of st.frames) for (const row of rows)
    for (const ch of row) { const col = pal[ch]; if (col) used.add(col.toLowerCase()); }
  return used.size;
}

/** Nội dung file engine/data/items/<mã>.ts. */
export function toSource(art: ItemArt): string {
  return artSource(art, `Hình "${art.type}" vẽ bằng trang /dev/pixel. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu.`);
}

/** Đọc lại dữ liệu từ nội dung do toSource tạo. */
export function parseArtSource(src: string): ItemArt {
  const mark = ": ItemArt = ", i = src.indexOf(mark), j = src.lastIndexOf(";");
  return JSON.parse(src.slice(i + mark.length, j)) as ItemArt;
}

/** Dấu của hình gốc, lưu kèm bản nháp để biết nháp vẽ từ hình nào. */
export const artStamp = (art: ItemArt): string => JSON.stringify(art);

/**
 * Bản nháp đã cũ: hình gốc lúc bắt đầu vẽ (`base`) khác hình gốc hiện tại, hoặc không rõ gốc (nháp lưu trước khi có dấu gốc).
 * Khi đó nháp vẫn giữ nguyên, trình vẽ chỉ báo để người dùng tự chọn bỏ.
 */
export function isStaleDraft(base: string | undefined, current: ItemArt): boolean {
  return base !== artStamp(current);
}
