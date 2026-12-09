import { describe, expect, it } from "vitest";
import { CANOPY_LOOK, canopyTones } from "./canopyShade";

// Tán giả: elip ngang 160×40 (x 20–179, y 10–49) trên lưới 200×60
const W = 200, H = 60;
const leaf = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const dx = (x - 100) / 80, dy = (y - 30) / 20;
  if (dx * dx + dy * dy < 1) leaf[y * W + x] = 1;
}
const solid = leaf.slice();

const mean = (t: Int8Array, y0: number, y1: number) => {
  let s = 0, n = 0;
  for (let y = y0; y < y1; y++) for (let x = 60; x < 140; x++) { const k = t[y * W + x]; if (k >= 0) { s += k; n++; } }
  return s / n;
};

describe("canopyTones (PRD v6.18)", () => {
  it("chỉ tô pixel lá, bậc màu trong khoảng bảng màu", () => {
    const t = canopyTones(leaf, solid, W, H, CANOPY_LOOK.forest);
    for (let i = 0; i < W * H; i++) {
      if (leaf[i]) expect(t[i]).toBeGreaterThanOrEqual(0);
      else expect(t[i]).toBe(-1);
      expect(t[i]).toBeLessThan(CANOPY_LOOK.forest.palette.length);
    }
  });

  it("một khối: phần trên tán sáng hơn mặt dưới", () => {
    for (const sc of ["forest", "glacier", "hill", "city"] as const) {
      const t = canopyTones(leaf, solid, W, H, CANOPY_LOOK[sc]);
      expect(mean(t, 12, 22)).toBeGreaterThan(mean(t, 38, 48));
    }
  });

  it("không có chấm lẻ trong lòng tán, cùng đầu vào cho cùng kết quả", () => {
    const t = canopyTones(leaf, solid, W, H, CANOPY_LOOK.city);
    let orphans = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, k = t[i];
      if (k < 0) continue;
      const nb = [t[i - 1], t[i + 1], t[i - W], t[i + W]];
      if (nb.every(n => n >= 0) && !nb.includes(k)) orphans++;
    }
    expect(orphans).toBe(0);
    expect(canopyTones(leaf, solid, W, H, CANOPY_LOOK.city)).toEqual(t);
  });

  it("mặt nạ rỗng trả về toàn -1", () => {
    const t = canopyTones(new Uint8Array(W * H), new Uint8Array(W * H), W, H, CANOPY_LOOK.hill);
    expect(t.every(k => k === -1)).toBe(true);
  });
});
