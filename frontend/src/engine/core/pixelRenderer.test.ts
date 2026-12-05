import { describe, expect, it } from "vitest";
import type { ItemArt } from "../data/types";
import { captureArt } from "../tools/capture";
import { decodeFrame, frameIndex, parseColor, validateArt } from "./pixelRenderer";

const art: ItemArt = {
  type: "demo",
  palette: { ".": null, a: "#ff0000", b: "#00ff0080" },
  variants: { "1": { a: "#0000ff" } },
  states: { idle: { ticks: 0, frames: [["a.", ".b"]] }, blink: { ticks: 3, frames: [["aa", "aa"], ["bb", "bb"]] } },
};

describe("pixelRenderer — dữ liệu pixel → RGBA", () => {
  it("đọc màu #rgb, #rrggbb, #rrggbbaa", () => {
    expect(parseColor("#f80")).toEqual([255, 136, 0, 255]);
    expect(parseColor("#3b5f8c")).toEqual([59, 95, 140, 255]);
    expect(parseColor("#00ff0080")).toEqual([0, 255, 0, 128]);
    expect(() => parseColor("red")).toThrow();
  });

  it("giải mã khung hình: '.' trong suốt, ký tự lạ báo lỗi", () => {
    const img = decodeFrame(["a.", ".b"], art.palette);
    expect([img.width, img.height]).toEqual([2, 2]);
    expect([...img.data]).toEqual([255, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255, 0, 128]);
    expect(() => decodeFrame(["x"], art.palette)).toThrow(/x/);
    expect(() => decodeFrame(["aa", "a"], art.palette)).toThrow(/Hàng 1/);
  });

  it("chọn khung theo nhịp: ticks = số nhịp mỗi khung, 0 = đứng yên", () => {
    expect([0, 2, 3, 5, 6].map((t) => frameIndex(art.states.blink, t))).toEqual([0, 0, 1, 1, 0]);
    expect(frameIndex(art.states.idle, 99)).toBe(0);
  });

  it("kiểm tra dữ liệu: đúng kích thước, ký tự có trong bảng màu", () => {
    expect(validateArt(art, { width: 2, height: 2 })).toEqual([]);
    expect(validateArt(art, { width: 3, height: 2 }).length).toBeGreaterThan(0);
    expect(validateArt({ ...art, variants: { "1": { z: "#000" } } })).toEqual([expect.stringMatching(/"z"/)]);
  });
});

describe("capture — RGBA → dữ liệu pixel", () => {
  const shot = (rows: string[], palette: ItemArt["palette"]) => ({ ...decodeFrame(rows, palette) });

  it("chụp rồi giải mã lại ra đúng từng pixel, biến thể chỉ ghi màu đổi", () => {
    const p1 = { ...art.palette, ...art.variants!["1"] };
    const got = captureArt("demo", {
      "0": { idle: { ticks: 0, frames: [shot(["a.", ".b"], art.palette)] } },
      "1": { idle: { ticks: 0, frames: [shot(["a.", ".b"], p1)] } },
    });
    expect(got.states.idle.frames[0]).toEqual(["a.", ".b"]);
    expect(got.palette).toEqual({ ".": null, a: "#ff0000", b: "#00ff0080" });
    expect(got.variants).toEqual({ "1": { a: "#0000ff" } });
    expect(decodeFrame(got.states.idle.frames[0], got.palette).data).toEqual(decodeFrame(["a.", ".b"], art.palette).data);
  });

  it("biến thể khác hình bản gốc thì báo lỗi", () => {
    expect(() => captureArt("demo", {
      "0": { idle: { ticks: 0, frames: [shot(["a."], art.palette)] } },
      "1": { idle: { ticks: 0, frames: [shot([".a"], art.palette)] } },
    })).toThrow(/khác hình/);
  });
});
