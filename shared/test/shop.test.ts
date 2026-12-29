import { describe, expect, it } from "vitest";
import { ITEM_TYPES } from "../src/catalog";
import { coinsForFocus, isLocked, priceOf } from "../src/shop";

describe("cửa hàng coin (BR-14, BR-15)", () => {
  it("có 8 đồ bị khóa, mua hết 1.200 coin", () => {
    const paid = ITEM_TYPES.filter((t) => t.price > 0);
    expect(paid.map((t) => t.code).sort()).toEqual(["cactus", "catbed", "catsit", "fan", "frame", "musicbox", "tv", "vinyl"]);
    expect(paid.reduce((a, t) => a + t.price, 0)).toBe(1200);
  });
  it("đồ có sẵn trong phòng mặc định và đồ không xóa được luôn miễn phí", () => {
    for (const code of ["radio", "diffuser", "cat", "bigplant", "lamp", "cup", "clock"]) expect(priceOf(code)).toBe(0);
  });
  it("khóa khi có giá và chưa mua", () => {
    expect(isLocked("tv", [])).toBe(true);
    expect(isLocked("tv", ["tv"])).toBe(false);
    expect(isLocked("cat", [])).toBe(false);
  });
  it("1 coin mỗi phút Focus, từ 10 phút, tối đa 120 phút một phiên", () => {
    expect([60, 599, 600, 900, 1500, 3000, 7200, 99999].map(coinsForFocus)).toEqual([0, 0, 10, 15, 25, 50, 120, 120]);
  });
});
