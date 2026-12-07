import { describe, expect, it } from "vitest";
import type { ItemArt } from "../../../engine/data/types";
import { ITEM_ART } from "../../../engine/data/items";
import { addColor, artStamp, colorsUsed, isStaleDraft, nextFreeChar, parseArtSource, setPixel, toSource } from "./pixelEdit";

const tiny: ItemArt = {
  type: "tiny",
  palette: { ".": null, a: "#112233", b: "#445566" },
  variants: { "1": { a: "#778899" } },
  states: { default: { ticks: 0, frames: [["ab", ".a"]] } },
};

describe("Trình vẽ pixel (/dev/pixel) — hàm thuần", () => {
  it("setPixel đổi đúng 1 ô, không sửa mảng gốc", () => {
    const rows = ["ab", ".a"];
    expect(setPixel(rows, 1, 1, "b")).toEqual(["ab", ".b"]);
    expect(rows).toEqual(["ab", ".a"]);
  });

  it("setPixel ngoài khung thì giữ nguyên", () => {
    const rows = ["ab", ".a"];
    expect(setPixel(rows, 2, 0, "b")).toBe(rows);
    expect(setPixel(rows, 0, -1, "b")).toBe(rows);
  });

  it("nextFreeChar lấy ký tự chưa có trong bảng màu", () => {
    expect(nextFreeChar(tiny.palette)).toBe("c");
  });

  it("addColor thêm màu vào bảng gốc với ký tự mới", () => {
    const { art, ch } = addColor(tiny, "#abcdef");
    expect(ch).toBe("c");
    expect(art.palette.c).toBe("#abcdef");
    expect(tiny.palette.c).toBeUndefined();
  });

  it("colorsUsed đếm màu thật sự dùng theo biến thể (không tính trong suốt)", () => {
    expect(colorsUsed(tiny, "")).toBe(2);
    expect(colorsUsed({ ...tiny, palette: { ...tiny.palette, b: "#112233" } }, "")).toBe(1);
    expect(colorsUsed(tiny, "1")).toBe(2);
  });

  it("toSource → parseArtSource ra lại đúng dữ liệu cho cả 18 đồ vật", () => {
    for (const art of Object.values(ITEM_ART)) {
      const src = toSource(art);
      expect(src).toContain(`export const ${art.type}: ItemArt = `);
      expect(parseArtSource(src)).toEqual(art);
    }
  });

  it("isStaleDraft báo nháp vẽ từ hình gốc khác hình hiện tại, hoặc nháp không rõ gốc", () => {
    const base = artStamp(tiny);
    expect(isStaleDraft(base, tiny)).toBe(false);
    expect(isStaleDraft(base, { ...tiny, palette: { ...tiny.palette, a: "#000000" } })).toBe(true);
    expect(isStaleDraft(undefined, tiny)).toBe(true);
  });
});
