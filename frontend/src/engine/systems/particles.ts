/**
 * Hạt chuyển động của Căn phòng: mưa và giọt nước trên kính (Phòng học), sao / mưa / tuyết ngoài cửa sổ Phòng ngủ,
 * lá rơi và tuyết rơi (Sân vườn), khói ống khói. Chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e) (Bước 4e).
 * Vị trí ban đầu lấy từ Math.random theo đúng thứ tự cũ (ảnh mẫu dùng Math.random gieo hạt), nên phải tạo một lần bằng createParticles().
 */
import { R, disc, type Ctx } from "../core/pixel";
import { W, H } from "../core/config";
import { BW } from "../data/rooms/bed";

export function createParticles() {
  const drops = Array.from({ length: 90 }, () => ({ x: Math.random() * 72, y: Math.random() * 52, s: 3 + Math.random() * 3 }));
  const glass = Array.from({ length: 10 }, () => ({ x: Math.random() * 70, y: Math.random() * 50 }));
  const bedStars = Array.from({ length: 20 }, () => ({ x: Math.random() * BW.gw, y: Math.random() * 32, p: Math.random() * 8 }));
  const bedDrops = Array.from({ length: 40 }, () => ({ x: Math.random() * BW.gw, y: Math.random() * BW.gh, s: 2 + Math.random() * 2 }));
  const bedFlakes = Array.from({ length: 40 }, () => ({ x: Math.random() * BW.gw, y: Math.random() * BW.gh, s: 0.4 + Math.random() * 0.6 }));
  const leaves = Array.from({ length: 9 }, (_, i) => ({ x: 104 + Math.random() * 112, y: 40 + Math.random() * 100, s: 0.3 + Math.random() * 0.4, p: Math.random() * 6, c: ["#7cc468", "#a9d65a", "#e0c24a"][i % 3] }));
  const flakes = Array.from({ length: 80 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.4 + Math.random() * 0.8, big: Math.random() < 0.25 }));
  return { drops, glass, bedStars, bedDrops, bedFlakes, leaves, flakes };
}
export type Particles = ReturnType<typeof createParticles>;

/** Mưa ngoài cửa sổ Phòng học + giọt nước chảy trên kính (ô kính gx, gy, gw, gh) */
export function stepWindowRain(c: Ctx, P: Particles, gx: number, gy: number, gw: number, gh: number, heavy: boolean): void {
  const n = heavy ? 90 : 50, col = heavy ? "#8ea4c9" : "#93a9cc";
  for (let i = 0; i < n; i++) {
    const d = P.drops[i]; d.y += d.s * (heavy ? 1.6 : 1.1); d.x += heavy ? 1.2 : 0.3;
    if (d.y > gh) { d.y = -4; d.x = Math.random() * gw; }
    if (d.x > gw) d.x -= gw;
    R(c, gx + d.x, gy + d.y, 1, heavy ? 4 : 3, col);
  }
  P.glass.forEach(g => { g.y += 0.15; if (g.y > gh) { g.y = 0; g.x = Math.random() * 70; } R(c, gx + g.x, gy + g.y, 1, 2, "rgba(190,210,240,.55)"); });
}

/** Sao lấp lánh ngoài cửa sổ Phòng ngủ */
export function drawBedStars(c: Ctx, P: Particles, gx: number, gy: number, f: number): void {
  P.bedStars.forEach(s => R(c, gx + s.x, gy + s.y, 1, 1, ((f >> 2) + Math.floor(s.p)) % 6 ? "#7a74b0" : "#fff6d0"));
}
/** Mưa ngoài cửa sổ Phòng ngủ */
export function stepBedRain(c: Ctx, P: Particles, gx: number, gy: number, gw: number, gh: number): void {
  P.bedDrops.forEach(d => { d.y += d.s; d.x += 0.3; if (d.y > gh) { d.y = -3; d.x = Math.random() * gw; } if (d.x > gw) d.x -= gw; R(c, gx + d.x, gy + d.y, 1, 3, "#7f90c8"); });
}
/** Tuyết rơi chậm, lắc nhẹ ngoài cửa sổ Phòng ngủ */
export function stepBedSnow(c: Ctx, P: Particles, gx: number, gy: number, gw: number, gh: number, f: number): void {
  P.bedFlakes.forEach((s, i) => {
    s.y += s.s * 0.45; s.x += Math.sin((f + i * 7) * 0.05) * 0.2;
    if (s.y > gh) { s.y = -2; s.x = Math.random() * gw; }
    const big = s.s > 0.8; R(c, gx + s.x, gy + s.y, big ? 2 : 1, big ? 2 : 1, big ? "#ffffff" : "#dfe5ff");
  });
}
/** Lá rơi dưới tán cây (Sân vườn) */
export function stepLeaves(c: Ctx, P: Particles, f: number): void {
  P.leaves.forEach(l => {
    l.y += l.s; l.x += Math.sin((f + l.p * 5) * 0.15) * 0.6;
    if (l.y > 156) { l.y = 66 + Math.random() * 8; l.x = 104 + Math.random() * 112; }
    R(c, l.x, l.y, 2, 1, l.c); R(c, l.x + 1, l.y + 1, 1, 1, l.c);
  });
}
/** Tuyết rơi khắp khung hình (Núi băng) */
export function stepSnow(c: Ctx, P: Particles, f: number): void {
  P.flakes.forEach(s => { s.y += s.s; s.x += Math.sin((f + s.y) * 0.1) * 0.4; if (s.y > H) { s.y = -2; s.x = Math.random() * W; } R(c, s.x, s.y, s.big ? 2 : 1, s.big ? 2 : 1, "rgba(255,255,255,.92)"); });
}
/** Khói ống khói nhà gỗ (không có trạng thái: tính theo nhịp) */
export function drawSmoke(c: Ctx, f: number): void {
  for (let i = 0; i < 6; i++) {
    const k = (f * 0.7 + i * 7) % 42, r = 1.5 + k / 12;
    disc(c, 299 + Math.sin((f + i * 5) * 0.12) * 2 + k * 0.18, 37 - k * 0.75, r, r, `rgba(236,236,242,${Math.max(0, 0.55 - k / 80)})`);
  }
}
