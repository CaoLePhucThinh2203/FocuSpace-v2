import { describe, expect, it } from "vitest";
import { SHADOW_LOOK, projectCanopy, smoothMask, sunSpots } from "./treeShadow";

const W = 320, H = 180;
const L = SHADOW_LOOK.forest;

/** Cây giả: tán chữ nhật x 100–219, y 10–59; thân x 200–214 tới y 170; gốc loe rộng 44 px ở y 171. */
function fakeTree(): Uint8Array {
  const a = new Uint8Array(W * H);
  for (let y = 10; y < 60; y++) for (let x = 100; x < 220; x++) a[y * W + x] = 255;
  for (let y = 60; y < 171; y++) for (let x = 200; x < 215; x++) a[y * W + x] = 255;
  for (let x = 185; x < 229; x++) a[171 * W + x] = 255;
  return a;
}
const rowsOf = (m: Uint8Array) => [...Array(H).keys()].filter(y => m.subarray(y * W, y * W + W).some(v => v));
const colsOf = (m: Uint8Array, y0: number, y1: number) =>
  [...Array(W).keys()].filter(x => { for (let y = y0; y <= y1; y++) if (m[y * W + x]) return true; return false; });

describe("bóng cây lớn Sân vườn (PRD v6.17)", () => {
  it("chiếu tán thành dải dẹt quanh gy theo hệ số k; thân và gốc loe không bị chiếu", () => {
    const m = projectCanopy(fakeTree(), 26, L);
    const half = Math.ceil((59 - 10) / 2 * L.k) + 1;           // nửa chiều cao dải bóng
    const rows = rowsOf(m);
    expect(Math.min(...rows)).toBeGreaterThanOrEqual(L.gy - half);
    expect(Math.max(...rows)).toBeLessThanOrEqual(Math.max(L.gy + half, 169));   // 169 = đáy bóng tiếp đất quanh gốc
    // Bề ngang bằng tán (dời dx = 26, lệch theo kx ≤ 3 px)
    const cols = colsOf(m, L.gy - half, L.gy - 4);
    expect(Math.min(...cols)).toBeGreaterThanOrEqual(126);
    expect(Math.max(...cols)).toBeLessThanOrEqual(219 + 26 + 3);
  });

  it("làm mượt bỏ chấm lẻ và gai 1 px ở mép, giữ nguyên lòng bóng", () => {
    const m = new Uint8Array(W * H);
    for (let y = 100; y < 110; y++) for (let x = 50; x < 90; x++) m[y * W + x] = 1;
    m[95 * W + 70] = 1;                                         // chấm lẻ ngoài mép
    m[99 * W + 60] = 1;                                         // gai 1 px nhô trên mép
    const s = smoothMask(m);
    expect(s[95 * W + 70]).toBe(0);
    expect(s[99 * W + 60]).toBe(0);
    expect(s[105 * W + 70]).toBe(1);
  });

  it("đốm nắng nằm trọn trong bóng, tối đa 11 đốm, cố định theo seed", () => {
    const m = smoothMask(projectCanopy(fakeTree(), 26, L));
    const a = sunSpots(m), b = sunSpots(m);
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThanOrEqual(11);
    expect(a).toEqual(b);
    a.forEach(s => {
      for (let x = 0; x < s.w; x++) expect(m[s.y * W + s.x + x - (s.w >> 1)]).toBe(1);
    });
  });
});
