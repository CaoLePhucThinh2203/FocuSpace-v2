/** Hình "lamp" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const lamp: ItemArt = {
  "type": "lamp",
  "palette": {
    ".": null,
    "a": "#3f6b5f",
    "b": "#5f8f80",
    "c": "#2f5248",
    "d": "#ffe7a8",
    "e": "#2f3b3a",
    "f": "#4a5a58",
    "g": "#4a4a40"
  },
  "states": {
    "on": {
      "ticks": 0,
      "frames": [
        [
          "...abbbbbbaaaaaaa...",
          "...aaaaaaaaaaaaaa...",
          ".aaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaa.",
          "cccccccccccccccccccc",
          "..dddddddddddddddd..",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          "...ffffffffffffff...",
          "...eeeeeeeeeeeeee...",
          "...eeeeeeeeeeeeee..."
        ]
      ]
    },
    "off": {
      "ticks": 0,
      "frames": [
        [
          "...abbbbbbaaaaaaa...",
          "...aaaaaaaaaaaaaa...",
          ".aaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaa.",
          "cccccccccccccccccccc",
          "..gggggggggggggggg..",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          ".........ee.........",
          "...ffffffffffffff...",
          "...eeeeeeeeeeeeee...",
          "...eeeeeeeeeeeeee..."
        ]
      ]
    }
  }
};
