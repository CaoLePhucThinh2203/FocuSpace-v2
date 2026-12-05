/** Hình "clock" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const clock: ItemArt = {
  "type": "clock",
  "palette": {
    ".": null,
    "a": "#d77a52",
    "b": "#b5532f",
    "c": "#3a170c",
    "d": "#16241b",
    "e": "#7d351d",
    "f": "#4a2c18"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "........................",
          "aaaaaaaaaaaaaaaaaaaaaaaa",
          "bbccccccccccccccccccccbb",
          "bbcddddddddddddddddddcbb",
          "bbcddddddddddddddddddcbb",
          "bbcddddddddddddddddddcbb",
          "bbcddddddddddddddddddcbb",
          "bbcddddddddddddddddddcbb",
          "bbccccccccccccccccccccbb",
          "bbbbbbbbbbbbbbbbbbbbbbbb",
          "eeeeeeeeeeeeeeeeeeeeeeee",
          "..fff..............fff.."
        ]
      ]
    }
  }
};
