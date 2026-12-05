import type { ArtState, ItemArt, Palette } from "../data/types";

/**
 * Chuyển hình đã vẽ (RGBA) thành dữ liệu ItemArt (docs/ENGINE-REFACTOR.md, Bước 2). Hàm thuần, chạy được trong Node:
 * e2e/capture-items.spec.ts lấy điểm ảnh từ hàm vẽ trong trình duyệt rồi gọi các hàm ở đây để viết file dữ liệu.
 */
export interface Shot { width: number; height: number; data: ArrayLike<number> }
export interface ShotState { ticks: number; frames: Shot[] }
/** Biến thể → trạng thái → khung hình. Biến thể đầu tiên là bảng màu gốc. */
export type Shots = Record<string, Record<string, ShotState>>;

export const CHARS ="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const hex2 = (n: number) => n.toString(16).padStart(2, "0");

function colorAt(s: Shot, i: number): string | null {
  const a = s.data[i * 4 + 3];
  if (a === 0) return null;
  const rgb = `#${hex2(s.data[i * 4])}${hex2(s.data[i * 4 + 1])}${hex2(s.data[i * 4 + 2])}`;
  return a === 255 ? rgb : rgb + hex2(a);
}

function eachPixel(shots: Shots, v: string, fn: (state: string, frame: number, i: number, col: string | null, s: Shot) => void) {
  for (const [state, st] of Object.entries(shots[v])) st.frames.forEach((s, k) => {
    for (let i = 0; i < s.width * s.height; i++) fn(state, k, i, colorAt(s, i), s);
  });
}

export function captureArt(type: string, shots: Shots): ItemArt {
  const [base, ...others] = Object.keys(shots);
  // Bảng màu gốc: màu theo thứ tự xuất hiện → a, b, c…
  const char = new Map<string, string>();
  eachPixel(shots, base, (_s, _k, _i, col) => {
    if (col && !char.has(col)) {
      if (char.size >= CHARS.length) throw new Error(`${type}: quá ${CHARS.length} màu`);
      char.set(col, CHARS[char.size]);
    }
  });
  const palette: Palette = { ".": null };
  for (const [col, ch] of char) palette[ch] = col;

  const states: Record<string, ArtState> = {};
  for (const [name, st] of Object.entries(shots[base])) {
    states[name] = {
      ticks: st.ticks,
      frames: st.frames.map((s) => Array.from({ length: s.height }, (_, y) =>
        Array.from({ length: s.width }, (_, x) => { const c = colorAt(s, y * s.width + x); return c ? char.get(c)! : "."; }).join(""))),
    };
  }

  // Biến thể: cùng hình, chỉ đổi màu — so từng pixel với bản gốc để suy ra ký tự nào đổi thành màu gì.
  const variants: Record<string, Palette> = {};
  for (const v of others) {
    const over: Palette = {};
    eachPixel(shots, v, (state, k, i, col) => {
      const s0 = shots[base][state]?.frames[k];
      if (!s0) throw new Error(`${type}: biến thể ${v} có ${state}[${k}] mà bản gốc không có`);
      const c0 = colorAt(s0, i);
      if ((c0 == null) !== (col == null)) throw new Error(`${type}: biến thể ${v} khác hình bản gốc ở ${state}[${k}]`);
      if (c0 == null || col === c0) return;
      const ch = char.get(c0)!;
      if (over[ch] != null && over[ch] !== col) throw new Error(`${type}: biến thể ${v} đổi màu "${ch}" thành 2 màu`);
      over[ch] = col;
    });
    if (Object.keys(over).length) variants[v] = over;
  }
  return Object.keys(variants).length ? { type, palette, variants, states } : { type, palette, states };
}

/** Viết dữ liệu hình thành file TypeScript trong engine/data/items/. */
export function artSource(art: ItemArt, note: string): string {
  return `/** ${note} */\nimport type { ItemArt } from "../types";\n\nexport const ${art.type}: ItemArt = ${JSON.stringify(art, null, 2)};\n`;
}
