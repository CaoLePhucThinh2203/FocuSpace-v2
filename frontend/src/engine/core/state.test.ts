import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_ITEMS_PER_ROOM } from "@focuspace/shared";
import { SHELF_SLOTS, STORAGE_KEY, TYPES } from "./config";
import { loadState } from "./state";

/** Đọc trạng thái Căn phòng từ LocalStorage "focuspace.room.v4": bản lưu rỗng, hỏng, bản cũ có "ngăn", quá 25 đồ (BR-06). */
let store: Record<string, string> = {};
beforeEach(() => {
  store = {};
  vi.stubGlobal("localStorage", { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; }, removeItem: (k: string) => { delete store[k]; } });
});
afterEach(() => vi.unstubAllGlobals());
const save = (v: unknown) => { store[STORAGE_KEY] = typeof v === "string" ? v : JSON.stringify(v); };
const types = (items: { type: string }[]) => items.map((i) => i.type).sort();

describe("loadState", () => {
  it("LocalStorage rỗng hoặc JSON hỏng trả trạng thái mặc định", () => {
    const d = loadState();
    expect(d.room).toBe("study");
    expect(types(d.items)).toEqual(["bigplant", "cup", "lamp"]);
    expect(types(d.bed.items)).toEqual(["cat", "diffuser", "radio"]);
    for (const broken of ["{không phải json", "null", "42"]) {
      save(broken);
      const s = loadState();
      expect(s.room, broken).toBe("study");
      expect(types(s.items), broken).toEqual(types(d.items));
    }
  });

  it("bản cũ có “ngăn” (shelf, slot) đổi thành đồ vật trên giá", () => {
    save({ ver: 3, items: [{ type: "lamp", x: 124, y: 70 }, { type: "cup", x: 186, y: 80 }], shelf: ["plant", null, "books"],
      bed: { items: [{ id: "r1", type: "radio", slot: "s0" }], shelf: [null, "clock"] } });
    const s = loadState();
    const plant = s.items.find((i) => i.type === "plant")!, books = s.items.find((i) => i.type === "books")!;
    expect(plant.x + TYPES.plant.w / 2).toBe(SHELF_SLOTS[0].cx);
    expect(plant.y + TYPES.plant.h).toBe(SHELF_SLOTS[0].bottom);
    expect(books.y + TYPES.books.h).toBe(SHELF_SLOTS[2].bottom);
    expect(types(s.bed.items)).toEqual(["clock", "radio"]);
    expect(Number.isFinite(s.bed.items[0].x)).toBe(true);   // đồ trong "ngăn" s0 có toạ độ thật
  });

  it("quá 25 đồ thì cắt bớt (bản lưu cũ, thời giới hạn 40 đồ)", () => {
    const many = (type: string, n: number) => Array.from({ length: n }, (_, k) => ({ id: `${type}${k}`, type, x: 10 + k, y: 100 }));
    save({ ver: 3, items: [{ type: "lamp", x: 124, y: 70 }, { type: "cup", x: 186, y: 80 }, ...many("plant", 38)], bed: { items: many("radio", 40) } });
    const s = loadState();
    expect(s.items).toHaveLength(MAX_ITEMS_PER_ROOM);
    expect(types(s.items)).toContain("lamp");   // đồ lưu trước giữ lại, phần thừa ở cuối bị cắt
    expect(s.bed.items).toHaveLength(MAX_ITEMS_PER_ROOM);
  });
});
