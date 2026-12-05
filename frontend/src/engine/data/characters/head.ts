/** Đầu nhân vật mặc định (22×20, không gồm tai nghe), chuyển nguyên từ hình vẽ bằng code cũ. Người dùng vẽ lại ở trang Xưởng vẽ (/studio); file xuất ra có cùng định dạng. */
import type { ItemArt } from "../types";

export const DEFAULT_HEAD: ItemArt = {
  "type": "head",
  "palette": {
    ".": null,
    "a": "#3a2418",
    "b": "#f0c39b",
    "c": "#2a1a14",
    "d": "#7a5a4a",
    "e": "#e8968a",
    "f": "#b0705a"
  },
  "states": {
    "open": {
      "ticks": 0,
      "frames": [
        [
          "..aaaaaaaaaaaaaaaaaa..",
          "..aaaaaaaaaaaaaaaaaa..",
          "..aaaaaaaaaaaaaaaaaa..",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaabaaabbaababaabaa.",
          ".aababababbabbababbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbcdcbbbbcdcbbbaa.",
          ".aabbbcccbbbbcccbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          "..bbeebbbbbbbbbbeebb..",
          "..bbbbbbbbffbbbbbbbb..",
          "..bbbbbbbbbbbbbbbbbb..",
          "...bbbbbbbbbbbbbbbb...",
          "...bbbbbbbbbbbbbbbb...",
          "......................",
          "......................"
        ]
      ]
    },
    "blink": {
      "ticks": 0,
      "frames": [
        [
          "..aaaaaaaaaaaaaaaaaa..",
          "..aaaaaaaaaaaaaaaaaa..",
          "..aaaaaaaaaaaaaaaaaa..",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaabaaabbaababaabaa.",
          ".aababababbabbababbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbcccbbbbcccbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          "..bbeebbbbbbbbbbeebb..",
          "..bbbbbbbbffbbbbbbbb..",
          "..bbbbbbbbbbbbbbbbbb..",
          "...bbbbbbbbbbbbbbbb...",
          "...bbbbbbbbbbbbbbbb...",
          "......................",
          "......................"
        ]
      ]
    },
    "sleep": {
      "ticks": 0,
      "frames": [
        [
          "..aaaaaaaaaaaaaaaaaa..",
          "..aaaaaaaaaaaaaaaaaa..",
          "..aaaaaaaaaaaaaaaaaa..",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaaaaaaaaaaaaaaaaaa.",
          ".aaaabaaabbaababaabaa.",
          ".aababababbabbababbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          ".aabbbcccbbbbcccbbbaa.",
          ".aabbbbbbbbbbbbbbbbaa.",
          "..bbeebbbbbbbbbbeebb..",
          "..bbbbbbbbffbbbbbbbb..",
          "..bbbbbbbbbbbbbbbbbb..",
          "...bbbbbbbbbbbbbbbb...",
          "...bbbbbbbbbbbbbbbb...",
          "......................",
          "......................"
        ]
      ]
    }
  }
};
