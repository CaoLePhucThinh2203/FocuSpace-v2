/** Hình "clock" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const clock: ItemArt = {
  type: "clock",
  palette: {
    ".": null,
    "a": "#f2d58a",
    "b": "#d9a452",
    "c": "#c4895d",
    "d": "#b85d43",
    "e": "#966144",
    "f": "#6b4031",
    "g": "#422823",
    "h": "#231718",
    "i": "#141224",
  },
  states: {
    default: {
      ticks: 0,
      frames: [
        [
          "....abbb........bb......",
          ".cccccccccccccccccccccc.",
          "cdhhhhhhhhhhhhhhhhhhhhdf",
          "dehiiiiiiiiiiiiiiiiiihef",
          "dehiiiiiiiiiiiiiiiiiihef",
          "dehiiiiiiiiiiiiiiiiiihef",
          "dehiiiiiiiiiiiiiiiiiihef",
          "dehiiiiiiiiiiiiiiiiiihef",
          "deggggggggggggggggggggef",
          "deeeeeeeeeeeeeeeeeeeeeef",
          ".ffffffffffffffffffffff.",
          "..hhh..............hhh..",
        ],
      ],
    },
  },
};