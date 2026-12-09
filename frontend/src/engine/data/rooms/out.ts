/**
 * Hình Sân vườn (Bước 5.8): đồng bộ bảng màu hue-shifted, hướng sáng trên-trái và chiều sâu vật liệu theo docs/ART-STYLE.md.
 * Giữ nguyên toàn bộ chữ ký hàm, hằng số export và tọa độ hợp đồng với engine / lớp hoạt họa.
 * - drawOutStatic: trời + khung cảnh phía sau + mặt đất (lớp tĩnh, vẽ lại khi đổi cảnh)
 * - drawOutForeground: lối đi + nhà gỗ + cây lớn + vật tiền cảnh (engine vẽ vào fgCache)
 * - drawOutLight: lớp ánh sáng 160×90 mỗi nhịp
 */
import { R, disc, rng, type Ctx } from "../../core/pixel";
import { paintTreeShadow, type TreeScene } from "./treeShadow";
import { CANOPY_LOOK, LEAF_CLASSIC, canopyTones } from "./canopyShade";

export type OutScene = "city" | "forest" | "beach" | "glacier" | "hill";
export interface OutLightEnv { scene: OutScene; frame: number }
type Normal = { nx: number; ny: number; nz: number };
type Pad = { x: number; y: number; r: number; tip?: boolean; id?: number; front?: boolean };

const W = 320, H = 180;

export const HZ = 104;                                   // đường chân trời = mép trên mặt đất
const SKY_BANDS: Record<OutScene, string[]> = {
  city:    ["#15183e", "#222458", "#353270", "#544182", "#7e4d86", "#b05e7c", "#dc7d6c", "#f2a874"],   // hoàng hôn tím → tối
  forest:  ["#459c94", "#57aba2", "#6eb9ad", "#88c6b8", "#a2d3c2", "#b7ddc8", "#c8e5cf", "#d8eed6"],   // trời xanh ngọc mờ sương
  beach:   ["#294585", "#475ba2", "#7870b4", "#b486b0", "#e6989e", "#f5b488", "#fbd094", "#fff0c2"],   // bình minh
  glacier: ["#4382cf", "#5291da", "#63a0e2", "#78afe8", "#8ebded", "#a5ccf1", "#bcd8f4", "#d3e6f6"],
  hill:    ["#63b8e6", "#72c2ea", "#82cced", "#92d6f0", "#a2def2", "#b2e5f5", "#c3ecf7", "#d6f2fa"],   // trời xanh sáng ven biển
};
const SUN: Record<OutScene, [number, number, number, string, string?]> = {
  city:    [28, 28, 5, "#fff4d6", "220,226,255"],
  forest:  [-40, -40, 1, "#ffffff"],
  beach:   [98, 76, 10, "#fff2b8", "255,196,130"],
  glacier: [-40, -40, 1, "#ffffff"],
  hill:    [-40, -40, 1, "#ffffff"],
};
export const CLOUDS: Record<OutScene, [number, number, number, number][]> = {   // [tốc độ, y, rộng, lệch pha]
  city:    [[0.10, 20, 24, 0], [0.16, 44, 18, 120], [0.07, 14, 28, 230]],
  forest:  [[0.05, 18, 26, 40], [0.08, 36, 20, 180]],
  beach:   [[0.09, 16, 26, 0], [0.12, 40, 20, 100], [0.06, 24, 30, 210]],
  glacier: [[0.05, 14, 30, 60], [0.07, 30, 22, 200]],
  hill:    [],   // mây to vẽ riêng trong drawHillAnim
};
const GROUND: Record<OutScene | "cliff", string[]> = {   // hai tông nền xen kẽ, điểm sáng, điểm tối
  city:    ["#295238", "#315f40", "#427852", "#1e3d2b"],   // cỏ buổi tối
  forest:  ["#459c44", "#4ea84c", "#6dc45a", "#2b7335"],   // cỏ xanh tươi
  beach:   ["#e8d199", "#dfc68a", "#f5e6ba", "#c4a870"],   // cát nắng ấm
  glacier: ["#e6f0f8", "#dbe8f2", "#ffffff", "#b8cee2"],
  hill:    ["#a4d682", "#98cc78", "#c2e89c", "#68a674"],   // cỏ đồi xanh sáng, vệt tối xanh ngọc
  cliff:   ["#eef5fb", "#e1ebf5", "#ffffff", "#bdd0e4"],   // tuyết phủ sân núi băng
};

/* Dữ liệu tòa nhà sinh bằng rng cố định */
export const CITY = (() => {
  const r = rng(131), far: { x: number; w: number; h: number }[] = [], near: { x: number; w: number; h: number }[] = [], wins: { x: number; y: number; lit: boolean; ph: number }[] = [];
  for (let x = -4; x < W;) { const w = 10 + (r() * 9 | 0); far.push({ x, w, h: 16 + (r() * 22 | 0) }); x += w + 1; }
  for (let x = -6; x < W;) { const w = 12 + (r() * 12 | 0), h = 24 + (r() * 36 | 0); near.push({ x, w, h }); x += w + (r() * 3 | 0); }
  near.forEach(b => { for (let wx = b.x + 3; wx < b.x + b.w - 3; wx += 4) for (let wy = 96 - b.h + 4; wy < 92; wy += 5) wins.push({ x: wx, y: wy, lit: r() < 0.7, ph: r() * 8 | 0 }); });
  return { far, near, wins };
})();

export const CARS = [
  { y: 95, v: 1.7, off: 0, col: "#d9534f" },
  { y: 95, v: 1.3, off: 190, col: "#f0be56" },
  { y: 99, v: -1.5, off: 60, col: "#4a8fd0" },
  { y: 99, v: -1.1, off: 230, col: "#f2ece0" },
];

/* ---------- Khối hình dùng lại ---------- */
function drawSky(c: Ctx, sc: OutScene) {
  const b = SKY_BANDS[sc], bh = HZ / b.length;
  b.forEach((col, i) => R(c, 0, Math.floor(i * bh), W, Math.ceil(bh) + 1, col));
  const [sx, sy, sr, col, glow = "255,244,214"] = SUN[sc];
  if (sx > -20) {
    disc(c, sx, sy, sr + 8, sr + 8, `rgba(${glow},.12)`);
    disc(c, sx, sy, sr + 5, sr + 5, `rgba(${glow},.24)`);
    disc(c, sx, sy, sr + 2.5, sr + 2.5, `rgba(${glow},.34)`);
    disc(c, sx, sy, sr, sr, col);
    if (sr >= 6) disc(c, sx - 1, sy - 1, sr * 0.65, sr * 0.65, "#fffbe8");
  }
}

function forestPine(
  c: Ctx, x: number, base: number, h: number,
  col: string, shade: string, lit: string, seed: number, near: boolean
) {
  // Gốc thân loe ngắn (lớp xa hòa theo màu sương, lớp gần dùng nâu gỗ)
  const stumpH = Math.max(3, Math.round(h * 0.08));
  const trunkMid = near ? "#4e382e" : shade;
  const trunkLit = near ? "#735645" : col;
  const trunkSh = near ? "#2e201e" : shade;
  for (let dy = 0; dy < stumpH; dy++) {
    const tw = Math.max(2, Math.round(h * 0.06 + (dy / stumpH) * Math.max(2, h * 0.06)));
    const tx = Math.round(x - tw / 2);
    const yy = base - stumpH + dy;
    R(c, tx, yy, tw, 1, trunkMid);
    if (tw >= 3) R(c, tx, yy, 1, 1, trunkLit);
    if (tw >= 4) R(c, tx + tw - 1, yy, 1, 1, trunkSh);
  }

  // Tán thông rộng, nhiều tầng cành rủ có mép lá răng cưa (theo cây giữa-trái)
  const crownH = h - stumpH, topY = base - h;
  const n = Math.max(5, Math.round(crownH / 6.5)), th = crownH / n;
  R(c, x, topY - 1, 1, 2, lit);

  for (let t = 0; t < n; t++) {
    const p = (t + 1) / n;
    const ty = Math.round(topY + t * th);
    const tierH = Math.max(4, Math.ceil(th) + 2);
    const hL = ((seed * 17 + t * 31) & 7) - 3;
    const hR = ((seed * 23 + t * 19) & 7) - 3;
    const maxL = Math.max(2, Math.round(1.5 + Math.pow(p, 0.85) * h * 0.29 + hL * 0.45));
    const maxR = Math.max(2, Math.round(1.5 + Math.pow(p, 0.85) * h * 0.29 + hR * 0.45));

    for (let dy = 0; dy < tierH; dy++) {
      const u = dy / (tierH - 1);
      const spread = 0.35 + 0.65 * Math.sin(u * Math.PI * 0.72);
      const wl = Math.max(1, Math.round(maxL * spread));
      const wr = Math.max(1, Math.round(maxR * spread));
      const jagL = (seed + t * 13 + dy * 7) % 3 === 0 ? 1 : 0;
      const jagR = (seed + t * 11 + dy * 5) % 3 === 0 ? 1 : 0;
      const lx = x - wl - jagL, rx = x + wr + jagR, w = rx - lx + 1, yy = ty + dy;

      R(c, lx, yy, w, 1, col);
      if (u < 0.48) R(c, lx, yy, Math.max(1, Math.round(wl * 0.75)), 1, lit);
      if (u > 0.68) {
        R(c, lx + 1, yy, Math.max(1, w - 1), 1, shade);
      } else {
        const sx = x + Math.max(0, Math.round(wr * 0.25));
        R(c, sx, yy, Math.max(1, rx - sx + 1), 1, shade);
      }
      // Đầu cành rủ nhẹ ở hai mép tầng dưới
      if (t >= 2 && dy === tierH - 1) {
        R(c, x - maxL, yy + 1, 2, 1, shade);
        R(c, x + maxR - 1, yy + 1, 2, 1, shade);
      }
    }
    // Lộ thoáng thân tối ở khe giữa các tầng tán lớp gần
    if (near && t >= 2 && t < n - 1) {
      R(c, x - 1, ty + tierH - 2, 2, 2, trunkSh);
      R(c, x - 1, ty + tierH - 2, 1, 1, trunkMid);
    }
  }
}

function glacierPine(
  c: Ctx, x: number, base: number, h: number,
  col: string, shade: string, lit: string, seed: number, near: boolean
) {
  // Thân gỗ nâu lộ rõ ở phần dưới (~22% chiều cao), loe nhẹ về gốc
  const trunkH = Math.max(4, Math.round(h * 0.22));
  const crownH = h - trunkH;
  const topY = base - h;
  const trMid = near ? "#4f3822" : "#56463c";
  const trLit = near ? "#6b4d30" : "#6e5c50";
  const trSh = near ? "#302013" : "#3c312b";

  for (let dy = 0; dy < trunkH; dy++) {
    const u = dy / Math.max(1, trunkH - 1);
    const tw = Math.max(2, Math.round(h * 0.08 + u * Math.max(1.5, h * 0.06)));
    const tx = Math.round(x - tw / 2);
    const yy = base - trunkH + dy;
    R(c, tx, yy, tw, 1, trMid);
    if (tw >= 2) R(c, tx, yy, 1, 1, trLit);
    if (tw >= 3) R(c, tx + tw - 1, yy, 1, 1, trSh);
  }

  // Tán thông hình chóp nhiều tầng cành xòe rộng + dải tuyết phủ lượn theo từng tầng
  const n = Math.max(4, Math.round(crownH / 4.2));
  const th = crownH / n;
  const snowTop = near ? "#ffffff" : "#eef6fc";
  const snowSh = near ? "#c8e0ea" : "#bfd4e4";

  R(c, x, topY - 1, 1, 2, lit);

  for (let t = 0; t < n; t++) {
    const p = (t + 1) / n;
    const ty = Math.round(topY + t * th);
    const tierH = Math.max(3, Math.ceil(th) + 1);
    const jitterL = ((seed * 13 + t * 17) & 3) - 1;
    const jitterR = ((seed * 19 + t * 23) & 3) - 1;
    const maxL = Math.max(2, Math.round(1 + Math.pow(p, 0.92) * h * 0.28 + jitterL * 0.35));
    const maxR = Math.max(2, Math.round(1 + Math.pow(p, 0.92) * h * 0.28 + jitterR * 0.35));

    // Vẽ tán lá xanh thông tối của tầng
    for (let dy = 0; dy < tierH; dy++) {
      const u = dy / Math.max(1, tierH - 1);
      const spread = 0.28 + 0.72 * Math.pow(u, 0.78);
      const wl = Math.max(1, Math.round(maxL * spread));
      const wr = Math.max(1, Math.round(maxR * spread));
      const jagL = (seed + t * 7 + dy * 5) % 3 === 0 ? 1 : 0;
      const jagR = (seed + t * 11 + dy * 3) % 3 === 0 ? 1 : 0;
      const lx = x - wl - jagL, rx = x + wr + jagR, w = rx - lx + 1, yy = ty + dy;

      R(c, lx, yy, w, 1, col);
      if (u < 0.45) R(c, lx, yy, Math.max(1, Math.round(wl * 0.65)), 1, lit);
      if (u > 0.72) {
        R(c, lx + 1, yy, Math.max(1, w - 1), 1, shade);
      } else {
        const sx = x + Math.max(0, Math.round(wr * 0.25));
        R(c, sx, yy, Math.max(1, rx - sx + 1), 1, shade);
      }
      // Đầu lá vểnh nhẹ ở hai mép tầng dưới
      if (t >= 2 && dy === tierH - 2) {
        R(c, lx - 1, yy, 1, 1, lit);
        R(c, rx + 1, yy, 1, 1, shade);
      }
    }

    // Khe lộ nhẹ thân nâu giữa các tầng tán (chỉ ở lớp gần)
    if (near && t >= 1 && t < n - 1 && (t + seed) % 2 === 0) {
      R(c, x - 1, ty, 2, 1, trMid);
    }

    // Dải tuyết phủ chéo/lượn theo từng cành (trắng trên, xanh băng dưới)
    const snowY = ty + Math.max(1, Math.floor(tierH * 0.4));
    const swL = Math.max(1, Math.round(maxL * 0.78));
    const swR = Math.max(1, Math.round(maxR * 0.78));
    const dir = ((seed + t) & 1) ? 1 : -1;
    const gap = t >= 2 && (t + seed) % 3 === 0;

    for (let dx = -swL; dx <= swR; dx++) {
      if (gap && Math.abs(dx) <= 1) continue;
      // Tuyết lượn nhẹ tạo cảm giác cành trĩu tuyết thay vì vạch ngang cứng
      const droop = Math.round((dx * dir) / Math.max(3, swL + 1) * 0.7);
      const sy = Math.min(ty + tierH - 2, Math.max(ty, snowY + droop));
      R(c, x + dx, sy, 1, 1, snowTop);
      if (sy + 1 <= ty + tierH - 1 && ((dx + t + seed) & 3) !== 0) {
        R(c, x + dx, sy + 1, 1, 1, snowSh);
      }
    }
  }
}

function palm(c: Ctx, x: number, base: number, h: number, lean: number, k = 1, sh = false) {   // k > 1: cây to hơn; sh: bóng cây đổ trên cát
  const P: (X: number, Y: number, w: number, hh: number, col: string) => void = sh
    ? (X, Y, w, hh) => R(c, X, base + (base - Y) * 0.5, w, Math.max(1, Math.round(hh * 0.5)), "#b5915b")
    : (X, Y, w, hh, col) => R(c, X, Y, w, hh, col);
  const tw = k > 1.3 ? 5 : 3, hw = tw >> 1, fs = k > 1.3 ? 3 : 2;
  for (let i = 0; i <= h; i++) {
    const t = i / h, px = x + lean * 10 * k * t * t, py = base - i;
    P(px - hw, py, tw, 1, i % 4 === 0 ? "#66432b" : "#8c613e");
    P(px - hw, py, 1, 1, "#b38252");
    if (tw > 3) P(px + hw, py, 1, 1, "#4e3222");
  }
  const tx = x + lean * 10 * k, ty = base - h;
  [-170, -145, -118, -90, -62, -35, -10].forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const isTop = deg >= -145 && deg <= -35;
    for (let s = 0; s <= 15 * k; s++) {
      const fx = tx + Math.cos(a) * s * 1.1;
      const fy = ty + Math.sin(a) * s * 0.55 + (s * s * 0.045) / k;
      P(fx, fy, fs, fs, i % 2 ? "#2b6e3c" : "#3f8f48");
      if (!sh && isTop && s > 2 && s < 13 * k) P(fx, fy, Math.max(1, fs - 1), 1, "#69b559");
    }
  });
  P(tx - hw, ty, tw, 3, "#66432b");
  if (k > 1.3) {
    P(tx - 3, ty + 2, 3, 3, "#4e3222");
    P(tx - 3, ty + 2, 1, 1, "#8c613e");
    P(tx + 1, ty + 2, 3, 3, "#66432b");
    P(tx + 1, ty + 2, 1, 1, "#a47448");
  }
}

export function cloud(c: Ctx, x: number, y: number, w: number, col: string, sh: string) {
  R(c, x, y, w, 3, col);
  R(c, x + 3, y - 2, w - 7, 2, col);
  R(c, x + 6, y - 3, Math.max(3, w - 14), 1, col);
  R(c, x + 1, y + 3, w - 2, 1, sh);
}

/* ---------- Khung cảnh phía sau (trước khi vẽ mặt đất) ---------- */
function drawSceneCity(c: Ctx) {   // buổi tối: sao, dãy nhà 2 lớp, cửa sổ sáng đèn, đèn đường rực
  const sr = rng(132);
  for (let k = 0; k < 46; k++) {
    const sx = (sr() * W) | 0, sy = (sr() * 50) | 0;
    R(c, sx, sy, 1, 1, sr() < 0.3 ? "#fff4d6" : "#a6b0de");
  }
  // Dãy nhà xa mờ trong sương hoàng hôn
  CITY.far.forEach(b => {
    R(c, b.x, 96 - b.h, b.w, b.h, "#45487a");
    R(c, b.x, 96 - b.h, b.w, 1, "#5d5d92");
  });
  // Hai tháp điểm nhấn giữa đường chân trời
  R(c, 36, 30, 10, 66, "#373c6e");
  R(c, 36, 30, 1, 66, "#4d5288");
  R(c, 40, 20, 2, 10, "#373c6e");
  R(c, 41, 15, 1, 5, "#ff6a5a");
  R(c, 98, 40, 12, 56, "#3f4474");
  R(c, 98, 40, 12, 2, "#575c8e");

  // Dãy nhà gần có cạnh sáng trái & bóng phải + chi tiết mái nhẹ
  CITY.near.forEach((b, idx) => {
    const top = 96 - b.h;
    R(c, b.x, top, b.w, b.h, "#2b305c");
    R(c, b.x, top, b.w, 2, "#464b7e");
    R(c, b.x, top, 1, b.h, "#3c4170");
    R(c, b.x + b.w - 2, top, 2, b.h, "#1f2347");
    if (b.w >= 16 && idx % 3 === 0) {
      R(c, b.x + 3, top - 3, 4, 3, "#252a52");
      R(c, b.x + 3, top - 3, 4, 1, "#464b7e");
    } else if (idx % 4 === 1) {
      R(c, b.x + (b.w >> 1), top - 5, 1, 5, "#3c4170");
    }
  });
  // Cửa sổ sáng đèn ấm
  CITY.wins.forEach(w => {
    if (w.lit) {
      R(c, w.x - 1, w.y - 1, 4, 4, "rgba(242,213,138,.22)");
      R(c, w.x, w.y, 2, 2, "#f2d58a");
      R(c, w.x, w.y, 1, 1, "#fff4d6");
    } else {
      R(c, w.x, w.y, 2, 2, "#1f244a");
    }
  });

  // Lề đường & mặt đường nhựa
  R(c, 0, 94, W, 2, "#575c7d");
  R(c, 0, 94, W, 1, "#707596");
  R(c, 0, 96, W, 8, "#26293d");
  R(c, 0, 96, W, 1, "#434864");
  for (let x = 4; x < W; x += 20) R(c, x, 100, 10, 1, "#d9c273");

  // Đèn đường: quầng sáng ấm + vệt sáng hắt lên mặt đường
  for (let x = 24; x < W; x += 58) {
    R(c, x, 82, 1, 13, "#1a1d30");
    R(c, x - 3, 81, 7, 1, "#1a1d30");
    const g = c.createRadialGradient(x, 85, 0, x, 85, 24);
    g.addColorStop(0, "rgba(255,236,170,.60)");
    g.addColorStop(1, "rgba(255,236,170,0)");
    c.fillStyle = g;
    c.fillRect(x - 24, 61, 48, 48);
    R(c, x - 2, 82, 5, 2, "#fff4c8");
    R(c, x - 1, 83, 3, 1, "#ffffff");
    R(c, x - 6, 96, 13, 1, "rgba(255,236,170,.42)");
    R(c, x - 9, 97, 19, 2, "rgba(255,236,170,.26)");
    R(c, x - 11, 99, 23, 2, "rgba(255,236,170,.16)");
  }
}

function drawSceneForest(c: Ctx) {   // rừng thông 4 lớp mờ sương chuyển dần từ xanh ngọc sang xanh lục sâu
  const r = rng(141);
  (
    [
      ["#8bc6b6", "#78b3a4", "#9ed4c4", 94, 44, 24, 15, 0.26, false],
      ["#53a292", "#438b7f", "#6ab5a4", 99, 42, 24, 18, 0.16, false],
      ["#2d7a74", "#226462", "#3e8f86", 103, 46, 26, 22, 0.0, true],
      ["#1c4660", "#14374f", "#295a74", 107, 50, 28, 28, 0.0, true],
    ] as [string, string, string, number, number, number, number, number, boolean][]
  ).forEach(([col, sh, lit, base, h0, hr, step, mist, near], layer) => {
    for (let x = -6; x < W + 10; x += step) {
      const xx = x + ((r() * step * 0.55) | 0);
      forestPine(c, xx, base, h0 + ((r() * hr) | 0), col, sh, lit, xx * 7 + layer * 31, near);
    }
    if (mist) R(c, 0, 40, W, base - 40, `rgba(214,240,230,${mist})`);
  });
}

function drawSceneBeach(c: Ctx) {
  ["#2d5c9a", "#3d6ea8", "#537eb2", "#6e8fb6", "#989fb6", "#bfa7a8", "#e0b498"].forEach((col, i) =>
    R(c, 0, 76 + i * 4, W, 4, col)
  );
  // Đường chân trời đón nắng bình minh
  R(c, 0, 76, W, 1, "#f6c68a");
  R(c, 0, 77, W, 2, "rgba(255,220,165,.28)");
  // Vệt nắng bình minh lấp lánh dưới mặt trời (x = 98)
  (
    [
      [82, 78, 32, "rgba(255,244,214,.42)"],
      [86, 80, 24, "rgba(255,232,175,.36)"],
      [89, 83, 18, "rgba(255,220,155,.30)"],
      [91, 86, 14, "rgba(255,212,145,.26)"],
      [92, 90, 11, "rgba(255,212,145,.20)"],
      [94, 94, 8, "rgba(255,220,165,.18)"],
    ] as const
  ).forEach(([x, y, w, col]) => R(c, x, y, w, 1, col));
  // Bọt sóng dịu sát mép cát
  for (let x = 4; x < W; x += 26) {
    R(c, x, 102, 10 + (x % 7), 1, "rgba(255,248,232,.34)");
  }
}

const MTN: [number, number, number, number][] = [[30, 72, 1.3, 12]];   // núi cao bên trái, đỉnh bo tròn
const MTN_LOW: [number, number][] = [[92, 0], [99, 6], [106, 13], [113, 26], [116, 30], [123, 35], [132, 36], [146, 37], [148, 34], [152, 30], [159, 29], [165, 23], [172, 13], [182, 0]];
const MTN_LOW_PX = 139, MTN_LOW_SNOW = 0.3;

function mtnAt(x: number): [number, number, number] {
  let h = 0, px = 0, snr = 0.5;
  MTN.forEach(([ax, ah, sl, rr]) => {
    const dx = Math.abs(x - ax), v = ah + sl * (rr - Math.hypot(dx, rr)) + (dx > rr && ah - dx * sl > 2 ? [0, 1, 0, -1, 1, 0, -1, 0][(x + ax) & 7] : 0);
    if (v > h) { h = v; px = ax; snr = 0.5; }
  });
  for (let i = 0; i < MTN_LOW.length - 1; i++) {
    const [x0, h0] = MTN_LOW[i], [x1, h1] = MTN_LOW[i + 1];
    if (x >= x0 && x <= x1) {
      const v = h0 + ((h1 - h0) * (x - x0)) / (x1 - x0);
      if (v > h) { h = v; px = MTN_LOW_PX; snr = MTN_LOW_SNOW; }
      break;
    }
  }
  return [Math.max(0, Math.round(h)), px, snr];
}

const mtnSnow = (x: number, h: number, sr: number) => Math.max(3, Math.round(h * sr + 2 * Math.sin(x * 0.4)));

export function ety(x: number) {   // mép vách núi (đỉnh vách) nơi đặt ngôi nhà
  const P = [[0, 160], [60, 152], [100, 140], [140, 128], [180, 118], [215, 106], [320, 104]];
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[i][1] + (P[i + 1][1] - P[i][1]) * t; }
  return 104;
}

function drawSceneGlacier(c: Ctx) {
  for (let x = 0; x < W; x++) {
    const [h, px, sr] = mtnAt(x);
    if (h <= 0) { R(c, x, 101, 1, 5, "#d4e4f2"); continue; }   // bờ hồ xa
    const top = 100 - h, lit = x <= px, sn = mtnSnow(x, h, sr);
    R(c, x, top, 1, sn, lit ? "#fff5e0" : "#bfd0eb");
    if (sn > 2) R(c, x, top, 1, 1, lit ? "#ffffff" : "#d6e2f5");
    R(c, x, top + sn, 1, h - sn + 6, lit ? "#94755e" : "#4a5678");
    if (h - sn > 5 && (x * 7 + px) % 9 === 0) R(c, x, top + sn, 1, 5, lit ? "#f2e7d0" : "#9cb0d4");
  }
  const r = rng(143);
  for (let x = -4; x < W + 8; x += 12) {
    const xx = x + ((r() * 4) | 0), h = 18 + ((r() * 8) | 0);
    glacierPine(c, xx, 103, h, "#3a6964", "#284c4b", "#4e827a", xx * 5 + 1, false);
  }
  R(c, 0, 94, W, 8, "rgba(204,224,244,.15)");
  for (let x = 2; x < W + 8; x += 16) {
    const xx = x + ((r() * 5) | 0), h = 25 + ((r() * 9) | 0);
    glacierPine(c, xx, 108, h, "#224743", "#142e2e", "#32615b", xx * 7 + 3, true);
  }
}

export function hillTop(x: number) {   // mép trên của đồi cỏ: thấp dần về bên trái, cao ở bên nhà
  const P = [[0, 150], [40, 142], [90, 134], [140, 128], [200, 122], [250, 118], [320, 116]];
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return Math.round(P[i][1] + (P[i + 1][1] - P[i][1]) * t); }
  return 116;
}

function drawSceneHill(c: Ctx) {   // biển xa lặng sóng, chân trời mờ; mây to vẽ ở lớp hoạt họa
  ["#5496c7", "#76b4dc", "#82bde0", "#8ec6e6", "#96cce8", "#9fd2eb", "#92c9e7"].forEach((col, i) =>
    R(c, 0, 84 + i * (i ? 4 : 0) - (i ? 3 : 0), W, i === 0 ? 1 : i === 6 ? 80 : 4, col)
  );
  R(c, 0, 85, W, 2, "rgba(255,255,255,.32)");
  [[40, 110, 22], [60, 117, 14], [30, 124, 16], [12, 102, 12], [85, 106, 10]].forEach(([x, y, w]) =>
    R(c, x, y, w, 1, "rgba(255,255,255,.34)")
  );
}

function drawSceneBack(c: Ctx, sc: OutScene) {
  ({ city: drawSceneCity, forest: drawSceneForest, beach: drawSceneBeach, glacier: drawSceneGlacier, hill: drawSceneHill })[sc](c);
}

/* ---------- Mặt đất + các vật đè lên mặt đất ---------- */
function drawCliffGround(c: Ctx) {   // hồ núi phía sau và mặt vách núi nơi ngôi nhà đứng
  const p = GROUND.cliff, r = rng(153);
  for (let x = 0; x < W; x++) {
    const eY = Math.floor(ety(x)); if (x >= 215) continue;
    for (let y = 106; y < eY; y++) R(c, x, y, 1, 1, y < 114 ? "#26476d" : y < 126 ? "#203e66" : y < 140 ? "#1a365e" : "#152e56");
    const [h, px, sr] = mtnAt(x); if (h <= 0) continue;
    const lenR = Math.round((h + 6) * 0.6), lit = x <= px, snH = mtnSnow(x, h, sr), treeR = 7 + ((x * 5) % 3);
    for (let dy = 0; dy < lenR && 106 + dy < eY; dy++) {
      if ((dy + (x >> 2)) % 4 === 3) continue;
      const m = dy / 0.6 - 6, col = dy < treeR ? "#0f2438" : m < h - snH ? (lit ? "#4a4458" : "#2d3d5f") : (lit ? "#ccb996" : "#7e9cc8");
      R(c, x, 106 + dy, 1, 1, col);
    }
  }
  for (let k = 0; k < 24; k++) {
    const gx = (k * 37) % 120, gy = 108 + ((k * 17) % 22);
    if (gy < ety(gx) - 2) R(c, gx, gy, 3 + (k % 4), 1, k % 3 ? "#e3a454" : "#f2c878");
  }
  for (let x = 0; x < W; x++) {
    const g = x >= 215 ? HZ : Math.round(ety(x)) + 4;
    for (let y = g; y < H; y++) R(c, x, y, 1, 1, p[Math.floor((y - HZ) / 8) % 2 === 0 ? 0 : 1]);
    if (x < 215) {
      const e = Math.round(ety(x));
      R(c, x, e - 1, 1, 2, "#ffffff");
      R(c, x, e + 1, 1, 3, "#8a99ad");
      R(c, x, e + 4, 1, 1, "#556278");
      if (x % 9 === 0) R(c, x, e - 2, 1, 2, "#dfeaf6");
    }
  }
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + ((r() * 2) | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + ((r() * 2) | 0), 1, p[3]);
  for (let k = 0; k < 40; k++) { const fx = r() * W, fy = 112 + r() * 64; R(c, fx, fy, 3 + (k % 3), 1, "#ffffff"); }
}

function drawHillGround(c: Ctx) {   // đồi cỏ cao nhìn ra biển
  const p = GROUND.hill, r = rng(163);
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    for (let y = top; y < H; y += 1) R(c, x, y, 1, 1, p[(y >> 3) % 2]);
    R(c, x, top - 1, 1, 1, "#d6f2a8");
    if (x % 5 === 0) R(c, x, top - 3, 1, 2, "#76bd68");
    if (x % 11 === 3) R(c, x, top - 4, 1, 3, "#b4e08a");
  }
  [[262, 140, 46, 11]].forEach(([x, y, rx, ry]) => {   // vệt tối dưới xích đu đã thay bằng bóng tán cây (PRD v6.17)
    disc(c, x, y, rx, ry, "#68a674");
    disc(c, x + 2, y + 1, rx * 0.6, ry * 0.55, "#57927b");
  });
  for (let k = 0; k < 200; k++) R(c, r() * W, 130 + r() * 50, 1 + ((r() * 2) | 0), 1, p[2]);
  for (let k = 0; k < 40; k++) {
    const fx = r() * W, fy = 135 + r() * 40;
    R(c, fx, fy, 2, 2, ["#fff4e8", "#f2d58a", "#e8a4c2"][k % 3]);
  }
}

function drawHillPath(c: Ctx) {   // lối đất hồng từ cửa nhà tới xích đu (có viền bóng nhẹ & ngọn cỏ ôm mép)
  const pts = [[272, 160, 9], [262, 165, 10], [250, 170, 10], [236, 174, 10], [220, 176, 10], [204, 176, 10], [188, 175, 10], [173, 172, 10], [160, 168, 9]];
  pts.forEach(([x, y, rx]) => {
    disc(c, x, y + 0.5, rx, 2.8, "#c29b94");
    disc(c, x, y, rx, 2.6, "#dab4ac");
    disc(c, x - 0.5, y - 0.5, rx - 1.2, 2.0, "#edd0c8");
  });
  // Vài ngọn cỏ nhỏ ôm mép đường để lối đi hòa vào nền đồi
  [[258, 167], [232, 176], [200, 178], [170, 173]].forEach(([gx, gy]) => R(c, gx, gy, 2, 1, "#76bd68"));
}

function drawGround(c: Ctx, sc: OutScene) {
  if (sc === "hill") { drawHillGround(c); return; }
  if (sc === "glacier") { drawCliffGround(c); return; }
  const r = rng(151), p = GROUND[sc];
  for (let y = HZ, row = 0; y < H; y += 8, row++) R(c, 0, y, W, 8, p[row % 2]);
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + ((r() * 2) | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + ((r() * 2) | 0), 1, p[3]);
  R(c, 0, HZ, W, 1, p[3]);
  if (sc === "city" || sc === "forest") {
    for (let k = 0; k < 36; k++) {
      const fx = r() * W, fy = HZ + 6 + r() * (H - HZ - 8);
      R(c, fx, fy, 2, 2, ["#e89284", "#f2d58a", "#fff4d6", "#c78ae0"][k % 4]);
      R(c, fx, fy + 2, 1, 1, p[3]);
    }
  }
  if (sc === "beach") {
    R(c, 0, HZ, W, 5, "#c4a870");
    R(c, 0, HZ + 5, W, 2, "#d4ba82");
    R(c, 0, HZ + 7, W, 1, "#dfc68a");
  }
}

function drawFence(c: Ctx, base: number) {   // hàng rào gỗ đồng bộ màu cabin, có đinh ngang & bụi cỏ chân trụ
  R(c, 0, base, W, 2, "rgba(20,18,36,.22)");
  for (let x = 0; x < W; x += 6) {
    R(c, x, base - 14, 4, 14, "#b8824e");
    R(c, x, base - 14, 1, 14, "#dba66e");
    R(c, x + 3, base - 14, 1, 14, "#7a4e32");
    R(c, x + 1, base - 16, 2, 2, "#b8824e");
    R(c, x + 1, base - 16, 1, 1, "#dba66e");
  }
  R(c, 0, base - 10, W, 2, "#7a4e32");
  R(c, 0, base - 10, W, 1, "#a67044");
  R(c, 0, base - 4, W, 2, "#7a4e32");
  R(c, 0, base - 4, W, 1, "#a67044");
  for (let x = 2; x < W; x += 48) {
    R(c, x, base - 19, 5, 19, "#6b4031");
    R(c, x, base - 19, 1, 19, "#966144");
    R(c, x + 4, base - 19, 1, 19, "#422823");
    R(c, x - 1, base - 21, 7, 2, "#7a4a38");
    R(c, x - 1, base - 21, 7, 1, "#b8824e");
    // Chấm cỏ nhỏ chân trụ
    R(c, x - 1, base - 1, 2, 2, "#2b7335");
    R(c, x + 4, base - 1, 2, 2, "#459c44");
  }
}

function drawForestFront(c: Ctx) {
  drawFence(c, HZ + 9);
}

function drawSceneFront(c: Ctx, sc: OutScene) {
  if (sc === "forest") drawForestFront(c);
}

/* ---------- Tiền cảnh: nhà gỗ + cây (vẽ vào fgCache) ---------- */
function drawSandCastle(c: Ctx, cx: number, by: number) {   // lâu đài cát: 2 tháp bên, tháp giữa cao, cờ đỏ
  const S = "#dbb978", L = "#f5e2b5", D = "#b08d56", DD = "#85663a";
  disc(c, cx + 2, by + 1, 17, 2.5, "rgba(105,74,38,.30)");
  disc(c, cx, by - 1, 15, 3, S);
  disc(c, cx - 2, by - 1.5, 11, 2, L);
  const tower = (x: number, y: number, w: number, h: number) => {
    R(c, x, y, w, h, S);
    R(c, x, y, 1, h, L);
    R(c, x + w - 1, y, 1, h, D);
    for (let i = 0; i < w; i += 2) R(c, x + i, y - 2, 1, 2, i ? S : L);
  };
  tower(cx - 12, by - 11, 6, 10);
  tower(cx + 6, by - 11, 6, 10);
  R(c, cx - 6, by - 8, 12, 7, S);
  R(c, cx - 6, by - 8, 12, 1, L);
  tower(cx - 4, by - 17, 8, 16);
  // Cổng vòm & ô cửa sâu
  R(c, cx - 1, by - 5, 2, 4, DD);
  R(c, cx - 10, by - 7, 2, 2, DD);
  R(c, cx + 8, by - 7, 2, 2, DD);
  // Cột cờ & lá cờ có sáng-tối
  R(c, cx, by - 25, 1, 6, "#6b4031");
  R(c, cx + 1, by - 25, 4, 2, "#d94e43");
  R(c, cx + 1, by - 25, 3, 1, "#f07c6a");
}

function drawSurfboard(c: Ctx) {   // ván lướt sóng dựa vào tường trái của nhà, nghiêng 15°
  const bx = 217, by = 152, L = 60, HW = 4, s = Math.sin((15 * Math.PI) / 180), co = Math.cos((15 * Math.PI) / 180);
  disc(c, bx + 3, by, 7, 1.5, "rgba(75,50,28,.36)");
  for (let y = Math.round(by - L * co); y <= by; y++) {
    const t = (by - y) / co, u = (2 * t) / L - 1;
    const hw = Math.round(HW * Math.sqrt(Math.max(0, 1 - (u > 0 ? u * u : u * u * u * u))) + 0.3);
    const cx = Math.round(bx + t * s);
    if (hw < 1) continue;
    R(c, cx - hw, y, hw * 2, 1, "#3ba4c2");
    R(c, cx - hw, y, 1, 1, "#266882");
    R(c, cx + hw - 1, y, 1, 1, "#80d6e8");
    R(c, cx, y, 1, 1, (by - y) % 18 < 9 ? "#fff4e0" : "#d94e43");
    R(c, cx + hw, y, 1, 1, "rgba(35,18,12,.26)");
  }
}

function drawHouseFg(c: Ctx, sc: OutScene) {
  const x0 = 232, x1 = 312, top = 80, bot = 150;
  // Bóng tiếp đất
  R(c, x0 - 3, bot, x1 - x0 + 8, 5, "rgba(20,18,36,.26)");
  // Tường ván gỗ dọc hue-shifted
  for (let x = x0; x < x1; x += 8) {
    R(c, x, top, 8, bot - top, ((x - x0) / 8) % 2 ? "#966144" : "#a36c4c");
    R(c, x, top, 1, bot - top, "#422823");
    R(c, x + 1, top, 1, bot - top, "#b87f5a");
  }
  for (let k = 0; k < 22; k++) R(c, x0 + 2 + ((k * 29) % 76), top + 4 + ((k * 17) % 56), 1, 4, "#7a4a38");
  R(c, x1 - 2, top, 2, bot - top, "#6b4031");
  // Bóng mái hắt xuống đỉnh tường gỗ
  R(c, x0, top, x1 - x0, 3, "rgba(20,18,36,.28)");

  // Móng đá ấm
  R(c, x0, 143, x1 - x0, 7, "#82776b");
  R(c, x0, 143, x1 - x0, 1, "#b8a48c");
  R(c, x0, 149, x1 - x0, 1, "#4d453e");
  for (let x = x0 + 4; x < x1; x += 10) {
    R(c, x, 144, 1, 6, "#544c44");
    R(c, x + 1, 144, 1, 5, "#9c8f80");
  }

  // Mái ngói đỏ trầm hue-shifted (sáng cạnh trái, tối cạnh phải)
  for (let k = 0; k < 32; k++) {
    const y = 46 + k, hw = 4 + Math.round(k * 1.55), xl = 272 - hw, xr = 272 + hw;
    R(c, xl, y, hw * 2 + 1, 1, k % 5 === 4 ? "#421d22" : k % 2 ? "#733034" : "#873c3f");
    if (k % 5 !== 4) for (let x = xl + (k % 2) * 2; x < xr; x += 4) R(c, x, y, 1, 1, "#572328");
    R(c, xl, y, 2, 1, "#c26d62");
    R(c, xr - 1, y, 2, 1, "#542228");
  }
  R(c, 217, 77, 110, 3, "#36181c");
  R(c, 217, 77, 110, 1, "#6e3136");

  // Cửa sổ tròn trên gác mái
  disc(c, 272, 63, 6, 6, "#36181c");
  disc(c, 272, 63, 4.5, 4.5, "#f2d58a");
  disc(c, 271, 62, 2.5, 2.5, "#fff4d6");
  R(c, 271, 58, 2, 11, "#36181c");
  R(c, 267, 62, 11, 1, "#36181c");

  // Ống khói gạch đất nung
  R(c, 293, 40, 12, 28, "#8f4a3a");
  R(c, 293, 40, 2, 28, "#b8644d");
  R(c, 303, 40, 2, 28, "#5e2f28");
  for (let y = 44; y < 68; y += 4) R(c, 293, y, 12, 1, "#542a24");
  R(c, 291, 38, 16, 3, "#422823");
  R(c, 291, 38, 16, 1, "#7a4a38");

  // Cửa chính & bậc thềm đá
  R(c, 260, 98, 22, 52, "#422823");
  R(c, 262, 100, 18, 50, "#6b4031");
  R(c, 262, 100, 1, 50, "#966144");
  for (let x = 266; x < 280; x += 5) R(c, x, 100, 1, 50, "#422823");
  R(c, 276, 126, 2, 3, "#d9a452");
  R(c, 276, 126, 1, 2, "#f2d58a");
  R(c, 262, 149, 18, 1, "#8a3e40");
  R(c, 258, 150, 26, 3, "#82776b");
  R(c, 258, 150, 26, 1, "#b8a48c");
  R(c, 254, 153, 34, 3, "#6e645a");
  R(c, 254, 153, 34, 1, "#9c8f80");

  houseWindow(c, 236, 96, "study");
  houseWindow(c, 286, 96, "bed");

  if (sc === "glacier") {   // mái nhà phủ tuyết & cột băng
    const keep = (x: number, y: number) => (x - 272) ** 2 + (y - 63) ** 2 < 49 || (x >= 293 && x < 305);
    for (let x = 240; x <= 304; x++) {
      const hwAt = (y: number) => 4 + Math.round((y - 46) * 1.55);
      const edge = 60 + Math.round(2 * Math.sin(x * 0.45) + 1.5 * Math.sin(x * 0.17 + 1));
      for (let y = 46; y <= edge; y++) {
        if (Math.abs(x - 272) <= hwAt(y) && !keep(x, y)) {
          R(c, x, y, 1, 1, y === edge ? "#b8cee6" : x < 272 ? "#ffffff" : "#e3eff9");
        }
      }
    }
    R(c, 216, 74, 112, 3, "#f6fbff");
    R(c, 216, 74, 112, 1, "#ffffff");
    R(c, 216, 77, 112, 1, "#b8cee6");
    for (let x = 220; x < 326; x += 7) R(c, x + (x % 3), 78, 1, 2 + ((x * 5) % 3), "#dcebf7");
    R(c, 290, 35, 18, 3, "#f6fbff");
    R(c, 291, 34, 16, 1, "#ffffff");
  }

  if (sc === "city") {   // buổi tối: đèn trong nhà & đèn hiên sáng rực
    const glow = (x: number, y: number, r: number, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,226,150,${a})`);
      g.addColorStop(1, "rgba(255,226,150,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    glow(246, 108, 30, 0.34);
    glow(296, 108, 30, 0.34);
    glow(271, 92, 14, 0.60);
    R(c, 236, 96, 20, 24, "rgba(255,232,165,.12)");
    R(c, 286, 96, 20, 24, "rgba(255,232,165,.12)");
    disc(c, 272, 63, 6, 6, "#36181c");
    disc(c, 272, 63, 4.5, 4.5, "#fff4c8");
    disc(c, 272, 63, 3, 3, "#ffffff");
    R(c, 271, 58, 2, 11, "#36181c");
    R(c, 267, 62, 11, 1, "#36181c");
    glow(272, 63, 30, 0.50);
    R(c, 271, 89, 1, 1, "#422823");
    R(c, 270, 90, 3, 4, "#fff2b8");
    disc(c, 246, 154, 22, 3, "rgba(255,214,130,.24)");
    disc(c, 296, 154, 22, 3, "rgba(255,214,130,.24)");
  }
}

function houseWindow(c: Ctx, x: number, y: number, kind: "study" | "bed") {   // cửa sổ nhìn vào nội thất thu nhỏ (đồng bộ study.ts & bed.ts)
  const w = 20, h = 24;
  R(c, x - 2, y - 2, w + 4, h + 4, "#422823");
  R(c, x - 2, y - 2, w + 4, 1, "#6b4031");
  if (kind === "study") {
    R(c, x, y, w, h, "#4b2e27");
    for (let px = 4; px < w; px += 5) R(c, x + px, y, 1, h, "#38211e");
    R(c, x, y + 19, w, 5, "#754736");
    R(c, x, y + 19, w, 1, "#422823");
    R(c, x + 7, y + 3, 8, 6, "#d9a452");
    R(c, x + 8, y + 4, 6, 4, "#84b8db");
    R(c, x + 8, y + 7, 6, 1, "#4e8a5c");
    R(c, x + 2, y + 9, 2, 9, "#422823");
    R(c, x + 2, y + 16, 5, 2, "#6b4031");
    R(c, x + 3, y + 18, 1, 3, "#2c1b1a");
    R(c, x + 6, y + 18, 1, 3, "#2c1b1a");
    R(c, x + 8, y + 14, 12, 2, "#966144");
    R(c, x + 8, y + 14, 12, 1, "#c4895d");
    R(c, x + 9, y + 16, 10, 5, "#6b4031");
    R(c, x + 9, y + 16, 10, 1, "#422823");
    R(c, x + 9, y + 12, 4, 2, "#fff4d6");
    R(c, x + 10, y + 12, 1, 2, "#8a3e40");
    R(c, x + 14, y + 11, 3, 3, "#fff4d6");
    R(c, x + 17, y + 12, 1, 1, "#e8d8be");
    R(c, x + 15, y + 9, 1, 2, "rgba(255,244,214,.55)");
    R(c, x, y, w, 6, "rgba(242,213,138,.14)");
  } else {
    R(c, x, y, w, h, "#1c1636");
    for (let px = 3; px < w; px += 6) R(c, x + px, y, 3, h, "#221b40");
    R(c, x, y + 19, w, 5, "#2a2247");
    R(c, x, y + 19, w, 1, "#141224");
    R(c, x + 8, y + 3, 6, 6, "#141224");
    disc(c, x + 11, y + 6, 2, 2, "#f2d58a");
    R(c, x + 1, y + 6, 8, 8, "rgba(242,213,138,.16)");
    R(c, x + 2, y + 13, 6, 9, "#544485");
    R(c, x + 2, y + 13, 6, 1, "#7c7a9e");
    R(c, x + 2, y + 17, 6, 1, "#36295c");
    R(c, x + 4, y + 19, 2, 1, "#f2d58a");
    R(c, x + 4, y + 11, 2, 2, "#966144");
    R(c, x + 3, y + 8, 4, 3, "#f2d58a");
    R(c, x + 8, y + 17, 9, 4, "#36295c");
    R(c, x + 8, y + 14, 8, 4, "#5f529c");
    R(c, x + 8, y + 14, 8, 1, "#9c8fd6");
    R(c, x + 12, y + 12, 4, 2, "#e8e2f5");
    R(c, x + 16, y + 9, 2, 12, "#463673");
  }
  // Rèm trong nhỏ & vệt bóng kính nhẹ
  R(c, x, y, 2, h, "#e8d8be");
  R(c, x + w - 2, y, 2, h, "#d4c2a4");
  R(c, x, y, w, 2, "#b8a48c");
  R(c, x + 3, y + 3, 1, 4, "rgba(255,244,214,.22)");
  // Bậu cửa sổ & bồn hoa
  R(c, x - 3, y + h, w + 6, 3, "#c4895d");
  R(c, x - 3, y + h, w + 6, 1, "#dba66e");
  R(c, x - 2, y + h + 3, w + 4, 4, "#6b4031");
  R(c, x - 2, y + h + 7, w + 4, 1, "rgba(20,18,36,.28)");
  windowGarland(c, x - 2, y + h, w + 4);
}

function windowGarland(c: Ctx, x0: number, sy: number, bw: number) {   // bồn hoa & 2 vòng dây hoa rủ
  const PET = ["#e89284", "#f2d58a", "#c78ae0", "#fff4d6"], LD = "#2f634d", LM = "#4e8a5c", LL = "#8cc26e";
  for (let i = 0; i < bw; i++) {
    const hh = 1 + ((i * 3) % 4 === 1 ? 1 : 0);
    R(c, x0 + i, sy - hh, 1, hh + 1, i % 3 ? LM : LD);
    if (i % 4 === 2) R(c, x0 + i, sy - hh - 1, 1, 1, LL);
  }
  [[2, 0], [7, 1], [12, 2], [17, 0], [21, 1]].forEach(([dx, k]) => {
    const fx = x0 + dx, fy = sy - 3, col = PET[k];
    R(c, fx, fy - 1, 1, 3, col);
    R(c, fx - 1, fy, 3, 1, col);
    R(c, fx, fy, 1, 1, k === 1 ? "#fff4d6" : "#f2d58a");
  });
  const half = (bw - 1) >> 1;
  for (let s = 0; s < 2; s++) {
    for (let t = 0; t <= half; t++) {
      const xx = x0 + s * half + t, yy = sy + 3 + Math.round(3 * Math.sin((Math.PI * t) / half));
      R(c, xx, yy, 1, 2, t % 2 ? LM : LD);
      if (t % 3 === 1) R(c, xx, yy - 1, 1, 1, LL);
      if (t === 2 || t === half - 2) R(c, xx, yy + 1, 1, 1, PET[(s + t) % 3]);
      if (t === half >> 1) {
        R(c, xx - 1, yy + 1, 3, 1, PET[s ? 2 : 0]);
        R(c, xx, yy, 1, 3, PET[s ? 2 : 0]);
        R(c, xx, yy + 1, 1, 1, "#f2d58a");
      }
    }
  }
  [0, half, half * 2].forEach(dx => {
    R(c, x0 + dx, sy + 2, 1, 2, "#e89284");
    R(c, x0 + dx, sy + 3, 1, 1, "#f2d58a");
  });
}

/* ---------- Cây lớn (vẽ 1 lần vào canvas riêng 320×180 theo toạ độ gốc, rồi đặt vào cảnh) ---------- */
const TREE_DX = 26, TREE_DY = -6;   // dời cây: thân đứng đúng chỗ cũ (x≈207), cành xích đu đi qua 2 điểm treo dây
let treeArt: { cv: HTMLCanvasElement; top: number[] } | null = null;

function getTreeArt() {
  if (treeArt) return treeArt;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const Palette = {   // bảng màu hue-shifted ấm-lạnh hài hòa với FocuSpace-v2
    trunkShadow: "#2e201e", trunkDark: "#4e382e", trunkMid: "#735645", trunkLight: "#a3836b", trunkHighlight: "#c4a68b",
    foliageDeep: "#25573c", foliageDark: "#387846", foliageMid: "#569e4f", foliageLight: "#85c260", foliageBright: "#bde37d",
  };

  function makeRng(seed: number) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = makeRng(2026);
  const rr = (a: number, b: number) => a + rnd() * (b - a);
  const px = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function ell(cx: number, cy: number, rx: number, ry: number, c: string) {
    cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.max(1, Math.round(ry));
    ctx.fillStyle = c;
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 0.5)));
      ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    }
  }

  function hash2(ix: number, iy: number, s: number) {
    let n = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967295;
  }

  function vnoise(x: number, y: number, s: number) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  const leafNoise = (x: number, y: number) => 0.45 * vnoise(x / 3, y / 2, 1) + 0.35 * vnoise(x / 6, y / 4, 2) + 0.2 * vnoise(x / 13, y / 9, 3);
  const LEAF = [Palette.foliageDeep, Palette.foliageDark, Palette.foliageMid, Palette.foliageLight, Palette.foliageBright];
  const BIG = [
    [62, 46, 10], [78, 42, 12], [96, 34, 13], [114, 24, 14], [132, 34, 11], [148, 16, 13], [160, 30, 17],
    [178, 14, 13], [190, 32, 16], [206, 22, 14], [222, 32, 13], [238, 26, 13], [252, 38, 11], [266, 42, 8],
  ];
  const CROWN_TOP = [[52, 46], [64, 36], [84, 26], [108, 17], [138, 11], [172, 8], [204, 10], [230, 17], [246, 26], [256, 36]];
  const CROWN_BOT = [[52, 50], [66, 57], [92, 61], [122, 62], [150, 60], [182, 62], [212, 58], [238, 52], [256, 40]];

  function curveY(pts: number[][], x: number) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        let f = (x - a[0]) / (b[0] - a[0]);
        f = f * f * (3 - 2 * f);
        return a[1] + (b[1] - a[1]) * f;
      }
    }
    return pts[pts.length - 1][1];
  }

  const CW = 320, CH = 70;
  const LIGHT = (() => { const v = [-0.75, -0.55, 0.45], m = Math.hypot(v[0], v[1], v[2]); return [v[0] / m, v[1] / m, v[2] / m]; })();
  const crown: boolean[] = new Array(CW * CH).fill(false);
  const info: (Normal | null)[] = new Array(CW * CH).fill(null);

  for (let x = 52; x <= 256; x++) {
    const top = curveY(CROWN_TOP, x) + (vnoise(x / 18, 0, 6) - 0.5) * 10 + (vnoise(x / 7, 0, 7) - 0.5) * 5;
    const bot = curveY(CROWN_BOT, x) + (vnoise(x / 15, 0, 8) - 0.5) * 10 + (vnoise(x / 6, 0, 9) - 0.5) * 5;
    for (let y = 0; y < CH; y++) {
      const j = (vnoise(x / 2.2, y / 1.8, 5) - 0.5) * 5;
      if (y < top + j || y > bot + j * 0.8) continue;
      let best = -1e9, bn: Normal | null = null;
      for (const b of BIG) {
        const dx = (x - b[0]) / b[2], dy = (y - b[1]) / (b[2] * 0.9), q = 1 - (dx * dx + dy * dy);
        if (q > best) {
          best = q;
          const m = Math.hypot(dx, dy), s = m > 0.95 ? 0.95 / m : 1;
          bn = { nx: dx * s, ny: dy * s, nz: Math.sqrt(Math.max(0.1, 1 - (dx * s) * (dx * s) - (dy * s) * (dy * s))) };
        }
      }
      crown[y * CW + x] = true; info[y * CW + x] = bn;
    }
  }

  const edgePts: [number, number][] = [];
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      if (!crown[y * CW + x]) continue;
      if (x === 0 || y === 0 || y === CH - 1 || !crown[y * CW + x - 1] || !crown[y * CW + x + 1] || !crown[(y - 1) * CW + x] || !crown[(y + 1) * CW + x]) edgePts.push([x, y]);
    }
  }
  edgePts.forEach(p => { if (hash2(p[0], p[1], 81) < 0.28) crown[p[1] * CW + p[0]] = false; });

  for (let pass = 0; pass < 3; pass++) {
    const rm: number[] = [];
    for (let y = 1; y < CH - 1; y++) {
      for (let x = 1; x < CW - 1; x++) {
        if (!crown[y * CW + x]) continue;
        const n = +crown[y * CW + x - 1] + +crown[y * CW + x + 1] + +crown[(y - 1) * CW + x] + +crown[(y + 1) * CW + x];
        if (n <= 2 && !(crown[(y - 1) * CW + x] && crown[(y + 1) * CW + x])) rm.push(y * CW + x);
      }
    }
    rm.forEach(i => { crown[i] = false; });
  }

  const T0 = new Array(CW).fill(-1), B0 = new Array(CW).fill(-1);
  for (let x = 0; x < CW; x++) {
    for (let y = 0; y < CH; y++) if (crown[y * CW + x]) { if (T0[x] < 0) T0[x] = y; B0[x] = y; }
  }
  const lamb = (n: Normal) => Math.max(0, n.nx * LIGHT[0] + n.ny * LIGHT[1] + n.nz * LIGHT[2]);
  const depthT = (x: number, y: number) => Math.min(1, Math.max(0, (y - T0[x]) / (B0[x] - T0[x] + 1)));

  const LIMBS: { p: number[][]; t0: number; t1: number; axis: "col" | "row"; depth: number }[] = [
    { p: [[190, 67], [206, 58], [224, 53], [244, 42]], t0: 10, t1: 4, axis: "col", depth: 3 },
    { p: [[181, 64], [181, 50], [178, 36], [176, 20]], t0: 17, t1: 5, axis: "row", depth: 2 },
    { p: [[178, 48], [165, 42], [150, 32], [138, 18]], t0: 7, t1: 2, axis: "col", depth: 2 },
    { p: [[184, 46], [198, 38], [212, 30], [224, 24]], t0: 7, t1: 2, axis: "col", depth: 2 },
    { p: [[172, 34], [166, 26], [160, 18], [158, 12]], t0: 4, t1: 2, axis: "row", depth: 2 },
    { p: [[180, 30], [188, 22], [196, 17], [204, 14]], t0: 4, t1: 2, axis: "row", depth: 2 },
    { p: [[226, 53], [236, 50], [244, 42], [248, 38]], t0: 5, t1: 2, axis: "col", depth: 2 },
    { p: [[230, 52], [230, 42], [234, 36], [236, 31]], t0: 4, t1: 2, axis: "row", depth: 2 },
    { p: [[180, 67], [150, 60], [112, 72], [84, 48]], t0: 16, t1: 4, axis: "col", depth: 3 },
  ];

  function bezAt(p: number[][], t: number): [number, number] {
    const u = 1 - t;
    return [
      u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
      u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
    ];
  }

  const limbPts: [number, number][] = [], nodes: { x: number; y: number }[] = [];
  LIMBS.forEach(L => {
    for (let i = 0; i <= 60; i++) { const q = bezAt(L.p, i / 60); limbPts.push(q); if (i % 4 === 0) nodes.push({ x: q[0], y: q[1] }); }
  });

  const srng = makeRng(77), sr = (a: number, b: number) => a + srng() * (b - a);
  const twigs: [number, number, number, number, number][] = [], pads: Pad[] = [];
  const inCrown = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < CW && y < CH && crown[y * CW + x]; };
  const normAng = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

  function grow(x: number, y: number, ang: number, len: number, depth: number) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    if (!inCrown(x2, y2)) { pads.push({ x, y, r: sr(6, 8) }); return; }
    twigs.push([x, y, x2, y2, depth >= 2 ? 2 : 1]);
    nodes.push({ x: x2, y: y2 });
    if (depth === 0) { pads.push({ x: x2, y: y2, r: sr(8, 12) }); return; }
    pads.push({ x: x2, y: y2, r: sr(6, 8) });
    for (let i = 0; i < 2; i++) {
      let a = normAng(ang + (i === 0 ? -1 : 1) * sr(0.45, 0.85));
      a = a + normAng(-Math.PI / 2 - a) * 0.12;
      grow(x2, y2, a, len * 0.8, depth - 1);
    }
  }

  LIMBS.forEach(L => {
    for (let t = 0.22; t <= 0.98; t += 0.17) {
      const a = bezAt(L.p, t), b = bezAt(L.p, Math.min(1, t + 0.02));
      const tang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      [-1, 1].forEach(s => {
        let ang = tang + s * sr(0.5, 0.95);
        if (Math.sin(ang) > 0.35) ang = -ang;
        grow(a[0], a[1], ang, sr(10, 14), L.depth);
      });
    }
  });

  const covered = (x: number, y: number) => pads.some(p => { const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85); return dx * dx + dy * dy < 0.85; });
  for (let y = 0; y < CH; y += 3) {
    for (let x = 40; x < 290; x += 3) {
      if (!crown[y * CW + x] || hash2(x, y, 91) < 0.12 || covered(x, y)) continue;
      let nb = nodes[0], bd = 1e9;
      for (const n of nodes) { const d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; nb = n; } }
      twigs.push([nb.x, nb.y, x, y, 1]);
      nodes.push({ x, y });
      pads.push({ x, y, r: sr(7, 10) });
    }
  }

  LIMBS.slice(1, -1).forEach(L => {
    for (let t = 0.35; t <= 1.0; t += 0.13) {
      const q = bezAt(L.p, t);
      [-4, 4].forEach(o => { if (inCrown(q[0] + o, q[1])) pads.push({ x: q[0] + o, y: q[1] + sr(-2, 2), r: sr(7, 9), tip: true }); });
    }
  });
  for (let t = 0.88; t <= 1.0; t += 0.05) {
    const q = bezAt(LIMBS[LIMBS.length - 1].p, t);
    pads.push({ x: q[0] - 1, y: q[1] - 1, r: sr(7, 9), tip: true });
  }
  for (let t = 0.8; t <= 1.0; t += 0.07) {
    const q = bezAt(LIMBS[0].p, t);
    pads.push({ x: q[0] + 1, y: q[1] - 1, r: sr(7, 9), tip: true });
  }

  pads.forEach((p, i) => {
    p.id = i;
    const nearLimb = limbPts.some(q => (q[0] - p.x) * (q[0] - p.x) + (q[1] - p.y) * (q[1] - p.y) < 7 * 7);
    p.front = p.tip ? true : !nearLimb && hash2(i, 5, 92) > 0.5;
  });

  function paintPads(list: Pad[], b0: number, rimW: number, lampW: number) {
    const owner: number[] = new Array(CW * CH).fill(-1);
    list.slice().sort((a, b) => b.y - a.y).forEach(p => {
      for (let y = Math.max(0, Math.floor(p.y - p.r * 1.8)); y <= Math.min(CH - 1, Math.ceil(p.y + p.r * 1.8)); y++) {
        for (let x = Math.max(0, Math.floor(p.x - p.r * 1.8)); x <= Math.min(CW - 1, Math.ceil(p.x + p.r * 1.8)); x++) {
          if (!crown[y * CW + x]) continue;
          const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85);
          const e = 0.8 + 0.4 * vnoise(x / 2.3 + p.id! * 7, y / 1.9 + p.id! * 3, 5);
          if (dx * dx + dy * dy < e * e) owner[y * CW + x] = p.id!;
        }
      }
    });
    const tone: number[] = new Array(CW * CH).fill(-1);
    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW; x++) {
        const id = owner[y * CW + x];
        if (id < 0) continue;
        const p = pads[id];
        const above = y > 0 ? owner[(y - 1) * CW + x] : -1;
        const ul1 = y > 0 && x > 0 ? owner[(y - 1) * CW + x - 1] : -1;
        const ul3 = y > 2 && x > 2 ? owner[(y - 3) * CW + x - 3] : -1;
        const below = y < CH - 1 ? owner[(y + 1) * CW + x] : -1;
        const rimTop = Math.max(0, 1 - (y - T0[x]) / 5);
        const lamp = y > 34 ? Math.max(0, 1 - Math.hypot(x - 267, y - 61) / 42) : 0;
        const nx = (x - p.x) / (p.r * 1.25), ny = (y - p.y) / (p.r * 0.85);
        const lp = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + 0.55 * Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)));
        const jag = (((x * 3 + y * 2) % 4) - 1.5) * 0.045 + (hash2(x, y, 55) - 0.5) * 0.10;
        const pv = (hash2(p.id!, 9, 93) - 0.5) * 0.22;
        let v = b0 + 0.30 * lamb(info[y * CW + x]!) + 1.0 * (lp - 0.55) + pv + jag + rimW * rimTop + lampW * lamp - 0.08 * depthT(x, y);
        if (ul1 === -1) v += 0.20;
        else if (ul1 !== id) v -= 0.18;
        else if (ul3 !== id) v -= 0.10;
        if (above !== -1 && above !== id) v -= 0.16;
        if (below !== id) v -= 0.30;
        const k = v < 0.14 ? 0 : v < 0.34 ? 1 : v < 0.54 ? 2 : v < 0.74 ? 3 : 4;
        tone[y * CW + x] = k;
        px(x, y, 1, 1, LEAF[k]);
      }
    }
    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW - 1; x++) {
        if (tone[y * CW + x] < 0 || tone[y * CW + x + 1] < 0 || hash2(x, y, 72) < 0.97) continue;
        const k = tone[y * CW + x];
        px(x, y, 2, 1, LEAF[k >= 2 ? Math.min(4, k + 1) : Math.max(0, k - 1)]);
      }
    }
  }

  // Lớp lá sau cành
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      if (!crown[y * CW + x]) continue;
      const v = 0.12 + 0.30 * lamb(info[y * CW + x]!) + 0.35 * (leafNoise(x, y) - 0.5) - 0.15 * depthT(x, y);
      px(x, y, 1, 1, LEAF[v < 0.08 ? 0 : v < 0.20 ? 1 : v < 0.34 ? 2 : 3]);
    }
  }
  paintPads(pads.filter(p => !p.front), 0.15, 0.15, 0.2);

  // Thân cây uốn nhẹ, loe gốc
  const trunkCX = (y: number) => 181 + 3 * Math.sin(y / 18);
  const trunkW = (y: number) => (y < 160 ? Math.max(18, 20 + (y - 70) * 0.17) : 35 + Math.pow(y - 160, 1.6) * 0.18);
  for (let y = 56; y < 172; y++) {
    const w = Math.round(trunkW(y));
    const x0 = Math.round(trunkCX(y) - w / 2);
    const lit = Math.round(w * 0.25);
    px(x0, y, w, 1, Palette.trunkDark);
    px(x0 + w - Math.round(w * 0.28), y, Math.round(w * 0.28), 1, Palette.trunkShadow);
    px(x0, y, lit, 1, Palette.trunkMid);
    px(x0, y, Math.round(lit * 0.45), 1, Palette.trunkLight);
  }
  for (let i = 0; i < 26; i++) {
    const t = rr(-0.45, 0.42), y0 = Math.round(rr(66, 168)), len = Math.round(rr(6, 18));
    const col = t > 0.2 ? Palette.trunkShadow : t < -0.2 ? Palette.trunkMid : t < 0.25 ? Palette.trunkShadow : Palette.trunkDark;
    for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) + t * trunkW(y), y, 1, 1, col);
  }
  for (let i = 0; i < 12; i++) {
    const y0 = Math.round(rr(66, 168)), len = Math.round(rr(5, 14));
    for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) - trunkW(y) / 2 + 0.5, y, 1, 1, Palette.trunkHighlight);
  }

  // Cành chính Bezier
  function limb(p: number[][], t0: number, t1: number, axis: "col" | "row") {
    const spans: Record<number, { minor: number; th: number }> = {};
    for (let i = 0; i <= 400; i++) {
      const t = i / 400, u = 1 - t;
      const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0];
      const y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
      const major = Math.round(axis === "col" ? x : y), minor = axis === "col" ? y : x;
      spans[major] = { minor, th: t0 + (t1 - t0) * Math.pow(t, 0.9) };
    }
    const put = (maj: number, min: number, len: number, col: string) => (axis === "col" ? px(maj, min, 1, len, col) : px(min, maj, len, 1, col));
    Object.keys(spans).forEach(k => {
      const maj = +k, s = spans[maj];
      const lo = Math.round(s.minor - s.th / 2), hi = Math.round(s.minor + s.th / 2), n = hi - lo + 1;
      const edge = n >= 7 ? 2 : 1;
      put(maj, lo, n, Palette.trunkDark);
      put(maj, lo, edge, Palette.trunkMid);
      if (n >= 9) put(maj, lo, 1, Palette.trunkLight);
      put(maj, hi - edge + 1, edge, Palette.trunkShadow);
      if (n >= 5 && hash2(maj, 7, 11) > 0.82) put(maj, lo + Math.floor(n / 2), 1, Palette.trunkShadow);
    });
  }
  LIMBS.forEach(L => limb(L.p, L.t0, L.t1, L.axis));

  // Mắt gỗ & rễ nổi
  ell(176, 130, 2, 3, Palette.trunkShadow);
  px(178, 131, 1, 2, Palette.trunkLight);
  (
    [
      [0.85, Palette.trunkShadow, 2],
      [0.5, Palette.trunkShadow, 1],
      [-0.05, Palette.trunkShadow, 1],
      [-0.45, Palette.trunkLight, 2],
      [-0.85, Palette.trunkMid, 1],
    ] as [number, string, number][]
  ).forEach(([f, col, wd]) => {
    for (let y = 158; y < 172; y++) px(trunkCX(y) + (f * trunkW(y)) / 2, y, wd, 1, col);
  });
  for (let i = 0; i < 14; i++) { rr(150, 178); rr(0, 8); }

  // Lớp lá trước cành
  paintPads(pads.filter(p => p.front), 0.52, 0.45, 0.6);

  function clumpy(x: number, y: number) {
    const cx0 = Math.floor(x / 11), cy0 = Math.floor(y / 7);
    let best: { nx: number; ny: number; d: number } | null = null, bd = 1e9;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const gx = cx0 + i, gy = cy0 + j;
        if (hash2(gx, gy, 41) < 0.35) continue;
        const cell = { x: gx * 11 + hash2(gx, gy, 42) * 8, y: gy * 7 + hash2(gx, gy, 43) * 5, rx: 4 + hash2(gx, gy, 44) * 3, ry: 2.5 + hash2(gx, gy, 45) * 1.5 };
        const nx = (x - cell.x) / cell.rx, ny = (y - cell.y) / cell.ry, d = nx * nx + ny * ny;
        const e = 0.85 + 0.35 * vnoise(x / 1.7 + gx * 3, y / 1.5 + gy * 5, 6);
        if (d < e && d < bd) { bd = d; best = { nx, ny, d }; }
      }
    }
    if (!best) return hash2(x, y, 46) < 0.04 ? LEAF[1] : LEAF[0];
    const v = -0.6 * best.ny - 0.3 * best.nx + 0.3 * (1 - best.d) + (hash2(x, y, 47) - 0.5) * 0.15;
    return v > 0.55 ? LEAF[3] : v > 0.15 ? LEAF[2] : LEAF[1];
  }

  const coverBot: Record<number, number> = {};
  [LIMBS[LIMBS.length - 1], LIMBS[0]].forEach(L => {
    const cover = new Map<number, [number, number]>();
    for (let i = 0; i <= 400; i++) {
      const t = i / 400, q = bezAt(L.p, t), th = L.t0 + (L.t1 - L.t0) * t;
      const x = Math.round(q[0]);
      if (x < 84 || x > 232 || (x > 166 && x < 194)) continue;
      const top = Math.round(q[1] - th / 2), mid = Math.round(q[1] - th * 0.02);
      const prev = cover.get(x);
      if (!prev || mid > prev[1]) cover.set(x, [top - 1, mid]);
    }
    const img = ctx.getImageData(0, 0, 320, CH).data;
    const leafSet = new Set(LEAF);
    const hex = (x: number, y: number) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
    cover.forEach(([top0, mid], x) => {
      let top = top0;
      const bottom = mid + (hash2(x, 7, 17) < 0.35 ? 1 : 0) - (hash2(x, 8, 18) < 0.3 ? 1 : 0);
      let t2 = top;
      for (let k = 1; k <= 6 && top - k > 0; k++) if (leafSet.has(hex(x, top - k))) { t2 = top - k + 1; break; }
      top = t2;
      coverBot[x] = bottom;
      for (let y = top; y <= bottom; y++) px(x, y, 1, 1, clumpy(x, y));
    });
  });

  {
    const xl = 166, xr = 194, yl = coverBot[xl - 1] ?? coverBot[xl - 2], yr = coverBot[xr + 1] ?? coverBot[xr + 2];
    for (let x = xl - 2; x <= xr + 2; x++) {
      const f = (x - xl) / (xr - xl), bot = Math.round(yl + (yr - yl) * Math.min(1, Math.max(0, f))) + (hash2(x, 9, 25) < 0.3 ? 1 : 0);
      for (let y = bot - 9; y <= bot; y++) px(x, y, 1, 1, clumpy(x, y));
    }
  }
  {
    const img = ctx.getImageData(0, 0, 320, CH).data, bright = new Set([LEAF[2], LEAF[3], LEAF[4]]);
    const hex = (x: number, y: number) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
    for (let x = 146; x <= 200; x++) {
      for (let y = 40; y <= 58; y++) {
        if (!bright.has(hex(x, y))) continue;
        px(x, y, 1, 1, clumpy(x, y));
      }
    }
  }

  px(trunkCX(171) - trunkW(171) / 2, 171, Math.round(trunkW(171)), 1, Palette.trunkShadow);
  px(189, 66, 1, 5, Palette.trunkDark);
  px(189, 71, 1, 2, Palette.trunkShadow);
  const top = T0.map(y => (y < 0 ? -1 : y + TREE_DY));
  return (treeArt = { cv, top });
}

/** Hình cây lớn (canvas 320×180 theo toạ độ gốc) và độ dời khi đặt vào cảnh — trang /design dùng để thử bóng đổ. */
export function treeSilhouette(): { cv: HTMLCanvasElement; dx: number; dy: number } {
  return { cv: getTreeArt().cv, dx: TREE_DX, dy: TREE_DY };
}

/** Cây lớn với tán tô theo cảnh (PRD v6.18): một khối, texture nhúm lá, màu theo CANOPY_LOOK — cache theo cảnh. */
const sceneTree = new Map<TreeScene, HTMLCanvasElement>();
function treeArtFor(sc: TreeScene): HTMLCanvasElement {
  const hit = sceneTree.get(sc);
  if (hit) return hit;
  const src = getTreeArt().cv, cv = document.createElement("canvas");
  cv.width = src.width; cv.height = src.height;
  const ctx = cv.getContext("2d")!, h = 72;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, W, h), d = img.data;
  const hex = (i: number) => "#" + [0, 1, 2].map(k => d[i * 4 + k].toString(16).padStart(2, "0")).join("");
  const leaf = new Uint8Array(W * h), solid = new Uint8Array(W * h);
  for (let i = 0; i < W * h; i++) if (d[i * 4 + 3] === 255) { solid[i] = 1; if (LEAF_CLASSIC.includes(hex(i))) leaf[i] = 1; }
  const look = CANOPY_LOOK[sc], tone = canopyTones(leaf, solid, W, h, look);
  const rgb = look.palette.map(c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)));
  for (let i = 0; i < W * h; i++) if (tone[i] >= 0) [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = rgb[tone[i]];
  ctx.putImageData(img, 0, 0);
  sceneTree.set(sc, cv);
  return cv;
}

function drawTreeFg(c: Ctx, sc: TreeScene, art?: HTMLCanvasElement) {
  const t = getTreeArt();
  c.drawImage(art ?? treeArtFor(sc), TREE_DX, TREE_DY);
  if (sc === "glacier") {
    t.top.forEach((y, x) => {
      if (y >= 0) {
        const d = 2 + ((x * 7) % 5 > 2 ? 1 : 0);
        R(c, x + TREE_DX, y, 1, d, "#f6fbff");
        R(c, x + TREE_DX, y, 1, 1, "#ffffff");
        R(c, x + TREE_DX, y + d, 1, 1, "#b8cee6");
      }
    });
  }
}

export function drawApples(c: Ctx) {   // táo chín to (8×7) trên tán cây — vẽ ở lớp trên cùng, đè lên dây xích đu
  [[94, 34], [116, 24], [130, 46], [150, 30], [166, 46], [210, 38], [226, 30]].forEach(([x0, y0]) => {
    const x = x0 + 12, y = y0 + 6;
    R(c, x + 3, y - 3, 1, 3, "#422823");
    R(c, x + 4, y - 3, 3, 2, "#2f634d");
    R(c, x + 5, y - 4, 2, 1, "#85c260");
    R(c, x + 1, y, 6, 7, "#cc3b3b");
    R(c, x, y + 1, 8, 5, "#cc3b3b");
    R(c, x + 3, y, 2, 1, "#7d222c");
    R(c, x + 1, y + 1, 2, 2, "#ff9682");
    R(c, x + 1, y + 1, 1, 1, "#fff4d6");
    R(c, x + 1, y + 3, 1, 1, "#ff9682");
    R(c, x + 6, y + 3, 1, 3, "#7d222c");
    R(c, x + 2, y + 6, 4, 1, "#7d222c");
    R(c, x + 5, y + 5, 1, 1, "#7d222c");
  });
}

function drawForegroundOut(c: Ctx, sc: OutScene, treeShadow?: TreeShadow, treeArt?: HTMLCanvasElement) {
  if (sc === "beach") {
    palm(c, 24, 131, 74, 1, 1.4, true);
    palm(c, 66, 139, 112, -1, 1.7, true);
    palm(c, 24, 131, 74, 1, 1.4);
    palm(c, 66, 139, 112, -1, 1.7);
    drawSandCastle(c, 112, 151);
  }
  if (sc === "hill") drawHillPath(c);
  else if (sc !== "glacier") {
    const stones =
      sc === "beach"
        ? [[250, 160, 7], [236, 167, 7], [222, 172, 8], [206, 176, 8]]
        : [[272, 160, 8], [250, 170, 8], [220, 176, 8], [188, 175, 8], [160, 168, 7]];
    stones.forEach(([x, y, rx]) => {
      disc(c, x, y + 0.5, rx, 2.5, "#877a66");
      disc(c, x, y, rx, 2.3, "#a8987e");
      disc(c, x - 0.5, y - 0.5, rx - 1.2, 1.8, "#c7b79a");
    });
  }
  if (sc !== "beach") (treeShadow ?? ((cc, s) => paintTreeShadow(cc, s as Exclude<OutScene, "beach">, treeSilhouette())))(c, sc);   // bóng tán cây (PRD v6.17), trước nhà để nhà che
  drawHouseFg(c, sc);
  if (sc !== "beach") drawTreeFg(c, sc, treeArt);
  else drawSurfboard(c);
}

/** Lớp tĩnh: trời, khung cảnh phía sau, mặt đất, vật chạy ngang cuối cảnh (hàng rào rừng). */
export function drawOutStatic(c: Ctx, { scene }: { scene: OutScene }): void {
  drawSky(c, scene);
  drawSceneBack(c, scene);
  drawGround(c, scene);
  drawSceneFront(c, scene);
}

/** Vẽ bóng cây lớn thay cho bóng mặc định treeShadow.ts (vẽ trước nhà gỗ, sau lối đi) — trang /design dùng để so sánh. */
export type TreeShadow = (c: Ctx, sc: OutScene) => void;

/**
 * Tiền cảnh tĩnh: lối đi, nhà gỗ, cây lớn (hoặc dừa, lâu đài cát, ván lướt ở bãi biển).
 * treeShadow, treeArt: thay bóng / hình cây mặc định — chỉ trang /design dùng để so sánh phương án.
 */
export function drawOutForeground(c: Ctx, { scene, treeShadow, treeArt }: { scene: OutScene; treeShadow?: TreeShadow; treeArt?: HTMLCanvasElement }): void {
  drawForegroundOut(c, scene, treeShadow, treeArt);
}

export function drawOutLight(c: Ctx, { scene, frame: f }: OutLightEnv): void {
  const tint = { city: "18,18,58", forest: "36,84,58", beach: "255,172,118", glacier: "255,194,132", hill: "255,244,214" }[scene];
  const tA = { city: 0.30, forest: 0.07, beach: 0.10, glacier: 0.07, hill: 0.04 }[scene];
  c.clearRect(0, 0, 160, 90);
  c.fillStyle = `rgba(${tint},${tA})`;
  c.fillRect(0, 0, 160, 90);
  const g = c.createRadialGradient(80, 48, 30, 80, 48, 100);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,12,20,.36)");
  c.fillStyle = g;
  c.fillRect(0, 0, 160, 90);

  if (scene === "city") {   // tối: đục lỗ sáng + thêm quầng ấm quanh cửa sổ nhà và đèn đường
    c.globalCompositeOperation = "destination-out";
    const hole = (x: number, y: number, r: number, a: number) => {
      const g2 = c.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, `rgba(0,0,0,${a})`);
      g2.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g2;
      c.fillRect(0, 0, 160, 90);
    };
    hole(123, 54, 22, 0.72);
    hole(148, 54, 22, 0.72);
    hole(136, 32, 15, 0.95);
    [24, 82, 140, 198, 256, 314].forEach(x => hole(x / 2, 43, 15, 0.85));

    c.globalCompositeOperation = "source-over";
    const warm = (x: number, y: number, r: number, a: number) => {
      const g2 = c.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, `rgba(242,213,138,${a})`);
      g2.addColorStop(1, "rgba(242,213,138,0)");
      c.fillStyle = g2;
      c.fillRect(0, 0, 160, 90);
    };
    warm(123, 54, 20, 0.12);
    warm(148, 54, 20, 0.12);
    warm(136, 32, 14, 0.16);
    [24, 82, 140, 198, 256, 314].forEach(x => warm(x / 2, 43, 14, 0.10));
  } else {
    if (scene === "beach") {
      const sg = c.createRadialGradient(49, 38, 0, 49, 38, 36);
      sg.addColorStop(0, "rgba(255,232,168,.16)");
      sg.addColorStop(1, "rgba(255,232,168,0)");
      c.fillStyle = sg;
      c.fillRect(0, 0, 160, 90);
    }
    for (let i = 0; i < 8; i++) {
      c.fillStyle = `rgba(255,248,208,${0.05 + 0.04 * Math.sin(f * 0.2 + i)})`;
      c.fillRect(62 + ((i * 7) % 28), 66 + ((i * 5) % 14), 3, 1);
    }
  }
}