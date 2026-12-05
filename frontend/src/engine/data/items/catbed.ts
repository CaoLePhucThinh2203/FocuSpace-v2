/** Hình "catbed" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const catbed: ItemArt = {
  type: "catbed",
  palette: {
    ".": null,
    "a": "#e68c7c",
    "b": "#b85d43",
    "c": "#8f3f32",
    "d": "#5c2624",
    "e": "#fff4d6",
    "f": "#e8d8be",
    "g": "#b8a48c",
    "h": "#422823",
  },
  states: {
    default: {
      ticks: 0,
      frames: [
        [
          "..............................",
          "..............................",
          "..............................",
          "...aaaaaaaabbbbbbbbbbbccccc...",
          ".aabbggggggggggggggggggggccdd.",
          "aabbgfffffeeeeeeeeeefffffgccdd",
          "abbbgffffffffffffffffffffgccdd",
          "abbaaabbbbbbbbbbbbbbbbbbccccdd",
          ".bbbabbbbbbccbbbbbbccbbbcccdd.",
          "..dhhhhhhhhhhhhhhhhhhhhhhhhd..",
        ],
      ],
    },
  },
};
