/** Hình "diffuser" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const diffuser: ItemArt = {
  "type": "diffuser",
  "palette": {
    ".": null,
    "a": "#d0e9ff47",
    "b": "#d2ebff66",
    "c": "#d1ebff70",
    "d": "#d2ebff99",
    "e": "#6a5a98",
    "f": "#8a7ab8",
    "g": "#f2eeff",
    "h": "#d9d0ef",
    "i": "#5be3ff",
    "j": "#a79bd0",
    "k": "#d2ebff33",
    "l": "#d3ecff5c",
    "m": "#d3ecff85",
    "n": "#3a4a60"
  },
  "states": {
    "on": {
      "ticks": 1,
      "frames": [
        [
          ".......aa.....",
          "......b.......",
          "......cc......",
          "....b.........",
          ".....dd.......",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhiihhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ],
        [
          ".....kk.......",
          ".......ll.....",
          "....b.........",
          "......mm......",
          "..............",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhiihhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ],
        [
          ".....aa.......",
          "....b.........",
          ".......cc.....",
          "........b.....",
          "......dd......",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhiihhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ],
        [
          "......kk......",
          ".....ll.......",
          "........b.....",
          ".......mm.....",
          "..............",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhiihhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ],
        [
          "......aa......",
          "........b.....",
          ".....cc.......",
          "......b.......",
          ".......dd.....",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhiihhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ],
        [
          ".......kk.....",
          "......ll......",
          "......b.......",
          ".....mm.......",
          "..............",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhiihhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ]
      ]
    },
    "off": {
      "ticks": 0,
      "frames": [
        [
          "..............",
          "..............",
          "..............",
          "..............",
          "..............",
          "......ee......",
          "......ee......",
          "...ffffffff...",
          "...ffffffff...",
          "..gggggggggg..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhnnhhhh..",
          "..hhhhhhhhhh..",
          "..hhhhhhhhhh..",
          "..jjjjjjjjjj.."
        ]
      ]
    }
  }
};
