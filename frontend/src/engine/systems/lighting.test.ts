import { describe, expect, it } from "vitest";
import { ITEM_ART } from "../data/items";
import { LayerCache } from "../core/layerCache";
import { itemLights } from "./lighting";

describe("lighting — nguồn sáng đọc từ dữ liệu đồ vật", () => {
  const items = [{ type: "candle", x: 60, y: 140 }, { type: "books", x: 0, y: 0 }, { type: "candle", x: 250, y: 150 }];

  it("chỉ đồ có `light` mới sáng, toạ độ đổi sang lớp sáng 160×90, giữ thứ tự", () => {
    const h = itemLights(items, ITEM_ART, "hole", 1);
    expect(h.map(({ x, y }) => [x, y])).toEqual([[31.5, 70.5], [126.5, 75.5]]);
    expect(h[0]).toMatchObject({ r: 14, color: "rgba(0,0,0,0.85)" });
  });

  it("chập chờn nhân bán kính và độ đậm quầng, không đổi độ đục lỗ", () => {
    expect(itemLights(items, ITEM_ART, "hole", 0.9)[0]).toMatchObject({ r: 14 * 0.9, color: "rgba(0,0,0,0.85)" });
    expect(itemLights(items, ITEM_ART, "glow", 0.9)[0]).toMatchObject({ r: 11 * 0.9, color: `rgba(255,170,80,${0.24 * 0.9})` });
  });
});

describe("LayerCache — chỉ vẽ lại khi khoá đổi", () => {
  const fake = () => ({ width: 0, height: 0, getContext: () => ({ setTransform() {}, clearRect() {} }) }) as unknown as HTMLCanvasElement;

  it("cùng khoá không vẽ lại; khoá mới hoặc invalidate thì vẽ lại", () => {
    const L = new LayerCache(160, 90, fake);
    let n = 0;
    const draw = () => { n++; };
    L.get("a", draw); L.get("a", draw);
    expect(n).toBe(1);
    L.get("b", draw); expect(n).toBe(2);
    L.invalidate(); L.get("b", draw); expect(n).toBe(3);
    expect([L.canvas.width, L.canvas.height, L.redraws]).toEqual([160, 90, 3]);
  });
});
