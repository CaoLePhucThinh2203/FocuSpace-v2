import { describe, expect, it } from "vitest";
import { ITEM_TYPES } from "@focuspace/shared";
import { validateArt } from "../../core/pixelRenderer";
import { ITEM_ART } from "./index";

describe("Dữ liệu hình đồ vật khớp danh mục (shared/src/catalog.ts)", () => {
  for (const [code, art] of Object.entries(ITEM_ART)) {
    it(code, () => {
      const t = ITEM_TYPES.find((x) => x.code === code);
      expect(t, `${code} không có trong catalog.ts`).toBeDefined();
      expect(art.type).toBe(code);
      expect(validateArt(art, { width: t!.width, height: t!.height })).toEqual([]);
    });
  }

  it("mèo có đủ 5 dáng (catPose) và 3 màu lông", () => {
    expect(Object.keys(ITEM_ART.cat.states).sort()).toEqual(["sleep", "sleepZzz", "wakeHalf", "wakeMeow", "wakeOpen"]);
    expect(Object.keys(ITEM_ART.cat.variants ?? {})).toEqual(["1", "2"]);
  });

  it("mèo ngồi (catsit) vẫy đuôi 10 khung, mỗi khung 2 nhịp, tối đa 16 màu", () => {
    const { states, palette } = ITEM_ART.catsit;
    expect(Object.keys(states)).toEqual(["idle"]);
    expect(states.idle.frames).toHaveLength(10);
    expect(states.idle.ticks).toBe(2);
    expect(Object.values(palette).filter(Boolean).length).toBeLessThanOrEqual(16);
  });
});
