/** Hình "cat" vẽ bằng trang /dev/pixel. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const cat: ItemArt = {
  "type": "cat",
  "palette": {
    ".": null,
    "a": "#eda66c",
    "b": "#fff3df",
    "c": "#c4713f",
    "d": "#4a2c24",
    "e": "#f39a9a",
    "f": "#d08852",
    "g": "#c2c6de",
    "h": "#f2d58a",
    "i": "#fff3df",
    "j": "#4a2c24",
    "k": "#f5a98f",
    "l": "#f39a9a",
    "m": "#8a3a3a",
    "n": "#fff3df"
  },
  "variants": {
    "1": {
      "a": "#a3a4b8",
      "c": "#74758c",
      "f": "#85869c",
      "e": "#e09a9a",
      "l": "#e09a9a",
      "k": "#d89a92"
    },
    "2": {
      "a": "#efdcb8",
      "c": "#ccb088",
      "f": "#dcc49c",
      "e": "#f0a0a0",
      "l": "#f0a0a0",
      "k": "#f0b0a0"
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