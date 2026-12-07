/**
 * Nhân vật trong Căn phòng (PRD v6.5, FR-PAGE-09): 3 hình pixel theo từng phòng (engine/data/characters/defaultCharacter.ts
 * hoặc bản người dùng vẽ ở Xưởng vẽ). Code chỉ vẽ phần chuyển động riêng đè lên hình: trang sách lật, nốt nhạc tai nghe.
 */
import { R, type Ctx } from "../../core/pixel";
import { drawArt } from "../../core/pixelRenderer";
import { DEFAULT_CHARACTER } from "../characters/defaultCharacter";
import { CHARACTER_PARTS, bedLengthOf, bedOffset, type BedLength, type CharacterSet } from "../characters/layout";

/** Nhân vật đang dùng: mặc định hoặc bản người dùng tự vẽ, engine đặt lúc khởi động. */
let character: CharacterSet = DEFAULT_CHARACTER;
export function setCharacter(set: CharacterSet): void { character = set; }
/** Độ dài thân người nằm ở Phòng ngủ (PRD v6.8). */
export function bedLength(): BedLength { return bedLengthOf(character); }

const { study: STUDY, garden: GARDEN, bed: BED } = CHARACTER_PARTS;

/** Trang sách đang lật (flipFrame 0–4; -1 = không lật): x, chiều cao trang */
const FLIP = [[166, 6], [163, 7], [160, 8], [156, 7], [152, 6]];
/** Trang sách lật vẽ đè lên sách trong hình nhân vật; y = mép trên trang sách, edge = gáy trang tối (sách trên bàn). */
function drawPageFlip(c: Ctx, y: number, flipFrame: number, edge: boolean): void {
  if (flipFrame < 0) return;
  const [px, ph] = FLIP[flipFrame] || [160, 8];
  const fx = Math.min(px, 160), fw = Math.abs(px - 160) + 1;
  R(c, fx, y - ph + 4, fw, ph - 2, "#fff4d6");
  if (edge) R(c, fx + fw - 1, y - ph + 4, 1, ph - 2, "#e8d8be");
}

/** Nốt nhạc bay lên khi tai nghe đang phát (ox, oy: dịch vị trí đầu nhân vật) */
export function drawHeadNotes(c: Ctx, f: number, ox = 0, oy = 0): void {
  for (let i = 0; i < 3; i++) {
    const k = (f + i * 4) % 12;
    const x = ox + 176 + i * 4 + Math.round(Math.sin((f + i) * 0.6) * 1.5);
    const y = oy + 76 - k;
    const col = `rgba(242,213,138,${1 - k / 13})`;
    R(c, x, y, 1, 3, col);
    R(c, x - 1, y + 3, 2, 1, col);
  }
}

/** Phòng học (vẽ sau bàn): bóng sách trên mặt bàn, hình nhân vật 38×44, trang lật. */
export function drawStudyCharacter(c: Ctx, f: number, blink: boolean, flipFrame: number): void {
  R(c, 148, 114, 24, 2, "rgba(20,18,36,.24)");
  drawArt(c, character.study, blink ? "blink" : "open", f, "", STUDY.x, STUDY.y);
  drawPageFlip(c, 109, flipFrame, true);
}

/** Sân vườn (xích đu, ghế bãi biển dùng chung): hình nhân vật 38×68, trang lật; vẽ sau ghế, trong phép dời xích đu nếu có. */
export function drawGardenCharacter(c: Ctx, f: number, blink: boolean, flipFrame: number): void {
  drawArt(c, character.garden, blink ? "blink" : "open", f, "", GARDEN.x, GARDEN.y);
  drawPageFlip(c, 121, flipFrame, false);
}

/** Phòng ngủ: đầu ngủ vẽ thẳng đứng, xoay 90° theo chiều kim đồng hồ quanh (288, 89) cho nằm trên gối. */
export function drawSleepHead(c: Ctx, f: number): void {
  const st = character.bed.states.sleep.frames[0], o = bedOffset(st[0].length, st.length);
  c.save();
  c.translate(BED.x, BED.y);
  c.rotate(Math.PI / 2);
  drawArt(c, character.bed, "sleep", f, "", o.x, o.y);
  c.restore();
}
