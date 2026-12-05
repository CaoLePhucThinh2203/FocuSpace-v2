import type { ItemArt } from "../data/types";

/**
 * Ánh sáng của đồ vật trên lớp sáng 160×90 (docs/ENGINE-REFACTOR.md, Bước 3). Nguồn sáng khai báo trong dữ liệu
 * đồ vật (`ItemArt.light`); engine vẽ 2 lượt: "hole" (destination-out, đục bóng tối) rồi "glow" (source-over, quầng màu).
 */
export interface LightSpot { x: number; y: number; r: number; color: string }
interface Placed { type: string; x: number; y: number }

/** Vị trí, bán kính, màu các vệt sáng của đồ vật đang đặt (theo thứ tự đồ vật). Hàm thuần. */
export function itemLights(items: Iterable<Placed>, arts: Record<string, ItemArt>, pass: "hole" | "glow", flick: number): LightSpot[] {
  const out: LightSpot[] = [];
  for (const it of items) {
    const L = arts[it.type]?.light;
    if (!L) continue;
    const k = L.flicker ? flick : 1, x = (it.x + L.x) / 2, y = (it.y + L.y) / 2;
    out.push(pass === "hole"
      ? { x, y, r: L.hole.r * k, color: `rgba(0,0,0,${L.hole.a})` }
      : { x, y, r: L.glow.r * k, color: `rgba(${L.glow.rgb},${L.glow.a * k})` });
  }
  return out;
}

/** Vẽ các vệt sáng tròn mờ dần ra mép; chế độ ghép (hole / glow) do engine đặt trước. */
export function paintSpots(c: CanvasRenderingContext2D, spots: LightSpot[]): void {
  for (const { x, y, r, color } of spots) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
