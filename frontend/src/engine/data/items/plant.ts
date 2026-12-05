/** Hình "plant" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const plant: ItemArt = {
  "type": "plant",
  "palette": {
    ".": null,
    "a": "#6fae68",
    "b": "#8fd49a",
    "c": "#5f9a5a",
    "d": "#4f8a48",
    "e": "#c4714a",
    "f": "#b0603a",
    "g": "#8a4a2a"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "....aaaa....",
          "....abaa....",
          "....abaa....",
          "..ccaaaacc..",
          "..ccc..ccc..",
          "..cccddccc..",
          ".ccccddcccc.",
          ".ccccddcccc.",
          ".....dd.....",
          ".....dd.....",
          "..eeeeeeee..",
          "..ffffffff..",
          "..ffffffff..",
          "..ffffffff..",
          "..ffffffff..",
          "..fggggggf.."
        ]
      ]
    }
  }
};
