/** Hình "books" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const books: ItemArt = {
  type: "books",
  palette: {
    ".": null,
    "a": "#f2d58a",
    "b": "#d9a452",
    "c": "#966144",
    "d": "#e68c7c",
    "e": "#c74a4a",
    "f": "#7a292f",
    "g": "#6aa0c7",
    "h": "#4a7da8",
    "i": "#274166",
    "j": "#e8d8be",
    "k": "#b8a48c",
    "l": "#422823",
  },
  states: {
    default: {
      ticks: 0,
      frames: [
        [
          "..aaaaabbbbc..",
          "..bbajjjjjjbc.",
          "..cccbbbbbbcc.",
          ".ddeeffffffed.",
          ".ejjjjjjfaafe.",
          ".efkkkkkfffff.",
          "ggghhhiiiiihhg",
          "hhaahjjjjjjjhi",
          "hiiihkkkkkkkhi",
          "liiiiiiiiiiiil",
        ],
      ],
    },
  },
};
