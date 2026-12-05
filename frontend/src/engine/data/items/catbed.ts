/** Hình "catbed" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const catbed: ItemArt = {
  "type": "catbed",
  "palette": {
    ".": null,
    "a": "#c9694a",
    "b": "#a8553c",
    "c": "#f6e3c8",
    "d": "#e8c9a0",
    "e": "#8a4430",
    "f": "#d98872",
    "g": "#7a3a28"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "..............................",
          "..............................",
          "..............................",
          "...aaaaaaaaaaaaaaaaaaaaaaaa...",
          ".bbbccccccccccccccccccccccbbb.",
          "aabbddddddddddddddddddddddbbee",
          "aabbddddddddddddddddddddddbbee",
          "aabbbbbbbbbbbbbbbbbbbbbbbbbbee",
          "aabbbffbbffbbffbbffbbffbbffbee",
          ".bggggggggggggggggggggggggggb."
        ]
      ]
    }
  }
};
