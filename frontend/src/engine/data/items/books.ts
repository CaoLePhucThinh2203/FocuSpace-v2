/** Hình "books" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const books: ItemArt = {
  "type": "books",
  "palette": {
    ".": null,
    "a": "#e0c070",
    "b": "#c9a24a",
    "c": "#b05a5a",
    "d": "#8c3b3b",
    "e": "#5a82b0",
    "f": "#3b5f8c",
    "g": "#efe3c8"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "..aaaaaaaaa...",
          "..bbbbbbbbb...",
          "..bbbbbbbbb...",
          ".cccccccccccc.",
          ".dddddddddddd.",
          ".dddddddddddd.",
          "eeeeeeeeeeeeee",
          "fffffffffffffg",
          "fffffffffffffg",
          "ffffffffffffff"
        ]
      ]
    }
  }
};
