/** Hình "tv" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

export const tv: ItemArt = {
  "type": "tv",
  "palette": {
    ".": null,
    "a": "#9a9a9a",
    "b": "#6a6a6a",
    "c": "#3a3a3a",
    "d": "#8f5f38",
    "e": "#6b4226",
    "f": "#1a120c",
    "g": "#d9b26a",
    "h": "#6b4a1a",
    "i": "#b08a4a",
    "j": "#4a2c18",
    "k": "#3a2216",
    "l": "#1f2a26",
    "m": "#3d4d47"
  },
  "states": {
    "on": {
      "ticks": 0,
      "frames": [
        [
          ".........a.......a........",
          "..........b.....b.........",
          "..........b.....b.........",
          "...........b...b..........",
          "...........b...b..........",
          "............ccc...........",
          "dddddddddddddddddddddddddd",
          "eeeeeeeeeeeeeeeeeeeeeeeeee",
          "eefffffffffffffffffeeeeeee",
          "eefffffffffffffffffeegggee",
          "eefffffffffffffffffeeghgee",
          "eefffffffffffffffffeegggee",
          "eefffffffffffffffffeeeeeee",
          "eefffffffffffffffffeeeeeee",
          "eefffffffffffffffffeeiiiee",
          "eefffffffffffffffffeeiiiee",
          "eefffffffffffffffffeeiiiee",
          "eefffffffffffffffffeeeeeee",
          "eefffffffffffffffffejjjjje",
          "eefffffffffffffffffeeeeeee",
          "eefffffffffffffffffejjjjje",
          "eefffffffffffffffffeeeeeee",
          "eeeeeeeeeeeeeeeeeeeeeeeeee",
          "jjjjjjjjjjjjjjjjjjjjjjjjjj",
          "...kk................kk...",
          "...kk................kk..."
        ]
      ]
    },
    "off": {
      "ticks": 0,
      "frames": [
        [
          ".........a.......a........",
          "..........b.....b.........",
          "..........b.....b.........",
          "...........b...b..........",
          "...........b...b..........",
          "............ccc...........",
          "dddddddddddddddddddddddddd",
          "eeeeeeeeeeeeeeeeeeeeeeeeee",
          "eefffffffffffffffffeeeeeee",
          "eeflllllllllllllllfeegggee",
          "eeflmmllllllllllllfeeghgee",
          "eeflmlllllllllllllfeegggee",
          "eeflllllllllllllllfeeeeeee",
          "eeflllllllllllllllfeeeeeee",
          "eeflllllllllllllllfeeiiiee",
          "eeflllllllllllllllfeeiiiee",
          "eeflllllllllllllllfeeiiiee",
          "eeflllllllllllllllfeeeeeee",
          "eeflllllllllllllllfejjjjje",
          "eeflllllllllllllllfeeeeeee",
          "eeflllllllllllllllfejjjjje",
          "eefffffffffffffffffeeeeeee",
          "eeeeeeeeeeeeeeeeeeeeeeeeee",
          "jjjjjjjjjjjjjjjjjjjjjjjjjj",
          "...kk................kk...",
          "...kk................kk..."
        ]
      ]
    }
  }
};
