/** Hình "cup" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cup: ItemArt = {
  type: "cup",
  palette: {
    ".": null,
    "a": "#fff4d678",
    "b": "#fff4d644",
    "c": "#fff4d6",
    "d": "#e8d8be",
    "e": "#b8a48c",
    "f": "#966144",
    "g": "#6b4031",
    "h": "#422823",
    "i": "#857363",
  },
  states: {
    default: {
      ticks: 8,
      frames: [
        [
          "....b.......",
          "....a.......",
          "...a...b....",
          "....b..a....",
          "......a.....",
          "......b.....",
          "..cddddde...",
          "..dhggffd...",
          "..ccddddeee.",
          "..dcdddde.d.",
          "..dcdddeeee.",
          "...cddde....",
          "cddeeeeiiie.",
          ".eeeiiiiii..",
        ],
        [
          "...b........",
          "....a..b....",
          "....a.a.....",
          "...b..a.....",
          ".....b......",
          "............",
          "..cddddde...",
          "..dhggffd...",
          "..ccddddeee.",
          "..dcdddde.d.",
          "..dcdddeeee.",
          "...cddde....",
          "cddeeeeiiie.",
          ".eeeiiiiii..",
        ],
      ],
    },
  },
};