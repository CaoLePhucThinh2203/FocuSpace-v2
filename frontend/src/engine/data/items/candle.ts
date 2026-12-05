/** Hình "candle" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const candle: ItemArt = {
  "type": "candle",
  "palette": {
    ".": null,
    "a": "#ffb04a",
    "b": "#ff7a3a",
    "c": "#ffd36b",
    "d": "#2a1a14",
    "e": "#fff6e0",
    "f": "#efe3c8",
    "g": "#d8cdb4"
  },
  "states": {
    "lit": {
      "ticks": 2,
      "frames": [
        [
          "..ab..",
          "..cc..",
          "..cc..",
          "..d...",
          ".eeee.",
          ".ffff.",
          ".gfff.",
          ".gfff.",
          ".ffff.",
          ".ffff.",
          ".ffff.",
          ".ffff."
        ],
        [
          "......",
          "..aa..",
          "..cc..",
          "..d...",
          ".eeee.",
          ".ffff.",
          ".gfff.",
          ".gfff.",
          ".ffff.",
          ".ffff.",
          ".ffff.",
          ".ffff."
        ]
      ]
    }
  },
  "light": {
    "x": 3,
    "y": 1,
    "hole": {
      "r": 14,
      "a": 0.85
    },
    "glow": {
      "r": 11,
      "rgb": "255,170,80",
      "a": 0.24
    },
    "flicker": true
  }
};
