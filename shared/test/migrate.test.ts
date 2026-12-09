import { describe, expect, it } from "vitest";
import { RoomStateSchema } from "../src/roomState";
import { flatToV4, v4ToFlat } from "../src/migrate";
import { MAX_ITEMS_PER_ROOM } from "../src/constants";

/** L4 — Tuấn Lộc: dữ liệu prototype (dạng phẳng ver 3) ↔ RoomState v4. */
const flat = {
  room: "study", lastIndoor: "study", weather: "rain", curtain: "open", windowOn: true, windowVol: 0.6,
  fireOn: true, fireVol: 0.5, fireSide: "right", rug: 0, studyRug: 1, lampOn: true, masterOn: true, masterVol: 0.8,
  headphone: { on: false, vol: 0.6, track: 0 }, out: { scene: "forest", on: true, vol: 0.6 },
  items: [{ id: "a1", type: "lamp", x: 124, y: 91, on: true, vol: 0, track: 0 }],
  bed: { weather: "stars", curtain: "open", windowOn: true, windowVol: 0.5, lampOn: true, clock: { on: false, vol: 0.4 },
    items: [{ id: "b1", type: "radio", x: 284, y: 134, on: false, vol: 0.5, track: 0 }] },
};

describe("migrate (L4)", () => {
  it("dữ liệu prototype chuyển sang v4 hợp lệ", () => {
    expect(RoomStateSchema.safeParse(flatToV4(flat)).success).toBe(true);
  });
  it("chuyển đi rồi chuyển về giữ nguyên đồ vật", () => {
    const back = v4ToFlat(flatToV4(flat));
    expect(back.items[0].type).toBe("lamp");
    expect(back.bed.items[0].type).toBe("radio");
  });
  it("giữ màu lông mèo khi chuyển đổi", () => {
    const f = { ...flat, bed: { ...flat.bed, items: [{ id: "m1", type: "cat", x: 206, y: 79, on: true, vol: 0.5, track: 0, coat: 2 }] } };
    const v = flatToV4(f);
    expect(v.bed.items[0].coat).toBe(2);
    expect(v4ToFlat(v).bed.items[0].coat).toBe(2);
  });
  it("bản lưu rỗng chuyển sang v4 hợp lệ với giá trị mặc định", () => {
    const v = flatToV4({});
    expect(RoomStateSchema.safeParse(v).success).toBe(true);
    expect(v.room).toBe("study");
    expect(v.study.weather).toBe("rain");
  });
  it("quá 25 đồ mỗi phòng thì cắt bớt, vẫn hợp lệ để đồng bộ (BR-06)", () => {
    const many = (type: string, n: number) => Array.from({ length: n }, (_, k) => ({ id: `${type}${k}`, type, x: 10, y: 100, on: true, vol: 0.5, track: 0 }));
    const v = flatToV4({ ...flat, items: many("plant", 40), bed: { ...flat.bed, items: many("radio", 30) } });
    expect(v.study.items).toHaveLength(MAX_ITEMS_PER_ROOM);
    expect(v.bed.items).toHaveLength(MAX_ITEMS_PER_ROOM);
    expect(RoomStateSchema.safeParse(v).success).toBe(true);
  });
  // Đọc LocalStorage hỏng và đổi "ngăn" (shelf, slot) cũ thành đồ vật nằm ở engine: frontend/src/engine/core/state.test.ts
});
