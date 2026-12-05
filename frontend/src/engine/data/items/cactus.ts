/** Hình "cactus" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cactus: ItemArt = {
  "type": "cactus",
  "palette": {
    ".": null,
    "a": "#e8968a",
    "b": "#5f9a5a",
    "c": "#7fbf78",
    "d": "#c4714a",
    "e": "#b0603a"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "....aa....",
          "...bbbb...",
          "...bcbb...",
          ".b.bcbb...",
          ".bbbcbb.b.",
          "...bcbbbb.",
          "...bcbb...",
          "...bcbb...",
          "...bbbb...",
          ".dddddddd.",
          ".eeeeeeee.",
          ".eeeeeeee.",
          ".eeeeeeee.",
          ".eeeeeeee."
        ]
      ]
    }
  }
};
