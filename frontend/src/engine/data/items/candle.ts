/** Hình "candle" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const candle: ItemArt = {
  type: "candle",
  palette: {
    ".": null,
    "a": "#d45b3b",
    "b": "#e88743",
    "c": "#f5b856",
    "d": "#fff4d6",
    "e": "#422823",
    "f": "#f2d58a",
    "g": "#e8d8be",
    "h": "#b8a48c",
  },
  states: {
    lit: {
      ticks: 2,
      frames: [
        [
          "..ab..",
          "..dc..",
          "..dc..",
          "..e...",
          ".dfgh.",
          ".dfgh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".ghhh.",
        ],
        [
          "......",
          "..ab..",
          "..cd..",
          "..e...",
          ".dfgh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".dggh.",
          ".ghhh.",
        ],
      ],
    },
  },
  light: {
    x: 3,
    y: 1,
    hole: {
      r: 14,
      a: 0.85,
    },
    glow: {
      r: 11,
      rgb: "255,170,80",
      a: 0.24,
    },
    flicker: true,
  },
};