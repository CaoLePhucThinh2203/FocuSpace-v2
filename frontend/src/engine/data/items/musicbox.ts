/** Hình "musicbox" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

const NOTE_A_X = [7, 9, 11, 1, 3, 5];
const NOTE_B_X = [0, 2, 4, 6, 8, 10];

function noteRow(x: number, ch: string): string {
  return ".".repeat(x) + ch + ".".repeat(13 - x);
}

function makeMusicBoxFrame(on: boolean, idx: number): string[] {
  const top0 = on ? noteRow(NOTE_A_X[idx % 6], "a") : "..............";
  const top1 = on ? noteRow(NOTE_B_X[idx % 6], "b") : "..............";
  const crankUp = Math.floor(idx / 4) % 2 === 0;
  const r10 = on && crankUp ? "effffgccfffffb" : "effffgccfffffg";
  const r11 = on ? "efeeffffffffcc" : "efeeffffffffkk";
  const r12 = on && !crankUp ? "effffffffffffb" : "effffffffffffg";
  return [
    top0,
    top1,
    ".ddddddddddde.",
    ".eijjjjjjjjig.",
    ".eiiiiiiiiiig.",
    ".eiibcbbbciig.",
    ".eiiaaaaaaiig.",
    ".eggggggggggh.",
    "ddddddddddddef",
    "efffffbbfffffg",
    r10,
    r11,
    r12,
    "effffffffeffgg",
    "gggggggggggggh",
    ".hhhhhhhhhhhh.",
  ];
}

export const musicbox: ItemArt = {
  type: "musicbox",
  palette: {
    ".": null,
    "a": "#c2c6de",
    "b": "#f2d58a",
    "c": "#d9a452",
    "d": "#c4895d",
    "e": "#966144",
    "f": "#6b4031",
    "g": "#422823",
    "h": "#231718",
    "i": "#272442",
    "j": "#48446b",
    "k": "#7c7a9e",
  },
  states: {
    on: {
      ticks: 1,
      frames: Array.from({ length: 24 }, (_, idx) => makeMusicBoxFrame(true, idx)),
    },
    off: {
      ticks: 0,
      frames: [makeMusicBoxFrame(false, 0)],
    },
  },
};