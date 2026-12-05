/** Hình "cat" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cat: ItemArt = {
  "type": "cat",
  "palette": {
    ".": null,
    "a": "#e08a3c",
    "b": "#f2b27a",
    "c": "#b8642a",
    "d": "#5a2e14",
    "e": "#e89a8a",
    "f": "#c9742f",
    "g": "#cfe3ff",
    "h": "#e8d24a",
    "i": "#fff6c8",
    "j": "#2a1a0a"
  },
  "variants": {
    "1": {
      "a": "#9a98a6",
      "b": "#d2d0da",
      "c": "#6a6878",
      "f": "#7e7c8c"
    },
    "2": {
      "a": "#e9d7b6",
      "b": "#f8ecd8",
      "c": "#c6a77c",
      "f": "#d3bd98"
    }
  },
  "states": {
    "sleep": {
      "ticks": 12,
      "frames": [
        [
          "........................",
          "........................",
          "..a.....a...............",
          "..aa...aa..aaaaa........",
          "..baaaaabaacaacaacaa....",
          "..aaaaaaaaacaacaacaaaa..",
          ".aaaaaaaaaacaacaacaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaaaa.",
          ".aaddaaddaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ],
        [
          "........................",
          "........................",
          "..a.....a...............",
          "..aa...aaaaaaaaaaaa.....",
          "..baaaaabaacaacaacaaa...",
          "..aaaaaaaaacaacaacaaaa..",
          ".aaaaaaaaaacaacaacaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaaaa.",
          ".aaddaaddaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ]
      ]
    },
    "sleepZzz": {
      "ticks": 12,
      "frames": [
        [
          "....................ggg.",
          ".....................g..",
          "..a.....a...........ggg.",
          "..aa...aa..aaaaa........",
          "..baaaaabaacaacaacaa....",
          "..aaaaaaaaacaacaacaaaa..",
          ".aaaaaaaaaacaacaacaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaaaa.",
          ".aaddaaddaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ],
        [
          "....................ggg.",
          ".....................g..",
          "..a.....a...........ggg.",
          "..aa...aaaaaaaaaaaa.....",
          "..baaaaabaacaacaacaaa...",
          "..aaaaaaaaacaacaacaaaa..",
          ".aaaaaaaaaacaacaacaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaaaa.",
          ".aaddaaddaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ]
      ]
    },
    "wakeHalf": {
      "ticks": 12,
      "frames": [
        [
          "........................",
          "........................",
          "..a.....a...............",
          "..aa...aa..aaaaa........",
          "..baaaaabaacaacaacaa....",
          "..aaaaaaaaacaacaacaaaa..",
          ".aaaaaaaaaacaacaacaaaaa.",
          ".aaddaaddaaaaaaaaaaaaaa.",
          ".aahhaahhaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ],
        [
          "........................",
          "........................",
          "..a.....a...............",
          "..aa...aaaaaaaaaaaa.....",
          "..baaaaabaacaacaacaaa...",
          "..aaaaaaaaacaacaacaaaa..",
          ".aaaaaaaaaacaacaacaaaaa.",
          ".aaddaaddaaaaaaaaaaaaaa.",
          ".aahhaahhaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ]
      ]
    },
    "wakeOpen": {
      "ticks": 12,
      "frames": [
        [
          "..a.....a...............",
          "..a.....a...............",
          "..aa...aa...............",
          "..baaaaab..aaaaa........",
          "..aaaaaaaaacaacaacaa....",
          ".aaaaaaaaaacaacaacaaaa..",
          ".aaijaaijaacaacaacaaaaa.",
          ".aahjaahjaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaaa.",
          ".....aaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ],
        [
          "..a.....a...............",
          "..a.....a...............",
          "..aa...aa...............",
          "..baaaaabaaaaaaaaaa.....",
          "..aaaaaaaaacaacaacaaa...",
          ".aaaaaaaaaacaacaacaaaa..",
          ".aaijaaijaacaacaacaaaaa.",
          ".aahjaahjaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...aaaaaaaaaaaaaaaaaaaa.",
          ".....aaaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ]
      ]
    },
    "wakeMeow": {
      "ticks": 12,
      "frames": [
        [
          "..a.....a...............",
          "..a.....a...............",
          "..aa...aa...............",
          "..baaaaab..aaaaa........",
          "..aaaaaaaaacaacaacaa....",
          ".aaaaaaaaaacaacaacaaaa..",
          ".aaijaaijaacaacaacaaaaa.",
          ".aahjaahjaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...adddaaaaaaaaaaaaaaaa.",
          "....dedaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ],
        [
          "..a.....a...............",
          "..a.....a...............",
          "..aa...aa...............",
          "..baaaaabaaaaaaaaaa.....",
          "..aaaaaaaaacaacaacaaa...",
          ".aaaaaaaaaacaacaacaaaa..",
          ".aaijaaijaacaacaacaaaaa.",
          ".aahjaahjaaaaaaaaaaaaaa.",
          "..aaaeaaaaaaaaaaaaaaaaa.",
          "...adddaaaaaaaaaaaaaaaa.",
          "....dedaaaaaaaaaaaaaaa..",
          ".....fffffffffffffffff..",
          "......ffffffffffffffff.."
        ]
      ]
    }
  }
};
