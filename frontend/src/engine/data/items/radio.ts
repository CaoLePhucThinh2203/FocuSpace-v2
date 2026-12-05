/** Hình "radio" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

const DIAL_ON = ["hihhhh", "hhihhh", "hhhihh"];

function makeRadioFrame(on: boolean, vibe: boolean, dialPos: number): string[] {
  const grille = on && !vibe ? "gfefefefe" : "gfgfgfgfg";
  const dial = on ? DIAL_ON[dialPos] : "hhlhhh";
  const led = on ? "k" : "e";
  return [
    "................a...",
    "...............b....",
    ".cccccccccccccccccc.",
    `cdddddddddddddddd${led}ef`,
    `de${grille}e${dial}ef`,
    `de${grille}e${dial}ef`,
    `de${grille}eeeeeeeef`,
    `de${grille}eeijeijef`,
    `de${grille}eefgefgef`,
    "deeeeeeeeeeeeeeeeeef",
    ".ffffffffffffffffff.",
    "..gg............gg..",
  ];
}

export const radio: ItemArt = {
  type: "radio",
  palette: {
    ".": null,
    "a": "#c2c6de",
    "b": "#7c7a9e",
    "c": "#c4895d",
    "d": "#966144",
    "e": "#6b4031",
    "f": "#422823",
    "g": "#231718",
    "h": "#1e3b38",
    "i": "#f2d58a",
    "j": "#d9a452",
    "k": "#c74a4a",
    "l": "#48446b",
  },
  states: {
    on: {
      ticks: 1,
      frames: Array.from({ length: 12 }, (_, idx) =>
        makeRadioFrame(true, Math.floor(idx / 2) % 2 === 1, Math.floor(idx / 4))
      ),
    },
    off: {
      ticks: 0,
      frames: [makeRadioFrame(false, false, 0)],
    },
  },
};