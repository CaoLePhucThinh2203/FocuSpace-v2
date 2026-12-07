/**
 * Dáng người nằm dưới chăn ở Phòng ngủ (vẽ trong bedAnim.ts, hệ toạ độ trước khi lật ngang): độ phồng của chăn theo x,
 * từ vai (BODY_START) tới bàn chân (BODY_END). Độ dài thân (PRD v6.8, AC-12.10) co phần thân về phía vai, đầu và vai giữ nguyên.
 */
import { BED_LENGTHS, type BedLength } from "../characters/layout";

const LUMP = [
  [94, 4], [98, 9], [103, 10.5], [109, 11.5], [116, 10.5], [122, 8.5],
  [128, 8], [134, 8], [138.8, 7.5], [143.6, 7.5], [147.2, 7], [150.8, 7],
  [153.2, 5.5], [155.0, 6.5], [156.8, 6], [157.4, 3],
];
const SLIM = 0.92;
export const BODY_START = LUMP[0][0];
export const BODY_END = LUMP[LUMP.length - 1][0];

/** Độ phồng của chăn tại x = u (pixel); sau bàn chân chăn phẳng (1). */
export function bodyLump(u: number, length: BedLength): number {
  const v = BODY_START + (u - BODY_START) / BED_LENGTHS[length].scale;   // đổi về dáng Dài
  if (v <= LUMP[0][0]) return LUMP[0][1] * SLIM;
  for (let k = 0; k < LUMP.length - 1; k++) {
    const [x0, y0] = LUMP[k], [x1, y1] = LUMP[k + 1];
    if (v <= x1) return (y0 + ((y1 - y0) * (v - x0)) / (x1 - x0)) * SLIM;
  }
  return 1;
}
