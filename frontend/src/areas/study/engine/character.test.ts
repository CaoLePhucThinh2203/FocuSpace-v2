import { describe, expect, it } from "vitest";
import { DEFAULT_HEAD } from "../../../engine/data/characters/head";
import type { ItemArt } from "../../../engine/data/types";
import { toSource } from "./pixelEdit";
import { CHARACTER_KEY, HEAD_SIZE, HEAD_STATES, headSource, isDefaultHead, loadHead, parseHeadFile, saveHead, validateHead } from "./character";

/** LocalStorage giả cho test. */
function memStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
    has: (k: string) => m.has(k),
  };
}

/** Đầu mặc định với ô (0, 0) của trạng thái "open" đổi thành ký tự `ch`. */
function edited(ch = "a"): ItemArt {
  const rows = DEFAULT_HEAD.states.open.frames[0].slice();
  rows[0] = ch + rows[0].slice(1);
  return { ...DEFAULT_HEAD, states: { ...DEFAULT_HEAD.states, open: { ...DEFAULT_HEAD.states.open, frames: [rows] } } };
}

describe("Nhân vật tự vẽ (FR-PAGE-09): đầu mặc định", () => {
  it("đúng 22×20, đủ 3 trạng thái mắt mở / chớp mắt / ngủ, hợp lệ", () => {
    expect(HEAD_SIZE).toEqual({ width: 22, height: 20 });
    expect(Object.keys(DEFAULT_HEAD.states)).toEqual([...HEAD_STATES]);
    expect(validateHead(DEFAULT_HEAD)).toEqual([]);
  });
});

describe("validateHead", () => {
  it("báo lỗi khi sai kích thước, thiếu trạng thái, sai loại, quá nhiều khung hoặc quá 16 màu", () => {
    const short = { ...DEFAULT_HEAD, states: { ...DEFAULT_HEAD.states, open: { ticks: 0, frames: [DEFAULT_HEAD.states.open.frames[0].slice(1)] } } };
    expect(validateHead(short).length).toBeGreaterThan(0);
    const two = { open: DEFAULT_HEAD.states.open, blink: DEFAULT_HEAD.states.blink };
    expect(validateHead({ ...DEFAULT_HEAD, states: two }).length).toBeGreaterThan(0);
    expect(validateHead({ ...DEFAULT_HEAD, type: "cat" }).length).toBeGreaterThan(0);
    const many = { ...DEFAULT_HEAD, states: { ...DEFAULT_HEAD.states, open: { ticks: 5, frames: Array(9).fill(DEFAULT_HEAD.states.open.frames[0]) } } };
    expect(validateHead(many).length).toBeGreaterThan(0);
    const chars = "abcdefghijklmnopq";   // 17 màu, mỗi màu tô một ô ở hàng đầu
    const palette: ItemArt["palette"] = { ".": null };
    [...chars].forEach((c, i) => { palette[c] = `#${(i * 15).toString(16).padStart(2, "0")}0000`; });
    const row0 = chars + ".".repeat(22 - chars.length);
    const colorful = { ...DEFAULT_HEAD, palette, states: { open: { ticks: 0, frames: [[row0, ...Array(19).fill(".".repeat(22))]] }, blink: DEFAULT_HEAD.states.blink, sleep: DEFAULT_HEAD.states.sleep } };
    expect(validateHead({ ...colorful, palette: { ...DEFAULT_HEAD.palette, ...palette } }).join(" ")).toMatch(/16 màu/);
    expect(validateHead(null).length).toBeGreaterThan(0);
    expect(validateHead({ type: "head", palette: {}, states: { open: { ticks: 0, frames: "x" } } }).length).toBeGreaterThan(0);
  });
});

describe("Xuất / nhập file .ts", () => {
  it("xuất rồi nhập lại được đúng hình", () => {
    const art = edited();
    const r = parseHeadFile(headSource(art));
    expect(r).toEqual({ art });
  });

  it("không chạy code trong file, chỉ đọc dữ liệu", () => {
    const g = globalThis as { __pwned?: boolean };
    const src = `export const head: ItemArt = (() => { globalThis.__pwned = true; return ${JSON.stringify(DEFAULT_HEAD)}; })();`;
    expect("errors" in parseHeadFile(src)).toBe(true);
    expect(g.__pwned).toBeUndefined();
  });

  it("từ chối file không phải nhân vật, file hỏng, file quá lớn", () => {
    expect("errors" in parseHeadFile("hello")).toBe(true);
    expect("errors" in parseHeadFile("export const head: ItemArt = {oops};")).toBe(true);
    const cat = toSource({ type: "cat", palette: { ".": null }, states: { sleep: { ticks: 0, frames: [["."]] } } });
    expect("errors" in parseHeadFile(cat)).toBe(true);
    expect("errors" in parseHeadFile(headSource(DEFAULT_HEAD) + " ".repeat(200_000))).toBe(true);
  });

  it("chỉ giữ type, palette, states (bỏ khoá lạ)", () => {
    const src = headSource({ ...DEFAULT_HEAD, light: { x: 0, y: 0, hole: { r: 1, a: 1 }, glow: { r: 1, rgb: "1,1,1", a: 1 } } } as ItemArt);
    const r = parseHeadFile(src);
    expect("art" in r && Object.keys(r.art)).toEqual(["type", "palette", "states"]);
  });
});

describe("Lưu trong trình duyệt", () => {
  it("chưa lưu, dữ liệu hỏng hoặc không hợp lệ → đầu mặc định", () => {
    expect(loadHead(memStore())).toBe(DEFAULT_HEAD);
    expect(loadHead(memStore({ [CHARACTER_KEY]: "{hỏng" }))).toBe(DEFAULT_HEAD);
    expect(loadHead(memStore({ [CHARACTER_KEY]: JSON.stringify({ ...DEFAULT_HEAD, type: "cat" }) }))).toBe(DEFAULT_HEAD);
  });

  it("lưu rồi đọc lại; lưu đầu mặc định thì xoá khoá", () => {
    const s = memStore();
    saveHead(s, edited());
    expect(loadHead(s)).toEqual(edited());
    expect(isDefaultHead(loadHead(s))).toBe(false);
    saveHead(s, structuredClone(DEFAULT_HEAD));
    expect(s.has(CHARACTER_KEY)).toBe(false);
    expect(isDefaultHead(loadHead(s))).toBe(true);
  });

  it("không ghi hình không hợp lệ", () => {
    const s = memStore();
    expect(() => saveHead(s, { ...DEFAULT_HEAD, type: "cat" })).toThrow();
    expect(s.has(CHARACTER_KEY)).toBe(false);
  });
});
