/** Hình "diffuser" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu. */
import type { ItemArt } from "../types";

const BODY_ON = [
  ".....deef.....",
  "....ddeeff....",
  "...ddeeeeff...",
  "..dddeeeefff..",
  "..ddeeeeefff..",
  "..deeeeeefff..",
  "..efffffffff..",
  "..gghhhiiijj..",
  "..ghhilmiijj..",
  "..hiiiiijjjk..",
  "...jjjjjjkk...",
];

const BODY_OFF = [
  ".....deef.....",
  "....ddeeff....",
  "...ddeeeeff...",
  "..dddeeeefff..",
  "..ddeeeeefff..",
  "..deeeeeefff..",
  "..efffffffff..",
  "..gghhhiiijj..",
  "..ghhijjiijj..",
  "..hiiiiijjjk..",
  "...jjjjjjkk...",
];

const MIST_FRAMES = [
  [".......bb.....", "......a.......", "......aa......", "....b.........", ".....aa......."],
  [".....cc.......", ".......bb.....", "....b.........", "......aa......", ".............."],
  [".....bb.......", "....b.........", ".......aa.....", "........b.....", "......aa......"],
  ["......cc......", ".....bb.......", "........b.....", ".......aa.....", ".............."],
  ["......bb......", "........b.....", ".....aa.......", "......b.......", ".......aa....."],
  [".......cc.....", "......bb......", "......b.......", ".....aa.......", ".............."],
];

export const diffuser: ItemArt = {
  type: "diffuser",
  palette: {
    ".": null,
    "a": "#fff4d68c",
    "b": "#fff4d655",
    "c": "#fff4d62e",
    "d": "#fff4d6",
    "e": "#e8d8be",
    "f": "#b8a48c",
    "g": "#c4895d",
    "h": "#966144",
    "i": "#6b4031",
    "j": "#422823",
    "k": "#231718",
    "l": "#f2d58a",
    "m": "#d9a452",
  },
  states: {
    on: {
      ticks: 1,
      frames: MIST_FRAMES.map((mist) => [...mist, ...BODY_ON]),
    },
    off: {
      ticks: 0,
      frames: [
        [
          "..............",
          "..............",
          "..............",
          "..............",
          "..............",
          ...BODY_OFF,
        ],
      ],
    },
  },
};