/** Hình "vinyl" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const vinyl: ItemArt = {
  "type": "vinyl",
  "palette": {
    ".": null,
    "a": "#9a9ab8",
    "b": "#120a1e",
    "c": "#1e1530",
    "d": "#c9c9d6",
    "e": "#c94a4a",
    "f": "#7a5238",
    "g": "#5a3a2a",
    "h": "#3a2418",
    "i": "#c9a24a",
    "j": "#f7d070"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "......................aaa.",
          ".........bbbb.........aaa.",
          "....bbbbbccccbbbbb..dd....",
          "..bbbccccccccccccbdd......",
          ".bbbcccceeeeeeccddbbb.....",
          ".bbbcccceeeeeeccccbbb.....",
          "..bbbccccccccccccbbb......",
          "ffffbbbbbccccbbbbbffffffff",
          "gggggggggbbbbggggggggggggg",
          "gggggggggggggggggggggggggg",
          "gghhhhhhggggggggggggijiggg",
          "ggggggggggggggggggggiiiggg",
          "ggggggggggggggggggggiiiggg",
          "gggggggggggggggggggggggggg",
          "gggggggggggggggggggggggggg",
          "hhhhhhhhhhhhhhhhhhhhhhhhhh"
        ]
      ]
    }
  }
};
