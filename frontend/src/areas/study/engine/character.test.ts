import { describe, expect, it } from "vitest";
import { DEFAULT_CHARACTER } from "../../../engine/data/characters/defaultCharacter";
import { CHARACTER_PARTS, PART_NAMES, bedLengthOf, partGuides, roomToGrid, type CharacterPart, type CharacterSet } from "../../../engine/data/characters/layout";
import type { ItemArt } from "../../../engine/data/types";
import { toSource } from "./pixelEdit";
import {
  CHARACTER_KEY, MAX_CHARACTER_COLORS, characterSource, isDefaultCharacter, loadCharacter, parseCharacterCode, saveCharacter, validateCharacter, validatePart,
} from "./character";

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

/** Bộ nhân vật mặc định với ô (0, 0) khung đầu của hình `part` đổi thành ký tự `ch`. */
function edited(part: CharacterPart = "study", ch = "a"): CharacterSet {
  const art = DEFAULT_CHARACTER[part], name = Object.keys(art.states)[0], st = art.states[name];
  const rows = st.frames[0].slice();
  rows[0] = ch + rows[0].slice(1);
  return { ...DEFAULT_CHARACTER, [part]: { ...art, states: { ...art.states, [name]: { ...st, frames: [rows, ...st.frames.slice(1)] } } } };
}
const withState = (art: ItemArt, name: string, st: ItemArt["states"][string]): ItemArt => ({ ...art, states: { ...art.states, [name]: st } });

describe("Nhân vật mặc định (FR-PAGE-09, PRD v6.5)", () => {
  it("3 hình đúng cỡ: Phòng học 38×44, Sân vườn 38×68, Phòng ngủ 26×24; đủ trạng thái; hợp lệ", () => {
    expect(PART_NAMES).toEqual(["study", "garden", "bed"]);
    expect([CHARACTER_PARTS.study, CHARACTER_PARTS.garden, CHARACTER_PARTS.bed].map((p) => `${p.width}×${p.height}`)).toEqual(["38×44", "38×68", "26×24"]);
    expect(Object.keys(DEFAULT_CHARACTER.study.states)).toEqual(["open", "blink"]);
    expect(Object.keys(DEFAULT_CHARACTER.garden.states)).toEqual(["open", "blink"]);
    expect(Object.keys(DEFAULT_CHARACTER.bed.states)).toEqual(["sleep"]);
    expect(validateCharacter(DEFAULT_CHARACTER)).toEqual([]);
  });

  it("nhịp thở: 2 khung, mỗi khung 15 nhịp (1,5 giây) như code cũ", () => {
    for (const p of ["study", "garden"] as const) for (const st of Object.values(DEFAULT_CHARACTER[p].states)) {
      expect(st.frames.length).toBe(2);
      expect(st.ticks).toBe(15);
    }
  });
});

describe("validatePart", () => {
  const study = DEFAULT_CHARACTER.study;
  it("cho phép 1 khung đứng yên với ticks bất kỳ ≥ 0, tối đa 8 khung", () => {
    expect(validatePart("study", withState(study, "open", { ticks: 0, frames: [study.states.open.frames[0]] }))).toEqual([]);
    expect(validatePart("study", withState(study, "open", { ticks: 7, frames: [study.states.open.frames[0]] }))).toEqual([]);
    expect(validatePart("study", withState(study, "open", { ticks: 5, frames: Array(8).fill(study.states.open.frames[0]) }))).toEqual([]);
    expect(validatePart("study", withState(study, "open", { ticks: 5, frames: Array(9).fill(study.states.open.frames[0]) })).length).toBeGreaterThan(0);
    expect(validatePart("study", withState(study, "open", { ticks: 5, frames: [] })).length).toBeGreaterThan(0);
    expect(validatePart("study", withState(study, "open", { ticks: -1, frames: [study.states.open.frames[0]] })).length).toBeGreaterThan(0);
  });

  it("báo lỗi khi sai cỡ, thiếu / thừa trạng thái, sai loại, dữ liệu hỏng", () => {
    expect(validatePart("garden", study).length).toBeGreaterThan(0);                        // hình Phòng học bỏ vào Sân vườn
    expect(validatePart("study", { ...study, type: "character-garden" }).length).toBeGreaterThan(0);
    expect(validatePart("study", { ...study, states: { open: study.states.open } }).length).toBeGreaterThan(0);
    expect(validatePart("bed", withState(DEFAULT_CHARACTER.bed, "open", DEFAULT_CHARACTER.bed.states.sleep)).length).toBeGreaterThan(0);
    expect(validatePart("study", null).length).toBeGreaterThan(0);
    expect(validatePart("study", { type: "character-study", palette: {}, states: { open: { ticks: 0, frames: "x" } } }).length).toBeGreaterThan(0);
  });

  it(`tối đa ${MAX_CHARACTER_COLORS} màu`, () => {
    const bed = DEFAULT_CHARACTER.bed, chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, MAX_CHARACTER_COLORS + 1);
    const palette: ItemArt["palette"] = { ".": null };
    [...chars].forEach((c, i) => { palette[c] = `#${(i * 5).toString(16).padStart(2, "0")}0000`; });
    const rows = [chars.slice(0, 26), chars.slice(26).padEnd(26, "."), ...Array(22).fill(".".repeat(26))];
    expect(validatePart("bed", { ...bed, palette, states: { sleep: { ticks: 0, frames: [rows] } } }).join(" ")).toMatch(new RegExp(`${MAX_CHARACTER_COLORS} màu`));
  });

  it("validateCharacter ghi rõ lỗi ở phần nào", () => {
    expect(validateCharacter({ ...DEFAULT_CHARACTER, bed: DEFAULT_CHARACTER.study }).join(" ")).toMatch(/Phòng ngủ/);
    expect(validateCharacter({ study: DEFAULT_CHARACTER.study }).length).toBeGreaterThan(0);
    expect(validateCharacter("x").length).toBeGreaterThan(0);
  });
});

describe("Chép / dán code nhân vật", () => {
  it("xuất rồi nhập lại được đúng cả 3 hình", () => {
    const set = edited("garden");
    expect(parseCharacterCode(characterSource(set))).toEqual({ character: set });
  });

  it("không chạy code dán vào, chỉ đọc dữ liệu", () => {
    const g = globalThis as { __pwned?: boolean };
    const src = `export const character: CharacterSet = (() => { globalThis.__pwned = true; return ${JSON.stringify(DEFAULT_CHARACTER)}; })();`;
    expect("errors" in parseCharacterCode(src)).toBe(true);
    expect(g.__pwned).toBeUndefined();
  });

  it("từ chối code không phải nhân vật, code hỏng, code quá dài, code đầu cũ (một hình ItemArt)", () => {
    expect("errors" in parseCharacterCode("hello")).toBe(true);
    expect("errors" in parseCharacterCode("export const character: CharacterSet = {oops};")).toBe(true);
    expect("errors" in parseCharacterCode(toSource(DEFAULT_CHARACTER.bed))).toBe(true);
    expect("errors" in parseCharacterCode(characterSource(DEFAULT_CHARACTER) + " ".repeat(300_000))).toBe(true);
  });

  it("chỉ giữ type, palette, states của mỗi hình (bỏ khoá lạ)", () => {
    const study = { ...DEFAULT_CHARACTER.study, light: { x: 0, y: 0, hole: { r: 1, a: 1 }, glow: { r: 1, rgb: "1,1,1", a: 1 } } } as ItemArt;
    const r = parseCharacterCode(characterSource({ ...DEFAULT_CHARACTER, study }));
    expect("character" in r && Object.keys(r.character.study)).toEqual(["type", "palette", "states"]);
  });
});

describe("Lưu trong trình duyệt", () => {
  it("khoá focuspace.character.v2", () => { expect(CHARACTER_KEY).toBe("focuspace.character.v2"); });

  it("chưa lưu, dữ liệu hỏng hoặc không hợp lệ → nhân vật mặc định", () => {
    expect(loadCharacter(memStore())).toBe(DEFAULT_CHARACTER);
    expect(loadCharacter(memStore({ [CHARACTER_KEY]: "{hỏng" }))).toBe(DEFAULT_CHARACTER);
    expect(loadCharacter(memStore({ [CHARACTER_KEY]: JSON.stringify({ ...DEFAULT_CHARACTER, bed: null }) }))).toBe(DEFAULT_CHARACTER);
  });

  it("lưu rồi đọc lại; lưu bộ mặc định thì xoá khoá", () => {
    const s = memStore();
    saveCharacter(s, edited("bed"));
    expect(loadCharacter(s)).toEqual(edited("bed"));
    expect(isDefaultCharacter(loadCharacter(s))).toBe(false);
    saveCharacter(s, structuredClone(DEFAULT_CHARACTER));
    expect(s.has(CHARACTER_KEY)).toBe(false);
    expect(isDefaultCharacter(loadCharacter(s))).toBe(true);
  });

  it("không ghi bộ không hợp lệ", () => {
    const s = memStore();
    expect(() => saveCharacter(s, { ...DEFAULT_CHARACTER, study: DEFAULT_CHARACTER.bed })).toThrow();
    expect(s.has(CHARACTER_KEY)).toBe(false);
  });
});

describe("Mốc phòng trên lưới vẽ (Xưởng vẽ)", () => {
  it("Phòng học, Sân vườn: dời theo góc trên trái của hình", () => {
    expect(roomToGrid("study", 141, 71)).toEqual([0, 0]);
    expect(roomToGrid("garden", 160, 130)).toEqual([19, 45]);
    expect(partGuides("study").find((g) => g.label.startsWith("Mặt bàn"))).toEqual({ label: "Mặt bàn (hình vẽ đè lên bàn)", x: 0, y: 43, w: 38, h: 1 });
    expect(partGuides("garden").find((g) => g.label === "Ván xích đu")).toMatchObject({ x: 0, y: 45, w: 38, h: 4 });
  });

  it("Phòng ngủ: xoay ngược −90° (đỉnh lưới về đầu giường bên phải, cạnh dưới lưới về phía chăn)", () => {
    // Engine: translate(288, 89), rotate(+90°), hình 26×24 đặt ở (−13, −11). Ô (0, 0) phủ pixel phòng (298, 76).
    expect(roomToGrid("bed", 298, 76)).toEqual([0, 0]);
    expect(roomToGrid("bed", 275, 101)).toEqual([25, 23]);
    expect(roomToGrid("bed", 280, 76)[1]).toBeGreaterThan(roomToGrid("bed", 290, 76)[1]);   // càng xa đầu giường càng xuống dưới lưới
    // Mép chăn (x 278) là một hàng ngang ở nửa dưới lưới
    expect(partGuides("bed").find((g) => g.label === "Mép chăn")).toEqual({ label: "Mép chăn", x: 0, y: 20, w: 26, h: 1 });
  });
});

describe("Độ dài thân trên giường (AC-12.10, PRD v6.8)", () => {
  it("mặc định và nhân vật lưu trước v6.8 (không có bedLength) là Dài", () => {
    expect(bedLengthOf(DEFAULT_CHARACTER)).toBe("long");
    expect(bedLengthOf(loadCharacter(memStore({ [CHARACTER_KEY]: JSON.stringify(edited("bed")) })))).toBe("long");
  });

  it("chép / dán và lưu / đọc giữ đúng độ dài; Dài không ghi vào dữ liệu", () => {
    const short = { ...DEFAULT_CHARACTER, bedLength: "short" } as CharacterSet;
    expect(parseCharacterCode(characterSource(short))).toEqual({ character: short });
    const s = memStore();
    saveCharacter(s, { ...DEFAULT_CHARACTER, bedLength: "medium" });
    expect(bedLengthOf(loadCharacter(s))).toBe("medium");
    expect(isDefaultCharacter(short)).toBe(false);
    expect(isDefaultCharacter({ ...DEFAULT_CHARACTER, bedLength: "long" })).toBe(true);
    expect(characterSource({ ...DEFAULT_CHARACTER, bedLength: "long" })).toBe(characterSource(DEFAULT_CHARACTER));
  });

  it("từ chối độ dài lạ", () => {
    expect(validateCharacter({ ...DEFAULT_CHARACTER, bedLength: "huge" }).join(" ")).toMatch(/Độ dài thân/);
  });
});
