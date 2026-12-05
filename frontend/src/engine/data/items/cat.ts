/** Hình "cat" vẽ bằng trang /dev/pixel. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cat: ItemArt = {
  "type": "cat",
  "palette": {
    ".": null,
    "a": "#db8948",
    "b": "#f2c48d",
    "c": "#7d382a",
    "d": "#422823",
    "e": "#f0907f",
    "f": "#b35c36",
    "g": "#c2c6de",
    "h": "#f2d58a",
    "i": "#fff4d6",
    "j": "#231718",
    "k": "#e68c7c",
    "l": "#f0907f",
    "m": "#722c0d",
    "n": "#c4895d"
  },
  "variants": {
    "1": {
      "a": "#8d8ea3",
      "b": "#c9cbd9",
      "c": "#3f3e59",
      "f": "#60617a",
      "m": "#545454",
      "e": "#c66d5d",
      "i": "#b9b4a6",
      "l": "#a4a5b0",
      "n": "#4a4b52"
    },
    "2": {
      "a": "#e8d4b0",
      "b": "#fff4d6",
      "c": "#8f6d52",
      "f": "#c4a37c",
      "e": "#e6998c",
      "l": "#e8a598",
      "m": "#6e4e3a",
      "n": "#7a5c45"
    }
  },
  "states": {
    "sleep": {
      "ticks": 12,
      "frames": [
        [
          "........................",
          "..d.....d...............",
          ".dad...dad.dddddd.......",
          ".dlad.dalddaaaaaadd.....",
          ".dlladallaaaacaacaadd...",
          "daaaaaaaaaacaacaacaaad..",
          "daaaaaaaaaaacaacaacaaad.",
          "daaaaaaaaaaacaacaacaaafd",
          "daaddaaddaaaaaaaaaaadffd",
          ".daaaeaaaaaaaaaaaaaddffd",
          "..daaaaaaaddddddddddffd.",
          "...ddddddddnnffffffffd..",
          "...........dddddddddd..."
        ],
        [
          "........................",
          "..d.....d...............",
          ".dad...dad.ddddddd......",
          ".dlad.dalddaaaaaaadd....",
          ".dlladallaaaacaacaaad...",
          "daaaaaaaaaacaacaacaaad..",
          "daaaaaaaaaaacaacaacaaad.",
          "daaaaaaaaaaacaacaacaaafd",
          "daaddaaddaaaaaaaaaaadafd",
          ".daaaeaaaaaaaaaaaaaadffd",
          "..daaaaaaaddddddddddffd.",
          "...ddddddddnnffffffffd..",
          "...........dddddddddd..."
        ]
      ]
    },
    "sleepZzz": {
      "ticks": 12,
      "frames": [
        [
          "...................gggg.",
          "..d.....d............g..",
          ".dad...dad.dddddd...g...",
          ".dlad.dalddaaaaaaddgggg.",
          ".dlladallaaaacaacaadd...",
          "daaaaaaaaaacaacaacaaad..",
          "daaaaaaaaaaacaacaacaaad.",
          "daaaaaaaaaaacaacaacaaafd",
          "daaddaaddaaaaaaaaaaadffd",
          ".daaaeaaaaaaaaaaaaaddffd",
          "..daaaaaaaddddddddddffd.",
          "...ddddddddnnffffffffd..",
          "...........dddddddddd..."
        ],
        [
          "...................gggg.",
          "..d.....d............g..",
          ".dad...dad.ddddddd..g...",
          ".dlad.dalddaaaaaaaddggg.",
          ".dlladallaaaacaacaaad...",
          "daaaaaaaaaacaacaacaaad..",
          "daaaaaaaaaaacaacaacaaad.",
          "daaaaaaaaaaacaacaacaaafd",
          "daaddaaddaaaaaaaaaaadafd",
          ".daaaeaaaaaaaaaaaaaadffd",
          "..daaaaaaaddddddddddffd.",
          "...ddddddddnnffffffffd..",
          "...........dddddddddd..."
        ]
      ]
    },
    "wakeHalf": {
      "ticks": 12,
      "frames": [
        [
          "........................",
          "..d.....d...............",
          ".dad...dad.dddddd.......",
          ".dlad.dalddaaaaaadd.....",
          ".dlladallaaaacaacaadd...",
          "daaaaaaaaaacaacaacaaad..",
          "daaaaaaaaaaacaacaacaaad.",
          "daaddaaddaaacaacaacaaafd",
          "daahhaahhaaaaaaaaaaadffd",
          ".daaaeaaaaaaaaaaaaaddffd",
          "..daaaaaaaddddddddddffd.",
          "...ddddddddnnffffffffd..",
          "...........dddddddddd..."
        ],
        [
          "........................",
          "..d.....d...............",
          ".dad...dad.ddddddd......",
          ".dlad.dalddaaaaaaadd....",
          ".dlladallaaaacaacaaad...",
          "daaaaaaaaaacaacaacaaad..",
          "daaaaaaaaaaacaacaacaaad.",
          "daaddaaddaaacaacaacaaafd",
          "daahhaahhaaaaaaaaaaadafd",
          ".daaaeaaaaaaaaaaaaaadffd",
          "..daaaaaaaddddddddddffd.",
          "...ddddddddnnffffffffd..",
          "...........dddddddddd..."
        ]
      ]
    },
    "wakeOpen": {
      "ticks": 12,
      "frames": [
        [
          "..d.....d...............",
          ".dad...dad..............",
          ".dlad.dald.dddddd.......",
          ".dlladallddaaaaaadd.....",
          ".daaaaaaaaaaacaacaadd...",
          "daaaaaaaaaacaacaacaaad..",
          "daaijaaijaaacaacaacaaad.",
          "daahjaahjaaacaacaacaaafd",
          ".daaaeaaaaaaaaaaaaaadffd",
          "..daaaaaaaaaaaaaaaaddffd",
          "...daaaaaaddddddddddffd.",
          "....dddddddnnffffffffd..",
          "...........dddddddddd..."
        ],
        [
          "..d.....d...............",
          ".dad...dad..............",
          ".dlad.dald.ddddddd......",
          ".dlladallddaaaaaaadd....",
          ".daaaaaaaaaaacaacaaad...",
          "daaaaaaaaaacaacaacaaad..",
          "daaijaaijaaacaacaacaaad.",
          "daahjaahjaaacaacaacaaafd",
          ".daaaeaaaaaaaaaaaaaadafd",
          "..daaaaaaaaaaaaaaaaadffd",
          "...daaaaaaddddddddddffd.",
          "....dddddddnnffffffffd..",
          "...........dddddddddd..."
        ]
      ]
    },
    "wakeMeow": {
      "ticks": 12,
      "frames": [
        [
          "..d.....d...............",
          ".dad...dad..............",
          ".dlad.dald.dddddd.......",
          ".dlladalladaaaaaadd.....",
          ".daaaaaaaaaaacaacaadd...",
          "daaaaaaaaaacaacaacaaad..",
          "daaijaaijaaacaacaacaaad.",
          "daahjaahjaaacaacaacaaafd",
          ".daaaeaaaaaaaaaaaaaadffd",
          "..daammaaaaaaaaaaaaddffd",
          "...daaaaaaddddddddddffd.",
          "....dddddddnnffffffffd..",
          "...........dddddddddd..."
        ],
        [
          "..d.....d...............",
          ".dad...dad..............",
          ".dlad.dald.ddddddd......",
          ".dlladalladaaaaaaadd....",
          ".daaaaaaaaaaacaacaaad...",
          "daaaaaaaaaacaacaacaaad..",
          "daaijaaijaaacaacaacaaad.",
          "daahjaahjaaacaacaacaaafd",
          ".daaaeaaaaaaaaaaaaaadafd",
          "..daammaaaaaaaaaaaaadffd",
          "...daaaaaaddddddddddffd.",
          "....dddddddnnffffffffd..",
          "...........dddddddddd..."
        ]
      ]
    }
  }
};