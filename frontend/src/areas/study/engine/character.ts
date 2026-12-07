/**
 * Nhân vật tự vẽ (FR-PAGE-09, PRD v6.5): người dùng vẽ lại 3 hình nhân vật ở trang Xưởng vẽ (/studio) — Phòng học (đầu + thân),
 * Sân vườn (đầu + thân + chân), Phòng ngủ (đầu ngủ) —, lưu trong trình duyệt, chép / dán code nhân vật.
 * Hàm thuần (LocalStorage truyền vào), dùng chung cho trang Xưởng vẽ và engine Căn phòng.
 * Code dán vào chỉ được đọc như dữ liệu JSON, không bao giờ chạy.
 */
import { DEFAULT_CHARACTER } from "../../../engine/data/characters/defaultCharacter";
import { CHARACTER_PARTS, DEFAULT_BED_LENGTH, PART_NAMES, isBedLength, type CharacterPart, type CharacterSet } from "../../../engine/data/characters/layout";
import { validateArt } from "../../../engine/core/pixelRenderer";
import type { ItemArt } from "../../../engine/data/types";
import { colorsUsed } from "./pixelEdit";

export const CHARACTER_KEY = "focuspace.character.v2";
const MAX_FRAMES = 8;
/** Nhân vật nhiều chi tiết (tóc, da, tai nghe, áo, sách) nên được tối đa 48 màu mỗi hình, khác giới hạn 16 màu của đồ vật (docs/ART-STYLE.md mục 1). */
export const MAX_CHARACTER_COLORS = 48;
const MAX_CODE = 300_000;
const MARK = ": CharacterSet = ";

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Kiểm tra một hình nhân vật; trả về danh sách lỗi (rỗng = hợp lệ). Nhận dữ liệu bất kỳ (code dán vào, LocalStorage). */
export function validatePart(part: CharacterPart, x: unknown): string[] {
  const spec = CHARACTER_PARTS[part];
  if (!isObj(x) || !isObj(x.palette) || !isObj(x.states)) return ["Không phải dữ liệu hình nhân vật"];
  if (x.type !== spec.type) return [`Hình này không phải "${spec.label}" (type phải là "${spec.type}")`];
  const names = Object.keys(x.states);
  if (names.length !== spec.states.length || spec.states.some((n) => !names.includes(n)))
    return [`Cần đúng ${spec.states.length} trạng thái: ${spec.states.join(", ")}`];
  for (const n of spec.states) {
    const st = x.states[n];
    if (!isObj(st) || typeof st.ticks !== "number" || !Array.isArray(st.frames) || !st.frames.every((f) => Array.isArray(f) && f.every((r) => typeof r === "string")))
      return [`${n}: khung hình không hợp lệ`];
    if (st.frames.length < 1 || st.frames.length > MAX_FRAMES) return [`${n}: cần từ 1 đến ${MAX_FRAMES} khung`];
  }
  const art = x as unknown as ItemArt;
  const err = validateArt(art, spec);
  if (!err.length && colorsUsed(art, "") > MAX_CHARACTER_COLORS) err.push(`Dùng quá ${MAX_CHARACTER_COLORS} màu`);
  return err;
}

/** Kiểm tra cả bộ 3 hình; mỗi lỗi ghi rõ thuộc hình nào. */
export function validateCharacter(x: unknown): string[] {
  if (!isObj(x)) return ["Không phải dữ liệu nhân vật"];
  const errors = PART_NAMES.flatMap((p) => validatePart(p, x[p]).map((e) => `${CHARACTER_PARTS[p].label}: ${e}`));
  if (x.bedLength !== undefined && !isBedLength(x.bedLength)) errors.push("Độ dài thân trên giường phải là short, medium hoặc long");
  return errors;
}

/** Chỉ giữ phần hình (type, palette, states) theo thứ tự trạng thái chuẩn. */
export function pickPart(part: CharacterPart, x: ItemArt): ItemArt {
  const states = Object.fromEntries(CHARACTER_PARTS[part].states.map((n) => [n, { ticks: x.states[n].ticks, frames: x.states[n].frames }]));
  return { type: CHARACTER_PARTS[part].type, palette: x.palette, states };
}
/** Giữ 3 hình và độ dài thân; độ dài mặc định (Ngắn) không ghi nên nhân vật mặc định luôn giống hệt nhau. */
function pick(x: CharacterSet): CharacterSet {
  const set: CharacterSet = Object.fromEntries(PART_NAMES.map((p) => [p, pickPart(p, x[p])])) as Record<CharacterPart, ItemArt>;
  return x.bedLength && x.bedLength !== DEFAULT_BED_LENGTH ? { ...set, bedLength: x.bedLength } : set;
}

/** Code nhân vật để chép: cả 3 hình (kèm độ dài thân trên giường nếu khác mặc định Ngắn). */
export function characterSource(set: CharacterSet): string {
  return "/** Nhân vật FocuSpace vẽ ở trang Xưởng vẽ (/studio): hình Phòng học, Sân vườn, Phòng ngủ. Dán code này vào ô Nhập code ở Xưởng vẽ để dùng cho phòng của bạn. */\n"
    + `import type { CharacterSet } from "./layout";\n\nexport const character${MARK}${JSON.stringify(pick(set), null, 2)};\n`;
}

/** Đọc code nhân vật do characterSource tạo (chỉ phân tích JSON, không chạy code). */
export function parseCharacterCode(text: string): { character: CharacterSet } | { errors: string[] } {
  if (text.length > MAX_CODE) return { errors: ["Code quá dài"] };
  const i = text.indexOf(MARK), j = text.lastIndexOf(";");
  if (i < 0) return { errors: ["Không đọc được code: không phải code nhân vật chép từ Xưởng vẽ"] };
  let data: unknown;
  try { data = JSON.parse(text.slice(i + MARK.length, j > i ? j : undefined)); } catch { return { errors: ["Không đọc được code: dữ liệu bị hỏng"] }; }
  const errors = validateCharacter(data);
  return errors.length ? { errors } : { character: pick(data as CharacterSet) };
}

/** Nhân vật đang dùng: bộ đã lưu nếu hợp lệ, không thì bộ mặc định. */
export function loadCharacter(store: Pick<Storage, "getItem">): CharacterSet {
  try {
    const raw = store.getItem(CHARACTER_KEY);
    if (!raw) return DEFAULT_CHARACTER;
    const data: unknown = JSON.parse(raw);
    return validateCharacter(data).length ? DEFAULT_CHARACTER : pick(data as CharacterSet);
  } catch { return DEFAULT_CHARACTER; }
}

export function isDefaultCharacter(set: CharacterSet): boolean {
  return JSON.stringify(pick(set)) === JSON.stringify(DEFAULT_CHARACTER);
}

/** Lưu nhân vật cho Căn phòng; bộ mặc định thì xoá khoá. Bộ không hợp lệ thì báo lỗi, không ghi. */
export function saveCharacter(store: Pick<Storage, "setItem" | "removeItem">, set: CharacterSet): void {
  const err = validateCharacter(set);
  if (err.length) throw new Error(err.join("; "));
  if (isDefaultCharacter(set)) store.removeItem(CHARACTER_KEY);
  else store.setItem(CHARACTER_KEY, JSON.stringify(pick(set)));
}
