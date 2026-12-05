/** Hình "cup" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cup: ItemArt = {
  "type": "cup",
  "palette": {
    ".": null,
    "a": "#ffffff61",
    "b": "#ffffff47",
    "c": "#4a2814",
    "d": "#d8cdb4",
    "e": "#b9ad92"
  },
  "states": {
    "default": {
      "ticks": 8,
      "frames": [
        [
          "....a.......",
          "....a.......",
          "............",
          "......b.....",
          "......b.....",
          "............",
          "............",
          "..ccccccc...",
          "..ddddddddd.",
          "..ddddddd.d.",
          "..ddddddd.d.",
          "..ddddddddd.",
          "..eeeeeee...",
          "eeeeeeeeeeee"
        ],
        [
          ".....a......",
          ".....a......",
          "............",
          ".....b......",
          ".....b......",
          "............",
          "............",
          "..ccccccc...",
          "..ddddddddd.",
          "..ddddddd.d.",
          "..ddddddd.d.",
          "..ddddddddd.",
          "..eeeeeee...",
          "eeeeeeeeeeee"
        ]
      ]
    }
  }
};
