/** Hình "plant" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const plant: ItemArt = {
  type: "plant",
  palette: {
    ".": null,
    "a": "#8cc26e",
    "b": "#52945c",
    "c": "#2f634d",
    "d": "#1e3b38",
    "e": "#c4895d",
    "f": "#b85d43",
    "g": "#7d382a",
    "h": "#422823",
  },
  states: {
    default: {
      ticks: 0,
      frames: [
        [
          "....aaa.....",
          "...aabba....",
          "..aabbbbc...",
          ".aa.bccb.aa.",
          ".abb.cd.abb.",
          "..bbcddbcbc.",
          ".abbbccbbcc.",
          "..cccdcccc..",
          ".....cd.....",
          "....chhc....",
          ".eeefffffgg.",
          ".effffffffg.",
          "..ghhhhhhg..",
          "..effggggg..",
          "...ffgggg...",
          "...ghhhhg...",
        ],
      ],
    },
  },
};