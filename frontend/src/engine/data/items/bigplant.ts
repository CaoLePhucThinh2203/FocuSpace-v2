/** Hình "bigplant" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const bigplant: ItemArt = {
  "type": "bigplant",
  "palette": {
    ".": null,
    "a": "#5aa670",
    "b": "#3f8a5a",
    "c": "#2f6a4a",
    "d": "#2a5a3a",
    "e": "#b06c46",
    "f": "#9a5a3a",
    "g": "#7a4228",
    "h": "#00000040"
  },
  "states": {
    "default": {
      "ticks": 0,
      "frames": [
        [
          "..........aaaa..........",
          ".........aaaaaa.........",
          "........aaaaaaaa........",
          "........aaaaaaaa........",
          "........aaaaaaaa........",
          ".......aaaaaaaaaabbb....",
          "....bbbaaaaaaaaaabbbb...",
          "...bbbbaaaaaaaaaabbbbb..",
          "..bbbbbaaaaaaaaaabbbbbb.",
          ".bbbbbbaaaaaaaaaabbbbbb.",
          ".bbbbbbaaaaaaaaaabbbbbbb",
          "bbbbbbbbaaaaaaaabbbbbbbb",
          "bbbbbbbbaaaaaaaabbbbbbbb",
          "bbbbbbbbaaaaaaaabbbbbbbb",
          "bbbbbbbbbaaaaaabbbbbbbbb",
          "bbbbbbbbbbaaaabbbbbbbbbb",
          "bbbbbbbbbbbbbbbbbbbbbbbb",
          "bbbbbbbbbbbbbbbbbbccccbb",
          "bbbbbbbbbbbbcbbbbcccccc.",
          "bbbbbbbbbbbccbbbcccccccc",
          "bbbbbbbbbbbcccbccccccccc",
          "bbbbbbbbbbcddccccccccccc",
          "bbbbbbbbbccddccccccccccc",
          "bbbbbbbbbccddccccccccccc",
          "bbbbbbbbbccddccccccccccc",
          "bbbbbbbbbccddccccccccccc",
          "bbbbbbbbcccddccccccccccc",
          ".bbbbbbccccddcccccccccc.",
          "..bbbb..cccddccc..cccc..",
          "..........cddc..........",
          "...........dd...........",
          "...eeeeeeeeeeeeeeeeee...",
          "...eeeeeeeeeeeeeeeeee...",
          "...eeeeeeeeeeeeeeeeee...",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          ".....eeeffffffffggg.....",
          "..hhheeeffffffffggghhh..",
          "hhhhheeeffffffffggghhhhh",
          "hhhhhhhhhhhhhhhhhhhhhhhh",
          "..hhhhhhhhhhhhhhhhhhhh..",
          "........................"
        ]
      ]
    }
  }
};
