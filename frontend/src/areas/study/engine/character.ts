/**
 * Nhân vật tự vẽ (FR-PAGE-09): người dùng vẽ lại đầu nhân vật ở trang Xưởng vẽ (/studio), lưu trong trình duyệt,
 * xuất / nhập file .ts. Hàm thuần (LocalStorage truyền vào), dùng chung cho trang Xưởng vẽ và engine Căn phòng.
 * File .ts chỉ được đọc như dữ liệu JSON, không bao giờ chạy code trong file.
 */
import { DEFAULT_HEAD } from "../../../engine/data/characters/head";
import { validateArt } from "../../../engine/core/pixelRenderer";
import type { ItemArt } from "../../../engine/data/types";
import { colorsUsed, parseArtSource } from "./pixelEdit";
import { artSource } from "../../../engine/tools/capture";

export const CHARACTER_KEY = "focuspace.character.v1";
/** Vùng đầu (tóc + mặt, không gồm tai nghe); góc trên trái nằm ở (149, đỉnh mặt − 3) trong phòng. */
export const HEAD_SIZE = { width: 22, height: 20 } as const;
/** Mắt mở và chớp mắt: Phòng học, Sân vườn. Ngủ: Phòng ngủ (xoay 90°). */
export const HEAD_STATES = ["open", "blink", "sleep"] as const;
const MAX_FRAMES = 8;
const MAX_COLORS = 16;   // docs/ART-STYLE.md mục 1
const MAX_FILE = 100_000;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Kiểm tra hình đầu nhân vật; trả về danh sách lỗi (rỗng = hợp lệ). Nhận dữ liệu bất kỳ (đọc từ file, LocalStorage). */
export function validateHead(x: unknown): string[] {
  if (!isObj(x) || !isObj(x.palette) || !isObj(x.states)) return ["Không phải dữ liệu hình nhân vật"];
  if (x.type !== "head") return ["File này không phải nhân vật (type phải là \"head\")"];
  const states = x.states;
  const names = Object.keys(states);
  if (names.length !== HEAD_STATES.length || HEAD_STATES.some((n) => !names.includes(n)))
    return [`Cần đúng 3 trạng thái: ${HEAD_STATES.join(", ")}`];
  for (const n of HEAD_STATES) {
    const st = states[n];
    if (!isObj(st) || !Array.isArray(st.frames) || !st.frames.every((f) => Array.isArray(f) && f.every((r) => typeof r === "string")))
      return [`${n}: khung hình không hợp lệ`];
    if (st.frames.length > MAX_FRAMES) return [`${n}: tối đa ${MAX_FRAMES} khung`];
  }
  const art = x as unknown as ItemArt;
  const err = validateArt(art, HEAD_SIZE);
  if (!err.length && colorsUsed(art, "") > MAX_COLORS) err.push(`Dùng quá ${MAX_COLORS} màu`);
  return err;
}

/** Chỉ giữ phần hình (type, palette, states) theo thứ tự trạng thái chuẩn. */
function pick(x: ItemArt): ItemArt {
  const states = Object.fromEntries(HEAD_STATES.map((n) => [n, { ticks: x.states[n].ticks, frames: x.states[n].frames }]));
  return { type: "head", palette: x.palette, states };
}

/** Nội dung file .ts để tải về. */
export function headSource(art: ItemArt): string {
  return artSource(pick(art), "Nhân vật FocuSpace vẽ ở trang Xưởng vẽ (/studio). Nhập lại file này ở Xưởng vẽ để dùng cho phòng của bạn.");
}

/** Đọc file .ts do headSource tạo (chỉ phân tích JSON, không chạy code). */
export function parseHeadFile(text: string): { art: ItemArt } | { errors: string[] } {
  if (text.length > MAX_FILE) return { errors: ["File quá lớn"] };
  if (!text.includes(": ItemArt = ")) return { errors: ["Không đọc được file: không phải file nhân vật xuất từ Xưởng vẽ"] };
  let data: unknown;
  try { data = parseArtSource(text); } catch { return { errors: ["Không đọc được file: dữ liệu bị hỏng"] }; }
  const errors = validateHead(data);
  return errors.length ? { errors } : { art: pick(data as ItemArt) };
}

/** Đầu nhân vật đang dùng: bản đã lưu nếu hợp lệ, không thì đầu mặc định. */
export function loadHead(store: Pick<Storage, "getItem">): ItemArt {
  try {
    const raw = store.getItem(CHARACTER_KEY);
    if (!raw) return DEFAULT_HEAD;
    const data: unknown = JSON.parse(raw);
    return validateHead(data).length ? DEFAULT_HEAD : pick(data as ItemArt);
  } catch { return DEFAULT_HEAD; }
}

export function isDefaultHead(art: ItemArt): boolean {
  return JSON.stringify(pick(art)) === JSON.stringify(DEFAULT_HEAD);
}

/** Lưu đầu nhân vật cho Căn phòng; đầu mặc định thì xoá khoá. Hình không hợp lệ thì báo lỗi, không ghi. */
export function saveHead(store: Pick<Storage, "setItem" | "removeItem">, art: ItemArt): void {
  const err = validateHead(art);
  if (err.length) throw new Error(err.join("; "));
  if (isDefaultHead(art)) store.removeItem(CHARACTER_KEY);
  else store.setItem(CHARACTER_KEY, JSON.stringify(pick(art)));
}
