/**
 * Phông sau Sân vườn: trời, mặt trời, dãy nhà, rừng, biển, núi băng, đồi (vẽ trước mặt đất).
 * Hằng số ở đây (HZ, CLOUDS, CITY, CARS, ety, hillTop) lớp hoạt hoạ outAnim.ts dùng chung.
 */
import { W } from "../../core/config";
import { R, disc, rng, type Ctx } from "../../core/pixel";
import { forestPine, glacierPine } from "./outShapes";

export type OutScene = "city" | "forest" | "beach" | "glacier" | "hill";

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

export function drawSky(c: Ctx, sc: OutScene) {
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

export function mtnAt(x: number): [number, number, number] {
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

export const mtnSnow = (x: number, h: number, sr: number) => Math.max(3, Math.round(h * sr + 2 * Math.sin(x * 0.4)));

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

export function drawSceneBack(c: Ctx, sc: OutScene) {
  ({ city: drawSceneCity, forest: drawSceneForest, beach: drawSceneBeach, glacier: drawSceneGlacier, hill: drawSceneHill })[sc](c);
}
