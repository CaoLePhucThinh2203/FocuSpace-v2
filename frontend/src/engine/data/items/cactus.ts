/** Hình "cactus" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cactus: ItemArt = {
  type: "cactus",
  palette: {
    ".": null,
    "a": "#f2b5a8",
    "b": "#e68c7c",
    "c": "#8cc26e",
    "d": "#52945c",
    "e": "#2f634d",
    "f": "#1e3b38",
    "g": "#c4895d",
    "h": "#b85d43",
    "i": "#7d382a",
    "j": "#422823",
  },
  states: {
    default: {
      ticks: 0,
      frames: [
        [
          "....ab....",
          "...cdde...",
          "...cdde...",
          ".c.cdde...",
          ".dcdde..d.",
          ".eedde.de.",
          "...cddeee.",
          "...cdde...",
          "...dfef...",
          ".ggghhhii.",
          "..ijjjji..",
          "..ghhhii..",
          "..ghhiii..",
          "...ijji...",
        ],
      ],
    },
  },
};
