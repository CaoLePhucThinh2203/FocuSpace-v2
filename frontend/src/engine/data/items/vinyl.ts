/** Hình "vinyl" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const vinyl: ItemArt = {
  type: "vinyl",
  palette: {
    ".": null,
    "a": "#c2c6de",
    "b": "#7c7a9e",
    "c": "#48446b",
    "d": "#272442",
    "e": "#141224",
    "f": "#e68c7c",
    "g": "#c74a4a",
    "h": "#c4895d",
    "i": "#966144",
    "j": "#6b4031",
    "k": "#422823",
    "l": "#231718",
    "m": "#f2d58a",
    "n": "#d9a452",
  },
  states: {
    default: {
      ticks: 0,
      frames: [
        [
          "......................abb.",
          ".........eeee.........bbc.",
          "....eeeeeddddeeeee..aa....",
          "..eeedccdddddddddeaa......",
          ".eeedcddffggggddaaeee.....",
          ".eeeddddggagggddcceee.....",
          "..eeeddddddddddccdee......",
          "hhhhheeeeeddddeeeeehhhhhhi",
          "iiiiiiiiiieeeeiiiiiiiiiiij",
          "ijjjjjjjjjjjjjjjjjjjjjjjjk",
          "ijkkkkkkjjjjjjjjjjjjmnnjjk",
          "ijjjijjjjjjjjjjjjjjjnknjjk",
          "ijjjjjjjjjjjijjjjjjjkkkjjk",
          "ijjjjjjjjjjjjjjjjjjjjjjjjk",
          "kkkkkkkkkkkkkkkkkkkkkkkkkl",
          ".llllllllllllllllllllllll.",
        ],
      ],
    },
  },
};