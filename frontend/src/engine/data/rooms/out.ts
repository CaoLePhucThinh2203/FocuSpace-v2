/**
 * Hình Sân vườn (chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e), khối "SÂN VƯỜN"; Bước 4b-2). Hợp đồng hàm: docs/ENGINE-REFACTOR.md mục 4b.
 * - drawOutStatic: trời + khung cảnh phía sau + mặt đất (lớp tĩnh, vẽ lại khi đổi cảnh)
 * - drawOutForeground: nhà gỗ + cây lớn + vật tiền cảnh (engine vẽ vào fgCache)
 * - drawOutLight: lớp ánh sáng 160×90 mỗi nhịp
 * Hoạt hoạ khung cảnh (mây, xe, sóng, chim, người trên xích đu, lá, tuyết, khói) vẫn ở engine, dùng các hằng số / hàm export ở đây.
 */
import { R, disc, rng, type Ctx } from "../../core/pixel";

export type OutScene = "city" | "forest" | "beach" | "glacier" | "hill";
export interface OutLightEnv { scene: OutScene; frame: number }
type Normal = { nx: number; ny: number; nz: number };
type Pad = { x: number; y: number; r: number; tip?: boolean; id?: number; front?: boolean };

const W = 320, H = 180;

export const HZ = 104;                                   // đường chân trời = mép trên mặt đất
const SKY_BANDS: Record<OutScene, string[]> = {
  city:    ["#1a2050", "#262c64", "#3a3878", "#574586", "#80508a", "#b0607f", "#dc7e70", "#f0a470"],   // hoàng hôn tím → tối
  forest:  ["#4aa39a", "#5cb0a6", "#72bdb0", "#8cc9ba", "#a4d4c2", "#b8ddc8", "#c8e5cf", "#d6ecd4"],   // trời xanh ngọc mờ sương
  beach:   ["#2c4a8c", "#4a5fa6", "#7a74b6", "#b58ab4", "#e89ca2", "#f6b68c", "#fbd098", "#fde6b4"],   // bình minh
  glacier: ["#4f8fdc", "#5c9be2", "#6aa6e6", "#7db3ea", "#90c0ee", "#a6cdf0", "#bcd8f2", "#cfe3f4"],
  hill:    ["#6ec0e8", "#7ac8ec", "#88d0ee", "#96d8f0", "#a4dff2", "#b2e4f4", "#c2ebf6", "#d4f1f8"],   // trời xanh nhạt theo ảnh mẫu
};
const SUN: Record<OutScene, [number, number, number, string, string?]> = { city: [28, 28, 5, "#f6f1d8", "230,235,255"], forest: [-40, -40, 1, "#ffffff"], beach: [98, 76, 10, "#ffe9a0", "255,196,130"], glacier: [-40, -40, 1, "#ffffff"], hill: [-40, -40, 1, "#ffffff"] };   // x, y, bán kính, màu
export const CLOUDS: Record<OutScene, [number, number, number, number][]> = {   // [tốc độ, y, rộng, lệch pha]
  city:    [[0.10, 20, 24, 0], [0.16, 44, 18, 120], [0.07, 14, 28, 230]],
  forest:  [[0.05, 18, 26, 40], [0.08, 36, 20, 180]],
  beach:   [[0.09, 16, 26, 0], [0.12, 40, 20, 100], [0.06, 24, 30, 210]],
  glacier: [[0.05, 14, 30, 60], [0.07, 30, 22, 200]],
  hill:    [],   // mây to vẽ riêng trong drawHillAnim
};
const GROUND: Record<OutScene | "cliff", string[]> = {   // hai tông nền xen kẽ, điểm sáng, điểm tối
  city:    ["#2e5a3c", "#356642", "#427850", "#234830"],   // cỏ buổi tối
  forest:  ["#49a444", "#51ae4c", "#67c457", "#2f7e34"],   // cỏ xanh tươi
  beach:   ["#e6d29a", "#dec78c", "#f1e2b4", "#c9b27a"],
  glacier: ["#e6f0f7", "#dce9f2", "#f8fcff", "#bcd2e4"],
  hill:    ["#a8d886", "#9ccf7c", "#c2e69c", "#6fae7a"],   // cỏ đồi xanh sáng, vệt tối xanh ngọc
  cliff:   ["#eef4fa", "#e2ecf6", "#ffffff", "#c3d3e6"],   // tuyết phủ sân núi băng
};
/* Dữ liệu tòa nhà sinh bằng rng cố định (không phải dữ liệu ngoài) */
export const CITY = (() => {
  const r = rng(131), far: { x: number; w: number; h: number }[] = [], near: { x: number; w: number; h: number }[] = [], wins: { x: number; y: number; lit: boolean; ph: number }[] = [];
  for (let x = -4; x < W;) { const w = 10 + (r() * 9 | 0); far.push({ x, w, h: 16 + (r() * 22 | 0) }); x += w + 1; }
  for (let x = -6; x < W;) { const w = 12 + (r() * 12 | 0), h = 24 + (r() * 36 | 0); near.push({ x, w, h }); x += w + (r() * 3 | 0); }
  near.forEach(b => { for (let wx = b.x + 3; wx < b.x + b.w - 3; wx += 4) for (let wy = 96 - b.h + 4; wy < 92; wy += 5) wins.push({ x: wx, y: wy, lit: r() < 0.7, ph: r() * 8 | 0 }); });
  return { far, near, wins };
})();
export const CARS = [{ y: 95, v: 1.7, off: 0, col: "#d9534f" }, { y: 95, v: 1.3, off: 190, col: "#e8b84a" }, { y: 99, v: -1.5, off: 60, col: "#4a8fd0" }, { y: 99, v: -1.1, off: 230, col: "#e8e8ee" }];   // 17/11: cả 2 làn nhích lên 1 px — bánh xe làn trên nằm trên vạch giữa đường, làn dưới không lòi khỏi mép đường

/* ---------- Khối hình dùng lại ---------- */
function drawSky(c: Ctx, sc: OutScene) {
  const b = SKY_BANDS[sc], bh = HZ / b.length;
  b.forEach((col, i) => R(c, 0, Math.floor(i * bh), W, Math.ceil(bh) + 1, col));
  const [sx, sy, sr, col, glow = "255,246,210"] = SUN[sc];
  disc(c, sx, sy, sr + 6, sr + 6, `rgba(${glow},.22)`); disc(c, sx, sy, sr + 3, sr + 3, `rgba(${glow},.32)`); disc(c, sx, sy, sr, sr, col);
}
function fir(c: Ctx, x: number, base: number, h: number, col: string, shade: string, snow: boolean) {   // thông nhiều tầng như ảnh mẫu: mỗi tầng loe ra rồi tầng sau thụt vào; snow = tuyết phủ trên từng tầng
  const n = Math.max(3, Math.round(h / 8)), th = h / n, d = Math.max(1.4, h * 0.24 / (n + 0.7));
  R(c, x - 1, base - 3, 2, 3, "#3a2a1c");
  for (let y = 0; y < h; y++) {
    const tier = Math.min(n - 1, Math.floor(y / th)), t = (y - tier * th) / th;
    const hw = Math.max(1, Math.round(0.6 + tier * d + t * d * 1.9)), lip = t > 0.8 && tier > 0 ? 1 : 0, yy = base - 3 - h + y;
    R(c, x - hw - lip, yy, (hw + lip) * 2 + 1, 1, col);
    R(c, x + ((hw + lip) >> 1), yy, hw + lip - ((hw + lip) >> 1) + 1, 1, shade);
    if (snow && t < 0.42) R(c, x - hw + 1, yy, Math.max(1, hw * 2 - 1), 1, t < 0.2 ? "#ffffff" : "#e4eff9");
  }
}
function palm(c: Ctx, x: number, base: number, h: number, lean: number, k = 1, sh = false) {   // k > 1: cây to hơn (thân dày, tàu lá dài); sh: vẽ bóng = hình cây lật xuống dưới gốc, ép dẹt
  const P: (X: number, Y: number, w: number, hh: number, col: string) => void = sh ? (X, Y, w, hh) => R(c, X, base + (base - Y) * 0.5, w, Math.max(1, Math.round(hh * 0.5)), "#b8955e") : (X, Y, w, hh, col) => R(c, X, Y, w, hh, col);
  const tw = k > 1.3 ? 5 : 3, hw = tw >> 1, fs = k > 1.3 ? 3 : 2;
  for (let i = 0; i <= h; i++) {
    const t = i / h, px = x + lean * 10 * k * t * t, py = base - i;
    P(px - hw, py, tw, 1, i % 4 === 0 ? "#6b4a2a" : "#8a6038"); P(px - hw, py, 1, 1, "#a47a48"); if (tw > 3) P(px + hw, py, 1, 1, "#5c3e22");
  }
  const tx = x + lean * 10 * k, ty = base - h;
  [-170, -145, -118, -90, -62, -35, -10].forEach((deg, i) => {
    const a = deg * Math.PI / 180;
    for (let s = 0; s <= 15 * k; s++) P(tx + Math.cos(a) * s * 1.1, ty + Math.sin(a) * s * 0.55 + s * s * 0.045 / k, fs, fs, i % 2 ? "#2f7a3a" : "#3f9448");
  });
  P(tx - hw, ty, tw, 3, "#6b4a2a"); if (k > 1.3) { P(tx - 3, ty + 2, 3, 3, "#5c3e22"); P(tx + 1, ty + 2, 3, 3, "#6b4a2a"); }
}
export function cloud(c: Ctx, x: number, y: number, w: number, col: string, sh: string) {
  R(c, x, y, w, 3, col); R(c, x + 3, y - 2, w - 7, 2, col); R(c, x + 6, y - 3, Math.max(3, w - 14), 1, col); R(c, x + 1, y + 3, w - 2, 1, sh);
}

/* ---------- Khung cảnh phía sau (trước khi vẽ mặt đất) ---------- */
function drawSceneCity(c: Ctx) {   // buổi tối: sao, nhà tối màu, cửa sổ sáng đèn, đèn đường rực
  const sr = rng(132);
  for (let k = 0; k < 46; k++) { const sx = (sr() * W) | 0, sy = (sr() * 50) | 0; R(c, sx, sy, 1, 1, sr() < 0.3 ? "#ffffff" : "#aab4e0"); }
  CITY.far.forEach(b => R(c, b.x, 96 - b.h, b.w, b.h, "#4a4f80"));
  R(c, 36, 30, 10, 66, "#3b4172"); R(c, 40, 20, 2, 10, "#3b4172"); R(c, 41, 15, 1, 5, "#ff6a5a");
  R(c, 98, 40, 12, 56, "#434978"); R(c, 98, 40, 12, 2, "#555c8c");
  CITY.near.forEach(b => { R(c, b.x, 96 - b.h, b.w, b.h, "#2f3562"); R(c, b.x, 96 - b.h, b.w, 2, "#43497a"); R(c, b.x + b.w - 2, 96 - b.h, 2, b.h, "#262b52"); });
  CITY.wins.forEach(w => { if (w.lit) { R(c, w.x - 1, w.y - 1, 4, 4, "rgba(255,214,120,.24)"); R(c, w.x, w.y, 2, 2, "#fff0b0"); } else R(c, w.x, w.y, 2, 2, "#232850"); });
  R(c, 0, 94, W, 2, "#5a5f80"); R(c, 0, 96, W, 8, "#2a2d40"); R(c, 0, 96, W, 1, "#4a4f68");
  for (let x = 4; x < W; x += 20) R(c, x, 100, 10, 1, "#c9b86a");
  for (let x = 24; x < W; x += 58) {   // đèn đường: quầng sáng lớn + vệt sáng trên mặt đường
    R(c, x, 82, 1, 13, "#1c1f33"); R(c, x - 3, 81, 7, 1, "#1c1f33");
    const g = c.createRadialGradient(x, 85, 0, x, 85, 24); g.addColorStop(0, "rgba(255,236,170,.6)"); g.addColorStop(1, "rgba(255,236,170,0)"); c.fillStyle = g; c.fillRect(x - 24, 61, 48, 48);
    R(c, x - 2, 82, 5, 2, "#fff6c8"); R(c, x - 1, 83, 3, 1, "#ffffff");
    R(c, x - 6, 96, 13, 1, "rgba(255,236,170,.4)"); R(c, x - 9, 97, 19, 2, "rgba(255,236,170,.26)"); R(c, x - 11, 99, 23, 2, "rgba(255,236,170,.16)");
  }
}
function drawSceneForest(c: Ctx) {   // rừng thông nhiều lớp mờ sương, theo ảnh mẫu
  const r = rng(141);
  ([["#8fc8b8", "#7db8a8", 94, 44, 26, 12, 0.28], ["#56a595", "#488f82", 99, 40, 26, 14, 0.18], ["#2f7d78", "#256a68", 103, 44, 28, 17, 0.0], ["#1d4663", "#173a54", 107, 48, 32, 24, 0.0]] as [string, string, number, number, number, number, number][]).forEach(([col, sh, base, h0, hr, step, mist]) => {
    for (let x = -6; x < W + 10; x += step) fir(c, x + (r() * step * 0.6 | 0), base, h0 + (r() * hr | 0), col, sh, false);
    if (mist) R(c, 0, 40, W, base - 40, `rgba(214,240,230,${mist})`);
  });
}
function drawSceneBeach(c: Ctx) {
  ["#2f5f9e", "#3f70ac", "#5580b4", "#7090b8", "#9aa0b8", "#c0a8aa", "#e0b49a"].forEach((col, i) => R(c, 0, 76 + i * 4, W, 4, col));
  R(c, 0, 76, W, 1, "#f6c58a"); R(c, 0, 77, W, 2, "rgba(255,214,160,.28)");
}
const MTN: [number, number, number, number][] = [[30, 72, 1.3, 12]];   // núi cao bên trái, đỉnh bo tròn   // [x đỉnh, cao, độ dốc, bán kính bo đỉnh]
const MTN_LOW: [number, number][] = [[92, 0], [99, 6], [106, 13], [113, 26], [116, 30], [123, 35], [132, 36], [146, 37], [148, 34], [152, 30], [159, 29], [165, 23], [172, 13], [182, 0]];   // v4: núi thấp theo phác thảo — sườn trái cong lên, đỉnh bằng, bậc hụt bên phải rồi thoải dần; chân trái chạm chân núi cao thành khe chữ V   // [x, cao]
const MTN_LOW_PX = 139, MTN_LOW_SNOW = 0.3;   // ranh sáng/tối và tỉ lệ tuyết của núi thấp
function mtnAt(x: number): [number, number, number] {
  let h = 0, px = 0, snr = 0.5;
  MTN.forEach(([ax, ah, sl, rr]) => {
    const dx = Math.abs(x - ax), v = ah + sl * (rr - Math.hypot(dx, rr)) + (dx > rr && ah - dx * sl > 2 ? [0, 1, 0, -1, 1, 0, -1, 0][(x + ax) & 7] : 0);   // đỉnh bo theo hypot, gợn nhỏ ở sườn
    if (v > h) { h = v; px = ax; snr = 0.5; }
  });
  for (let i = 0; i < MTN_LOW.length - 1; i++) {
    const [x0, h0] = MTN_LOW[i], [x1, h1] = MTN_LOW[i + 1];
    if (x >= x0 && x <= x1) { const v = h0 + (h1 - h0) * (x - x0) / (x1 - x0); if (v > h) { h = v; px = MTN_LOW_PX; snr = MTN_LOW_SNOW; } break; }
  }
  return [Math.max(0, Math.round(h)), px, snr];
}
const mtnSnow = (x: number, h: number, sr: number) => Math.max(3, Math.round(h * sr + 2 * Math.sin(x * 0.4)));   // bề dày tuyết phủ tính từ đỉnh — dùng chung cho núi và bóng dưới hồ
export function ety(x: number) {   // mép vách núi (đỉnh vách) nơi đặt ngôi nhà
  const P = [[0, 160], [60, 152], [100, 140], [140, 128], [180, 118], [215, 106], [320, 104]];
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return P[i][1] + (P[i + 1][1] - P[i][1]) * t; }
  return 104;
}
function drawSceneGlacier(c: Ctx) {
  for (let x = 0; x < W; x++) {
    const [h, px, sr] = mtnAt(x);
    if (h <= 0) { R(c, x, 101, 1, 5, "#d4e4f0"); continue; }   // bờ hồ xa
    const top = 100 - h, lit = x <= px, sn = mtnSnow(x, h, sr);
    R(c, x, top, 1, sn, lit ? "#fbf4e2" : "#c3d2ec"); R(c, x, top + sn, 1, h - sn + 6, lit ? "#9a7c62" : "#4e5b7c");
    if (h - sn > 5 && (x * 7 + px) % 9 === 0) R(c, x, top + sn, 1, 5, lit ? "#f1e6cf" : "#9fb2d4");
  }
  const r = rng(143), gap = (_x: number) => false;   // v8: bỏ thác nước, rừng thông liền mạch
  for (let x = -4; x < W + 8; x += 8) { const xx = x + (r() * 3 | 0), h = 12 + (r() * 8 | 0); if (!gap(xx)) fir(c, xx, 103, h, "#4a8076", "#3a6a62", true); }   // v4: hạ thấp hàng thông (22–35 → 12–19) để lộ sườn núi thấp
  R(c, 0, 94, W, 8, "rgba(200,220,240,.14)");
  for (let x = 2; x < W + 8; x += 11) { const xx = x + (r() * 4 | 0), h = 17 + (r() * 9 | 0); if (!gap(xx)) fir(c, xx, 108, h, "#1f5048", "#17413b", true); }   // v4: 30–47 → 17–25
}
export function hillTop(x: number) {   // mép trên của đồi cỏ: thấp dần về bên trái, cao ở bên nhà
  const P = [[0, 150], [40, 142], [90, 134], [140, 128], [200, 122], [250, 118], [320, 116]];
  for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) { const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); return Math.round(P[i][1] + (P[i + 1][1] - P[i][1]) * t); }
  return 116;
}
function drawSceneHill(c: Ctx) {   // biển xa lặng sóng, chân trời mờ; mây to vẽ ở lớp hoạt họa
  ["#5a9ccb", "#7cb9de", "#86c0e2", "#90c8e6", "#98cde8", "#a0d2ea", "#94cae8"].forEach((col, i) => R(c, 0, 84 + i * (i ? 4 : 0) - (i ? 3 : 0), W, i === 0 ? 1 : (i === 6 ? 80 : 4), col));
  R(c, 0, 85, W, 2, "rgba(255,255,255,.3)");
  [[40, 110, 22], [60, 117, 14], [30, 124, 16]].forEach(([x, y, w]) => R(c, x, y, w, 1, "rgba(255,255,255,.35)"));   // vệt sáng lặng trên biển
}
function drawSceneBack(c: Ctx, sc: OutScene) { ({ city: drawSceneCity, forest: drawSceneForest, beach: drawSceneBeach, glacier: drawSceneGlacier, hill: drawSceneHill })[sc](c); }

/* ---------- Mặt đất + các vật đè lên mặt đất ---------- */
function drawCliffGround(c: Ctx) {   // hồ núi phía sau và mặt vách núi nơi ngôi nhà đứng
  const p = GROUND.cliff, r = rng(153);
  for (let x = 0; x < W; x++) {   // hồ phản chiếu núi
    const eY = Math.floor(ety(x)); if (x >= 215) continue;
    for (let y = 106; y < eY; y++) R(c, x, y, 1, 1, y < 114 ? "#27496f" : y < 126 ? "#21406a" : y < 140 ? "#1b3860" : "#16305a");
    const [h, px, sr] = mtnAt(x); if (h <= 0) continue;
    const lenR = Math.round((h + 6) * 0.6), lit = x <= px, snH = mtnSnow(x, h, sr), treeR = 7 + ((x * 5) % 3);   // v3: bóng đủ cả đỉnh (bỏ trần 40), tuyết khớp núi, dải bóng thông thấp theo hàng thông mới
    for (let dy = 0; dy < lenR && 106 + dy < eY; dy++) {
      if ((dy + (x >> 2)) % 4 === 3) continue;
      const m = dy / 0.6 - 6, col = dy < treeR ? "#0f2538" : m < h - snH ? (lit ? "#4a4458" : "#2d3d5f") : (lit ? "#c9b896" : "#7f9cc8");
      R(c, x, 106 + dy, 1, 1, col);
    }
  }
  for (let k = 0; k < 24; k++) { const gx = (k * 37) % 120, gy = 108 + ((k * 17) % 22); if (gy < ety(gx) - 2) R(c, gx, gy, 3 + k % 4, 1, k % 3 ? "#e0a050" : "#f0c070"); }   // ánh vàng trên mặt hồ
  for (let x = 0; x < W; x++) {   // mặt cỏ trên vách
    const g = x >= 215 ? HZ : Math.round(ety(x)) + 4;
    for (let y = g; y < H; y++) R(c, x, y, 1, 1, p[Math.floor((y - HZ) / 8) % 2 === 0 ? 0 : 1]);
    if (x < 215) { const e = Math.round(ety(x)); R(c, x, e - 1, 1, 2, "#ffffff"); R(c, x, e + 1, 1, 3, "#8c9aae"); R(c, x, e + 4, 1, 1, "#5a677c"); if (x % 9 === 0) R(c, x, e - 2, 1, 2, "#dfeaf5"); }
  }
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + (r() * 2 | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + (r() * 2 | 0), 1, p[3]);
  for (let k = 0; k < 40; k++) { const fx = r() * W, fy = 112 + r() * 64; R(c, fx, fy, 3 + (k % 3), 1, "#ffffff"); }   // vệt tuyết sáng
}
function drawHillGround(c: Ctx) {   // đồi cỏ cao nhìn ra biển
  const p = GROUND.hill, r = rng(163);
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    for (let y = top; y < H; y += 1) R(c, x, y, 1, 1, p[(y >> 3) % 2]);
    R(c, x, top - 1, 1, 1, "#d2f0a8"); if (x % 5 === 0) R(c, x, top - 3, 1, 2, "#7cbf6a"); if (x % 11 === 3) R(c, x, top - 4, 1, 3, "#b6e08c");
  }
  [[262, 140, 46, 11], [150, 163, 40, 9]].forEach(([x, y, rx, ry]) => { disc(c, x, y, rx, ry, "#6fae7a"); disc(c, x + 2, y + 1, rx * 0.6, ry * 0.55, "#5f9a82"); });
  for (let k = 0; k < 200; k++) R(c, r() * W, 130 + r() * 50, 1 + (r() * 2 | 0), 1, p[2]);
  for (let k = 0; k < 40; k++) { const fx = r() * W, fy = 135 + r() * 40; R(c, fx, fy, 2, 2, ["#f6f0f2", "#f2d36b", "#e8a8c8"][k % 3]); }
}
function drawHillPath(c: Ctx) {   // lối đất hồng từ cửa nhà tới xích đu
  [[272, 160, 9], [262, 165, 10], [250, 170, 10], [236, 174, 10], [220, 176, 10], [204, 176, 10], [188, 175, 10], [173, 172, 10], [160, 168, 9]].forEach(([x, y, rx]) => { disc(c, x, y, rx, 2.8, "#d9b2aa"); disc(c, x, y - 0.5, rx - 1, 2.2, "#e8c8c0"); });   // lối đất vòng phía trước gốc cây rồi dẫn tới xích đu
}
function drawGround(c: Ctx, sc: OutScene) {
  if (sc === "hill") { drawHillGround(c); return; }
  if (sc === "glacier") { drawCliffGround(c); return; }
  const r = rng(151), p = GROUND[sc];
  for (let y = HZ, row = 0; y < H; y += 8, row++) R(c, 0, y, W, 8, p[row % 2]);
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + (r() * 2 | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + (r() * 2 | 0), 1, p[3]);
  R(c, 0, HZ, W, 1, p[3]);
  if (sc === "city" || sc === "forest") for (let k = 0; k < 36; k++) { const fx = r() * W, fy = HZ + 6 + r() * (H - HZ - 8); R(c, fx, fy, 2, 2, ["#e8968a", "#f2d36b", "#f0f0f0", "#c78ae0"][k % 4]); R(c, fx, fy + 2, 1, 1, p[3]); }
  if (sc === "beach") { R(c, 0, HZ, W, 6, "#c9b27a"); R(c, 0, HZ + 6, W, 2, "#d6c08a"); }
}
function drawFence(c: Ctx, base: number) {   // hàng rào gỗ có đầu nhọn chạy ngang cuối rừng
  R(c, 0, base, W, 2, "rgba(0,0,0,.18)");
  for (let x = 0; x < W; x += 6) {
    R(c, x, base - 14, 4, 14, "#c99a5e"); R(c, x, base - 14, 1, 14, "#e0b87a"); R(c, x + 3, base - 14, 1, 14, "#9a6e3e");
    R(c, x + 1, base - 16, 2, 2, "#c99a5e"); R(c, x + 1, base - 16, 1, 1, "#e0b87a");
  }
  R(c, 0, base - 10, W, 2, "#9a6e3e"); R(c, 0, base - 10, W, 1, "#b98a52"); R(c, 0, base - 4, W, 2, "#9a6e3e"); R(c, 0, base - 4, W, 1, "#b98a52");
  for (let x = 2; x < W; x += 48) { R(c, x, base - 19, 5, 19, "#7a5230"); R(c, x, base - 19, 1, 19, "#9a6e3e"); R(c, x - 1, base - 21, 7, 2, "#8a5e34"); }
}
function drawForestFront(c: Ctx) {   // hàng rào chạy ngang cuối rừng
  drawFence(c, HZ + 9);
}
function drawSceneFront(c: Ctx, sc: OutScene) { if (sc === "forest") drawForestFront(c); }

/* ---------- Tiền cảnh: nhà gỗ + cây (vẽ vào fgCache) ---------- */
function drawSandCastle(c: Ctx, cx: number, by: number) {   // lâu đài cát giữa cây dừa và người: 2 tháp bên, tháp giữa cao, cờ nhỏ
  const S = "#d6b878", L = "#ecd7a0", D = "#b4955c";
  disc(c, cx + 2, by + 1, 17, 2.5, "rgba(110,80,40,.3)");   // bóng
  disc(c, cx, by - 1, 15, 3, S);   // ụ cát
  const tower = (x: number, y: number, w: number, h: number) => {
    R(c, x, y, w, h, S); R(c, x, y, 1, h, L); R(c, x + w - 1, y, 1, h, D);   // sáng trái, tối phải
    for (let i = 0; i < w; i += 2) R(c, x + i, y - 2, 1, 2, i ? S : L);   // răng cưa trên đỉnh
  };
  tower(cx - 12, by - 11, 6, 10); tower(cx + 6, by - 11, 6, 10);
  R(c, cx - 6, by - 8, 12, 7, S); R(c, cx - 6, by - 8, 12, 1, L);   // tường nối
  tower(cx - 4, by - 17, 8, 16);
  R(c, cx - 1, by - 5, 2, 4, D); R(c, cx - 10, by - 7, 2, 2, D); R(c, cx + 8, by - 7, 2, 2, D);   // cổng + ô cửa
  R(c, cx, by - 25, 1, 6, "#8a6038"); R(c, cx + 1, by - 25, 4, 2, "#e05a46");   // cờ
}
function drawSurfboard(c: Ctx) {   // ván lướt sóng dựa vào tường trái của nhà, nghiêng 15°
  const bx = 217, by = 152, L = 60, HW = 4, s = Math.sin(15 * Math.PI / 180), co = Math.cos(15 * Math.PI / 180);
  disc(c, bx + 3, by, 7, 1.5, "rgba(80,55,30,.35)");   // bóng dưới chân ván
  for (let y = Math.round(by - L * co); y <= by; y++) {
    const t = (by - y) / co, u = 2 * t / L - 1, hw = Math.round(HW * Math.sqrt(Math.max(0, 1 - (u > 0 ? u * u : u * u * u * u))) + 0.3), cx = Math.round(bx + t * s);
    if (hw < 1) continue;
    R(c, cx - hw, y, hw * 2, 1, "#3fa7c4"); R(c, cx - hw, y, 1, 1, "#2a6f86"); R(c, cx + hw - 1, y, 1, 1, "#7cd0e2");   // thân ván, mép tối trái, mép sáng phải
    R(c, cx, y, 1, 1, (by - y) % 18 < 9 ? "#f6f0e2" : "#e05a46");   // sọc giữa trắng/đỏ
    R(c, cx + hw, y, 1, 1, "rgba(40,20,10,.25)");   // bóng ván in lên tường/cát
  }
}
function drawHouseFg(c: Ctx, sc: OutScene) {
  const x0 = 232, x1 = 312, top = 80, bot = 150;
  R(c, x0 - 3, bot, x1 - x0 + 8, 5, "rgba(0,0,0,.22)");
  for (let x = x0; x < x1; x += 8) { R(c, x, top, 8, bot - top, ((x - x0) / 8) % 2 ? "#a06c42" : "#aa7448"); R(c, x, top, 1, bot - top, "#6b4429"); }
  for (let k = 0; k < 22; k++) R(c, x0 + 2 + ((k * 29) % 76), top + 4 + ((k * 17) % 56), 1, 4, "#8a5a35");
  R(c, x1 - 2, top, 2, bot - top, "#7a4e2c");
  R(c, x0, 143, x1 - x0, 7, "#857b6e"); R(c, x0, 143, x1 - x0, 1, "#a39a8c");
  for (let x = x0 + 4; x < x1; x += 10) R(c, x, 144, 1, 6, "#5f574d");
  for (let k = 0; k < 32; k++) {   // mái ngói
    const y = 46 + k, hw = 4 + Math.round(k * 1.55), xl = 272 - hw, xr = 272 + hw;
    R(c, xl, y, hw * 2 + 1, 1, k % 5 === 4 ? "#4e2220" : k % 2 ? "#7c3b36" : "#86423b");
    if (k % 5 !== 4) for (let x = xl + (k % 2) * 2; x < xr; x += 4) R(c, x, y, 1, 1, "#5e2926");
    R(c, xl, y, 2, 1, "#b0645a"); R(c, xr - 1, y, 2, 1, "#5e2926");
  }
  R(c, 217, 77, 110, 3, "#3e1b19"); R(c, 217, 77, 110, 1, "#6e302b");
  disc(c, 272, 63, 6, 6, "#3e1b19"); disc(c, 272, 63, 4.5, 4.5, "#f6d98a"); R(c, 271, 58, 2, 11, "#3e1b19"); R(c, 267, 62, 11, 1, "#3e1b19");   // cửa sổ tròn trên gác
  R(c, 293, 40, 12, 28, "#8a5a4a"); R(c, 293, 40, 2, 28, "#a47060"); R(c, 303, 40, 2, 28, "#6e4538");   // ống khói
  for (let y = 44; y < 68; y += 4) R(c, 293, y, 12, 1, "#6e4538");
  R(c, 291, 38, 16, 3, "#5a3a30"); R(c, 291, 38, 16, 1, "#7a4e42");
  R(c, 260, 98, 22, 52, "#4e2f1b"); R(c, 262, 100, 18, 50, "#6b4226");   // cửa chính
  for (let x = 266; x < 280; x += 5) R(c, x, 100, 1, 50, "#4e2f1b");
  R(c, 276, 126, 2, 3, "#e0c070"); R(c, 262, 149, 18, 1, "#7a3a35");
  R(c, 258, 150, 26, 3, "#857b6e"); R(c, 254, 153, 34, 3, "#756b5f");
  houseWindow(c, 236, 96, "study"); houseWindow(c, 286, 96, "bed");
  if (sc === "glacier") {   // mái nhà phủ tuyết
    const keep = (x: number, y: number) => (x - 272) ** 2 + (y - 63) ** 2 < 49 || (x >= 293 && x < 305);   // chừa cửa sổ tròn và ống khói
    for (let x = 240; x <= 304; x++) {   // phủ kín nửa trên, mép dưới gợn sóng, viền bóng xanh nhạt
      const hwAt = (y: number) => 4 + Math.round((y - 46) * 1.55), edge = 60 + Math.round(2 * Math.sin(x * 0.45) + 1.5 * Math.sin(x * 0.17 + 1));
      for (let y = 46; y <= edge; y++) if (Math.abs(x - 272) <= hwAt(y) && !keep(x, y)) R(c, x, y, 1, 1, y === edge ? "#bcd2e8" : (x < 272 ? "#f6fbff" : "#e4eff9"));
    }
    R(c, 216, 74, 112, 3, "#f6fbff"); R(c, 216, 77, 112, 1, "#bcd2e8");   // tuyết trên mép mái
    for (let x = 220; x < 326; x += 7) R(c, x + (x % 3), 78, 1, 2 + (x * 5) % 3, "#dceaf6");   // cột băng nhỏ
    R(c, 290, 35, 18, 3, "#f6fbff"); R(c, 291, 34, 16, 1, "#f6fbff");   // tuyết trên ống khói
  }
  if (sc === "city") {   // buổi tối: đèn trong nhà sáng rực
    const glow = (x: number, y: number, r: number, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,226,150,${a})`); g.addColorStop(1, "rgba(255,226,150,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(246, 108, 30, 0.34); glow(296, 108, 30, 0.34); glow(271, 92, 14, 0.6);
    R(c, 236, 96, 20, 24, "rgba(255,232,165,.12)"); R(c, 286, 96, 20, 24, "rgba(255,232,165,.12)");
    disc(c, 272, 63, 6, 6, "#3e1b19"); disc(c, 272, 63, 4.5, 4.5, "#fff6c8"); disc(c, 272, 63, 3, 3, "#ffffff"); R(c, 271, 58, 2, 11, "#3e1b19"); R(c, 267, 62, 11, 1, "#3e1b19"); glow(272, 63, 30, 0.5);   // cửa sổ tròn gác: vẽ khung + kính trước, quầng sáng (0,5) phủ lên sau để khung nhuộm ấm, không nổi cứng trên vùng sáng
    R(c, 271, 89, 1, 1, "#4e2f1b"); R(c, 270, 90, 3, 4, "#fff2b8");   // đèn cửa chính: treo trên tường phía trên cửa, không đè lên khung cửa sổ trái
    disc(c, 246, 154, 22, 3, "rgba(255,214,130,.24)"); disc(c, 296, 154, 22, 3, "rgba(255,214,130,.24)");
  }
}
function houseWindow(c: Ctx, x: number, y: number, kind: "study" | "bed") {   // cửa sổ nhìn thấy bên trong: bàn ghế sách (phòng học) / giường tủ đèn ngủ (phòng ngủ)
  const w = 20, h = 24;
  R(c, x - 2, y - 2, w + 4, h + 4, "#4e2f1b");
  if (kind === "study") {
    R(c, x, y, w, h, "#5a3822"); for (let px = 4; px < w; px += 5) R(c, x + px, y, 1, h, "#4a2c1a");
    R(c, x, y + 19, w, 5, "#784b2b"); R(c, x, y + 19, w, 1, "#4a2e1a");
    R(c, x + 7, y + 3, 8, 6, "#c9a24a"); R(c, x + 8, y + 4, 6, 4, "#9fc3c9"); R(c, x + 8, y + 7, 6, 1, "#5d8a6a");
    R(c, x + 2, y + 9, 2, 9, "#4e2f1b"); R(c, x + 2, y + 16, 5, 2, "#6b4226"); R(c, x + 3, y + 18, 1, 3, "#3a2216"); R(c, x + 6, y + 18, 1, 3, "#3a2216");
    R(c, x + 8, y + 14, 12, 2, "#a8744a"); R(c, x + 8, y + 14, 12, 1, "#c08a5a"); R(c, x + 9, y + 16, 10, 5, "#8a5a35"); R(c, x + 9, y + 16, 10, 1, "#6b4226");
    R(c, x + 9, y + 12, 4, 2, "#efe3c8"); R(c, x + 10, y + 12, 1, 2, "#8c3b3b");
    R(c, x + 14, y + 11, 3, 3, "#f2ece0"); R(c, x + 17, y + 12, 1, 1, "#f2ece0"); R(c, x + 15, y + 9, 1, 2, "rgba(255,255,255,.55)");
    R(c, x, y, w, 6, "rgba(255,226,150,.14)");
  } else {
    R(c, x, y, w, h, "#1F173B"); for (let px = 3; px < w; px += 6) R(c, x + px, y, 3, h, "#231a44");
    R(c, x, y + 19, w, 5, "#2a2045"); R(c, x, y + 19, w, 1, "#171029");
    R(c, x + 8, y + 3, 6, 6, "#10091f"); disc(c, x + 11, y + 6, 2, 2, "#f7d070");
    R(c, x + 1, y + 6, 8, 8, "rgba(247,208,112,.16)");
    R(c, x + 2, y + 13, 6, 9, "#8a72c8"); R(c, x + 2, y + 13, 6, 1, "#b59cf0"); R(c, x + 2, y + 17, 6, 1, "#4a3a7c"); R(c, x + 4, y + 19, 2, 1, "#f7d070");
    R(c, x + 4, y + 11, 2, 2, "#7a5a2a"); R(c, x + 3, y + 8, 4, 3, "#f7d070");
    R(c, x + 8, y + 17, 9, 4, "#3a2a62"); R(c, x + 8, y + 14, 8, 4, "#42367a"); R(c, x + 8, y + 14, 8, 1, "#6a58b0"); R(c, x + 12, y + 12, 4, 2, "#e6defa"); R(c, x + 16, y + 9, 2, 12, "#4a3478");
  }
  R(c, x, y, 2, h, "#d8c8a0"); R(c, x + w - 2, y, 2, h, "#d8c8a0"); R(c, x, y, w, 2, "#b8a47a");
  R(c, x - 3, y + h, w + 6, 3, "#c9955a"); R(c, x - 2, y + h + 3, w + 4, 4, "#6b4429");
  windowGarland(c, x - 2, y + h, w + 4);
}
function windowGarland(c: Ctx, x0: number, sy: number, bw: number) {   // chân cửa sổ: bồn hoa nở trên bậu + 2 vòng dây hoa rủ trước bồn (màu hoa/lá lấy từ bảng màu sẵn có)
  const PET = ["#e8968a", "#f2d36b", "#c78ae0", "#f0f0f0"], LD = "#4f8a48", LM = "#5f9a5a", LL = "#7cbf6a";
  for (let i = 0; i < bw; i++) { const hh = 1 + ((i * 3) % 4 === 1 ? 1 : 0); R(c, x0 + i, sy - hh, 1, hh + 1, i % 3 ? LM : LD); if (i % 4 === 2) R(c, x0 + i, sy - hh - 1, 1, 1, LL); }   // tán lá gợn sóng phủ bậu
  [[2, 0], [7, 1], [12, 2], [17, 0], [21, 1]].forEach(([dx, k]) => {   // cụm hoa dấu "+" nhô trên tán lá
    const fx = x0 + dx, fy = sy - 3, col = PET[k];
    R(c, fx, fy - 1, 1, 3, col); R(c, fx - 1, fy, 3, 1, col); R(c, fx, fy, 1, 1, k === 1 ? "#fff0b8" : "#f2d36b");
  });
  const half = (bw - 1) >> 1;
  for (let s = 0; s < 2; s++) for (let t = 0; t <= half; t++) {   // 2 vòng dây hoa võng xuống trước mặt bồn
    const xx = x0 + s * half + t, yy = sy + 3 + Math.round(3 * Math.sin(Math.PI * t / half));
    R(c, xx, yy, 1, 2, t % 2 ? LM : LD); if (t % 3 === 1) R(c, xx, yy - 1, 1, 1, LL);
    if (t === 2 || t === half - 2) R(c, xx, yy + 1, 1, 1, PET[(s + t) % 3]);
    if (t === (half >> 1)) { R(c, xx - 1, yy + 1, 3, 1, PET[s ? 2 : 0]); R(c, xx, yy, 1, 3, PET[s ? 2 : 0]); R(c, xx, yy + 1, 1, 1, "#f2d36b"); }   // hoa giữa vòng
  }
  [0, half, half * 2].forEach(dx => { R(c, x0 + dx, sy + 2, 1, 2, "#e8968a"); R(c, x0 + dx, sy + 3, 1, 1, "#f2d36b"); });   // nút buộc dây hoa
}
/* ---------- Cây lớn (vẽ 1 lần vào canvas riêng 320×180 theo toạ độ gốc, rồi đặt vào cảnh) ---------- */
const TREE_DX = 26, TREE_DY = -6;   // dời cây: thân đứng đúng chỗ cũ (x≈207), cành xích đu đi qua 2 điểm treo dây
let treeArt: { cv: HTMLCanvasElement; top: number[] } | null = null;
function getTreeArt() {
  if (treeArt) return treeArt;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const Palette = {   // bảng màu của cảnh FocuSpace (vỏ cây nâu-xám, lá xanh như tán cũ)
    trunkShadow: "#3e3026", trunkDark: "#5e4a3a", trunkMid: "#7a6552", trunkLight: "#a8937c", trunkHighlight: "#bfb09a",
    foliageDeep: "#3f8a45", foliageDark: "#5aa64a", foliageMid: "#79c24f", foliageLight: "#a7dc6a", foliageBright: "#c6ec7e"
  };
    // 4. CÂY LỚN (BẢN MỚI v2) — thân cong, cành thon dần, tán lá liền khối
    // Bộ random có seed: mỗi lần tải trang cây luôn giống hệt nhau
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
    // Vẽ 1 khối pixel (luôn làm tròn để không bị nhòe)
    const px = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
    // Vẽ hình elip bằng từng hàng pixel
    function ell(cx: number, cy: number, rx: number, ry: number, c: string) {
        cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.max(1, Math.round(ry));
        ctx.fillStyle = c;
        for (let dy = -ry; dy <= ry; dy++) {
            const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 0.5)));
            ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
        }
    }
    // Noise giá trị có seed: dùng để tạo vân lá và viền lá lởm chởm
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
    // Vân lá: 3 tầng nhiễu từ mịn đến thô, ô ngang dẹt (3x2) giống mảng lá nhỏ
    const leafNoise = (x: number, y: number) => 0.45 * vnoise(x / 3, y / 2, 1) + 0.35 * vnoise(x / 6, y / 4, 2) + 0.2 * vnoise(x / 13, y / 9, 3);
            // 5. TÁN LÁ — hình vòm, cao nhất ở giữa. Lá mọc theo BỘ XƯƠNG CÀNH: cành chính -> cành nhỏ phân nhánh -> búi lá ở đầu cành.
    // Hai lớp: lá SAU cành (tối, vẽ trước cành) và lá TRƯỚC cành (sáng, vẽ sau cành).
    const LEAF = [Palette.foliageDeep, Palette.foliageDark, Palette.foliageMid, Palette.foliageLight, Palette.foliageBright];
    // Các mảng sáng/tối lớn trong tán, kích thước không đều (chỉ quyết định chỗ sáng - tối)
    const BIG = [ // [x, y, bán kính]
        [62, 46, 10], [78, 42, 12], [96, 34, 13], [114, 24, 14], [132, 34, 11], [148, 16, 13], [160, 30, 17],
        [178, 14, 13], [190, 32, 16], [206, 22, 14], [222, 32, 13], [238, 26, 13], [252, 38, 11], [266, 42, 8]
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
            const j = (vnoise(x / 2.2, y / 1.8, 5) - 0.5) * 5; // viền lá lởm chởm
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
    // Gặm viền: ~28% điểm ảnh ở mép bị xóa
    const edgePts: [number, number][] = [];
    for (let y = 0; y < CH; y++) {
        for (let x = 0; x < CW; x++) {
            if (!crown[y * CW + x]) continue;
            if (x === 0 || y === 0 || y === CH - 1 || !crown[y * CW + x - 1] || !crown[y * CW + x + 1] || !crown[(y - 1) * CW + x] || !crown[(y + 1) * CW + x]) edgePts.push([x, y]);
        }
    }
    edgePts.forEach(p => { if (hash2(p[0], p[1], 81) < 0.28) crown[p[1] * CW + p[0]] = false; });
    for (let pass = 0; pass < 3; pass++) {   // tỉa gọn: bỏ các mẩu lá nhô ra lẻ loi
        const rm: number[] = [];
        for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) {
            if (!crown[y * CW + x]) continue;
            const n = +crown[y * CW + x - 1] + +crown[y * CW + x + 1] + +crown[(y - 1) * CW + x] + +crown[(y + 1) * CW + x];
            if (n <= 2 && !(crown[(y - 1) * CW + x] && crown[(y + 1) * CW + x]) === false ? false : n <= 2) rm.push(y * CW + x);
        }
        rm.forEach(i => { crown[i] = false; });
    }
    const T0 = new Array(CW).fill(-1), B0 = new Array(CW).fill(-1); // đỉnh / đáy tán theo từng cột
    for (let x = 0; x < CW; x++) {
        for (let y = 0; y < CH; y++) if (crown[y * CW + x]) { if (T0[x] < 0) T0[x] = y; B0[x] = y; }
    }
    const lamb = (n: Normal) => Math.max(0, n.nx * LIGHT[0] + n.ny * LIGHT[1] + n.nz * LIGHT[2]);
    const depthT = (x: number, y: number) => Math.min(1, Math.max(0, (y - T0[x]) / (B0[x] - T0[x] + 1))); // 0 = đỉnh, 1 = đáy

    // --- BỘ XƯƠNG CÀNH: các cành chính (vẽ ở bước thân cây) ---
    // Cành đỡ xích đu để cuối cùng để nó được vẽ đè lên các cành khác
    const LIMBS: { p: number[][]; t0: number; t1: number; axis: "col" | "row"; depth: number }[] = [
        { p: [[190, 67], [206, 58], [224, 53], [244, 42]], t0: 10, t1: 4, axis: "col", depth: 3 },   // cành lớn bên phải
        { p: [[181, 64], [181, 50], [178, 36], [176, 20]], t0: 17, t1: 5, axis: "row", depth: 2 },   // nhánh chủ đi lên giữa tán
        { p: [[178, 48], [165, 42], [150, 32], [138, 18]], t0: 7, t1: 2, axis: "col", depth: 2 },    // nhánh con trái
        { p: [[184, 46], [198, 38], [212, 30], [224, 24]], t0: 7, t1: 2, axis: "col", depth: 2 },    // nhánh con phải
        { p: [[172, 34], [166, 26], [160, 18], [158, 12]], t0: 4, t1: 2, axis: "row", depth: 2 },    // cành nhỏ trong tán
        { p: [[180, 30], [188, 22], [196, 17], [204, 14]], t0: 4, t1: 2, axis: "row", depth: 2 },
        { p: [[226, 53], [236, 50], [244, 42], [248, 38]], t0: 5, t1: 2, axis: "col", depth: 2 },    // nhánh nối cụm lá phải (dưới)
        { p: [[230, 52], [230, 42], [234, 36], [236, 31]], t0: 4, t1: 2, axis: "row", depth: 2 },    // nhánh nối cụm lá phải (trên)
        { p: [[180, 67], [150, 60], [112, 72], [84, 48]], t0: 16, t1: 4, axis: "col", depth: 3 }     // cành đỡ xích đu
    ];
    function bezAt(p: number[][], t: number): [number, number] {
        const u = 1 - t;
        return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
                u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]];
    }
    const limbPts: [number, number][] = [], nodes: { x: number; y: number }[] = [];
    LIMBS.forEach(L => {
        for (let i = 0; i <= 60; i++) { const q = bezAt(L.p, i / 60); limbPts.push(q); if (i % 4 === 0) nodes.push({ x: q[0], y: q[1] }); }
    });

    // --- CÀNH NHỎ PHÂN NHÁNH + BÚI LÁ Ở ĐẦU CÀNH ---
    const srng = makeRng(77), sr = (a: number, b: number) => a + srng() * (b - a);
    const twigs: [number, number, number, number, number][] = [], pads: Pad[] = [];
    const inCrown = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < CW && y < CH && crown[y * CW + x]; };
    const normAng = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    function grow(x: number, y: number, ang: number, len: number, depth: number) {
        const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
        if (!inCrown(x2, y2)) { pads.push({ x: x, y: y, r: sr(6, 8) }); return; }  // chạm rìa tán: dừng, đặt búi lá
        twigs.push([x, y, x2, y2, depth >= 2 ? 2 : 1]);
        nodes.push({ x: x2, y: y2 });
        if (depth === 0) { pads.push({ x: x2, y: y2, r: sr(8, 12) }); return; }
        pads.push({ x: x2, y: y2, r: sr(6, 8) });                                    // lá mọc dọc theo cành con
        for (let i = 0; i < 2; i++) {
            let a = normAng(ang + (i === 0 ? -1 : 1) * sr(0.45, 0.85));
            a = a + normAng(-Math.PI / 2 - a) * 0.12;                                // cành con hơi vươn lên phía sáng
            grow(x2, y2, a, len * 0.8, depth - 1);
        }
    }
    LIMBS.forEach(L => {
        for (let t = 0.22; t <= 0.98; t += 0.17) {
            const a = bezAt(L.p, t), b = bezAt(L.p, Math.min(1, t + 0.02));
            const tang = Math.atan2(b[1] - a[1], b[0] - a[0]);
            [-1, 1].forEach(s => {
                let ang = tang + s * sr(0.5, 0.95);
                if (Math.sin(ang) > 0.35) ang = -ang;                                // cành nhỏ không mọc chúc xuống
                grow(a[0], a[1], ang, sr(10, 14), L.depth);
            });
        }
    });
    // Lấp chỗ còn trống: mỗi chỗ trống thêm một búi lá + cành nối vào điểm gần nhất của bộ xương
    const covered = (x: number, y: number) => pads.some(p => { const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85); return dx * dx + dy * dy < 0.85; });
    for (let y = 0; y < CH; y += 3) {
        for (let x = 40; x < 290; x += 3) {
            if (!crown[y * CW + x] || hash2(x, y, 91) < 0.12 || covered(x, y)) continue;
            let nb = nodes[0], bd = 1e9;
            for (const n of nodes) { const d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; nb = n; } }
            twigs.push([nb.x, nb.y, x, y, 1]);
            nodes.push({ x: x, y: y });
            pads.push({ x: x, y: y, r: sr(7, 10) });
        }
    }
    // Phần ngọn: rải thêm búi lá dọc các cành ngọn (nhánh giữa + cành nhỏ trong tán) để che kín
    LIMBS.slice(1, -1).forEach(L => {
        for (let t = 0.35; t <= 1.0; t += 0.13) {
            const q = bezAt(L.p, t);
            [-4, 4].forEach(o => { if (inCrown(q[0] + o, q[1])) pads.push({ x: q[0] + o, y: q[1] + sr(-2, 2), r: sr(7, 9), tip: true }); });
        }
    });
    // Đầu cành trái đi vào tán và ngắt: lá phủ trước đoạn cuối
    for (let t = 0.88; t <= 1.0; t += 0.05) {
        const q = bezAt(LIMBS[LIMBS.length - 1].p, t);
        pads.push({ x: q[0] - 1, y: q[1] - 1, r: sr(7, 9), tip: true });
    }
    // Đầu cành phải đi sâu vào tán lá bên phải và bị lá phủ trước
    for (let t = 0.8; t <= 1.0; t += 0.07) {
        const q = bezAt(LIMBS[0].p, t);
        pads.push({ x: q[0] + 1, y: q[1] - 1, r: sr(7, 9), tip: true });
    }
    // Búi lá nằm sát cành chính -> ra phía SAU cành; còn lại ~65% ra phía TRƯỚC cành
    pads.forEach((p, i) => {
        p.id = i;
        const nearLimb = limbPts.some(q => (q[0] - p.x) * (q[0] - p.x) + (q[1] - p.y) * (q[1] - p.y) < 7 * 7);
        p.front = p.tip ? true : (!nearLimb && hash2(i, 5, 92) > 0.5);
    });
    // Vẽ một lớp búi lá: búi dưới vẽ trước, búi trên đè lên -> mỗi búi đổ bóng xuống búi nằm dưới nó
    function paintPads(list: Pad[], b0: number, rimW: number, lampW: number) {
        const owner: number[] = new Array(CW * CH).fill(-1);
        list.slice().sort((a, b) => b.y - a.y).forEach(p => {
            for (let y = Math.max(0, Math.floor(p.y - p.r * 1.8)); y <= Math.min(CH - 1, Math.ceil(p.y + p.r * 1.8)); y++) {
                for (let x = Math.max(0, Math.floor(p.x - p.r * 1.8)); x <= Math.min(CW - 1, Math.ceil(p.x + p.r * 1.8)); x++) {
                    if (!crown[y * CW + x]) continue;
                    const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85);
                    const e = 0.8 + 0.4 * vnoise(x / 2.3 + p.id! * 7, y / 1.9 + p.id! * 3, 5); // viền lá lởm chởm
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
                const ul1 = (y > 0 && x > 0) ? owner[(y - 1) * CW + x - 1] : -1, ul3 = (y > 2 && x > 2) ? owner[(y - 3) * CW + x - 3] : -1;
                const below = y < CH - 1 ? owner[(y + 1) * CW + x] : -1;
                const rimTop = Math.max(0, 1 - (y - T0[x]) / 5);                              // mép trên đón trăng
                const lamp = y > 34 ? Math.max(0, 1 - Math.hypot(x - 267, y - 61) / 42) : 0;   // mặt dưới gần đèn hiên
                const nx = (x - p.x) / (p.r * 1.25), ny = (y - p.y) / (p.r * 0.85);
                const lp = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + 0.55 * Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)));
                // Họa sĩ pixel: mỗi cụm = 3-4 dải tông cứng, ranh giới răng cưa (lá), cụm nào cũng khác độ sáng
                const jag = (((x * 3 + y * 2) % 4) - 1.5) * 0.045 + (hash2(x, y, 55) - 0.5) * 0.10;
                const pv = (hash2(p.id!, 9, 93) - 0.5) * 0.22;
                let v = b0 + 0.30 * lamb(info[y * CW + x]!) + 1.0 * (lp - 0.55) + pv + jag + rimW * rimTop + lampW * lamp - 0.08 * depthT(x, y);
                if (ul1 === -1) v += 0.20;                      // mép đón ánh sáng xiên từ trên-trái
                else if (ul1 !== id) v -= 0.18;                 // bị cụm khác chắn ở phía trên-trái: bóng đổ chéo
                else if (ul3 !== id) v -= 0.10;                 // dải bóng đổ dài hơn xuống phía dưới-phải
                if (above === -1) v += 0.0;                    // mép trên cụm: đón sáng
                else if (above !== id) v -= 0.16;               // nằm dưới cụm khác: bóng đổ
                if (below !== id) v -= 0.30;                    // đáy cụm: dải tối
                const k = v < 0.14 ? 0 : v < 0.34 ? 1 : v < 0.54 ? 2 : v < 0.74 ? 3 : 4;
                tone[y * CW + x] = k;
                px(x, y, 1, 1, LEAF[k]);
            }
        }
        for (let y = 0; y < CH; y++) {                          // đốm lá nhỏ thưa
            for (let x = 0; x < CW - 1; x++) {
                if (tone[y * CW + x] < 0 || tone[y * CW + x + 1] < 0 || hash2(x, y, 72) < 0.97) continue;
                const k = tone[y * CW + x];
                px(x, y, 2, 1, LEAF[k >= 2 ? Math.min(4, k + 1) : Math.max(0, k - 1)]);
            }
        }
    }

    // --- LỚP LÁ SAU CÀNH: tối ---
    for (let y = 0; y < CH; y++) {   // nền tán tối: bảo đảm không có lỗ hổng nhìn thấu qua tán
        for (let x = 0; x < CW; x++) {
            if (!crown[y * CW + x]) continue;
            const v = 0.12 + 0.30 * lamb(info[y * CW + x]!) + 0.35 * (leafNoise(x, y) - 0.5) - 0.15 * depthT(x, y);
            px(x, y, 1, 1, LEAF[v < 0.08 ? 0 : v < 0.20 ? 1 : v < 0.34 ? 2 : 3]);
        }
    }
    paintPads(pads.filter(p => !p.front), 0.15, 0.15, 0.2);


    // --- Thân cây: đường tim uốn nhẹ, loe rộng ở gốc ---
    const trunkCX = (y: number) => 181 + 3 * Math.sin(y / 18);
    const trunkW = (y: number) => y < 160 ? Math.max(18, 20 + (y - 70) * 0.17) : 35 + Math.pow(y - 160, 1.6) * 0.18;
    for (let y = 56; y < 172; y++) {
        const w = Math.round(trunkW(y));
        const x0 = Math.round(trunkCX(y) - w / 2);
        const lit = Math.round(w * 0.25);
        px(x0, y, w, 1, Palette.trunkDark);                                   // nền
        px(x0 + w - Math.round(w * 0.28), y, Math.round(w * 0.28), 1, Palette.trunkShadow);   // mép phải trong bóng
        px(x0, y, lit, 1, Palette.trunkMid);                                  // mép trái đón sáng
        px(x0, y, Math.round(lit * 0.45), 1, Palette.trunkLight);
    }
    // Vân vỏ cây: các rãnh dọc dài ngắn khác nhau
    for (let i = 0; i < 26; i++) {
        const t = rr(-0.45, 0.42), y0 = Math.round(rr(66, 168)), len = Math.round(rr(6, 18));
        const c = t > 0.2 ? Palette.trunkShadow : t < -0.2 ? Palette.trunkMid : (t < 0.25 ? Palette.trunkShadow : Palette.trunkDark);
        for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) + t * trunkW(y), y, 1, 1, c);
    }
    // Vệt sáng nhất ở viền phải (hướng đèn nhà)
    for (let i = 0; i < 12; i++) {
        const y0 = Math.round(rr(66, 168)), len = Math.round(rr(5, 14));
        for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) - trunkW(y) / 2 + 0.5, y, 1, 1, Palette.trunkHighlight);
    }

    // --- Cành: đường cong Bezier, độ dày nhỏ dần từ gốc đến ngọn ---
    // axis "col": cành nằm ngang, tô từng cột (sáng mặt trên, tối mặt dưới)
    // axis "row": cành dựng đứng, tô từng hàng (sáng bên phải, tối bên trái)
    function limb(p: number[][], t0: number, t1: number, axis: "col" | "row") {
        const spans: Record<number, { minor: number; th: number }> = {};
        for (let i = 0; i <= 400; i++) {
            const t = i / 400, u = 1 - t;
            const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0];
            const y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
            const major = Math.round(axis === "col" ? x : y), minor = axis === "col" ? y : x;
            spans[major] = { minor: minor, th: t0 + (t1 - t0) * Math.pow(t, 0.9) };
        }
        const put = (maj: number, min: number, len: number, c: string) => axis === "col" ? px(maj, min, 1, len, c) : px(min, maj, len, 1, c);
        const litLow = axis === "col";
        Object.keys(spans).forEach(k => {
            const maj = +k, s = spans[maj];
            const lo = Math.round(s.minor - s.th / 2), hi = Math.round(s.minor + s.th / 2), n = hi - lo + 1;
            const edge = n >= 7 ? 2 : 1;
            put(maj, lo, n, Palette.trunkDark);
            if (litLow) {
                put(maj, lo, edge, Palette.trunkMid);
                if (n >= 9) put(maj, lo, 1, Palette.trunkLight);
                put(maj, hi - edge + 1, edge, Palette.trunkShadow);
            } else {
                put(maj, lo, edge, Palette.trunkMid);
                if (n >= 9) put(maj, lo, 1, Palette.trunkLight);
                put(maj, hi - edge + 1, edge, Palette.trunkShadow);
            }
            // Vân sần nhỏ trên cành
            if (n >= 5 && hash2(maj, 7, 11) > 0.82) put(maj, lo + Math.floor(n / 2), 1, Palette.trunkShadow);
        });
    }
    LIMBS.forEach(L => limb(L.p, L.t0, L.t1, L.axis));

    // Mắt gỗ
    ell(176, 130, 2, 3, Palette.trunkShadow);
    px(178, 131, 1, 2, Palette.trunkLight);

    // Rễ nổi: các gờ chạy theo phần loe của gốc
    ([[0.85, Palette.trunkShadow, 2], [0.5, Palette.trunkShadow, 1], [-0.05, Palette.trunkShadow, 1],
     [-0.45, Palette.trunkLight, 2], [-0.85, Palette.trunkMid, 1]] as [number, string, number][]).forEach(([f, c, wd]) => {
        for (let y = 158; y < 172; y++) px(trunkCX(y) + f * trunkW(y) / 2, y, wd, 1, c);
    });
    // Rêu ở gốc, phía tối
    for (let i = 0; i < 14; i++) {
        rr(150, 178);
        rr(0, 8); // bỏ rêu trên thân (giữ lệnh rr để không đổi chuỗi ngẫu nhiên)
    }

    // --- LỚP LÁ TRƯỚC CÀNH: sáng ---
    paintPads(pads.filter(p => p.front), 0.52, 0.45, 0.6);
    // Lá phủ che nửa trên của cành xích đu và cành phải (phần mép dưới tán rủ xuống đè lên cành)
    // Texture "chùm lá" giống phần tán phía trên: các chùm nhỏ sáng phía trên-trái trên nền xanh đậm
    function clumpy(x: number, y: number) {
        const cx0 = Math.floor(x / 11), cy0 = Math.floor(y / 7);
        let best: { nx: number; ny: number; d: number } | null = null, bd = 1e9;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            const gx = cx0 + i, gy = cy0 + j;
            if (hash2(gx, gy, 41) < 0.35) continue;
            const c = { x: gx * 11 + hash2(gx, gy, 42) * 8, y: gy * 7 + hash2(gx, gy, 43) * 5, rx: 4 + hash2(gx, gy, 44) * 3, ry: 2.5 + hash2(gx, gy, 45) * 1.5 };
            const nx = (x - c.x) / c.rx, ny = (y - c.y) / c.ry, d = nx * nx + ny * ny;
            const e = 0.85 + 0.35 * vnoise(x / 1.7 + gx * 3, y / 1.5 + gy * 5, 6);
            if (d < e && d < bd) { bd = d; best = { nx, ny, d }; }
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
            let t2 = top;                                             // lấp khe hở giữa lớp phủ và tán ngay trên
            for (let k = 1; k <= 6 && top - k > 0; k++) if (leafSet.has(hex(x, top - k))) { t2 = top - k + 1; break; }
            top = t2;
            coverBot[x] = bottom;
            for (let y = top; y <= bottom; y++) {
                // tông nền của tán (xanh vừa) + đốm lá thưa, không chép mảng sáng để tránh lặp texture
                const c = clumpy(x, y);
                px(x, y, 1, 1, c);
            }
        });
    });
    // Chỗ nối cành với thân: lấp lá xuống cùng tầng với hai bên, cùng tông nền
    {
        const xl = 166, xr = 194, yl = coverBot[xl - 1] ?? coverBot[xl - 2], yr = coverBot[xr + 1] ?? coverBot[xr + 2];
        for (let x = xl - 2; x <= xr + 2; x++) {
            const f = (x - xl) / (xr - xl), bot = Math.round(yl + (yr - yl) * Math.min(1, Math.max(0, f))) + (hash2(x, 9, 25) < 0.3 ? 1 : 0);
            for (let y = bot - 9; y <= bot; y++) {
                px(x, y, 1, 1, clumpy(x, y));
            }
        }
    }
    // Vùng ngay trên chỗ nối: đổi mảng lá sáng về tông nền cho giống hai bên
    {
        const img = ctx.getImageData(0, 0, 320, CH).data, bright = new Set([LEAF[2], LEAF[3], LEAF[4]]);
        const hex = (x: number, y: number) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
        for (let x = 146; x <= 200; x++) for (let y = 40; y <= 58; y++) {
            if (!bright.has(hex(x, y))) continue;
            px(x, y, 1, 1, clumpy(x, y));
        }
    }

  px(trunkCX(171) - trunkW(171) / 2, 171, Math.round(trunkW(171)), 1, Palette.trunkShadow);   // mép đáy gốc
  px(189, 66, 1, 5, Palette.trunkDark); px(189, 71, 1, 2, Palette.trunkShadow);   // vá cột pixel hở giữa thân và cành phải (đồng màu với cành)
  const top = T0.map(y => y < 0 ? -1 : y + TREE_DY);
  return (treeArt = { cv, top });
}
function drawTreeFg(c: Ctx, sc: OutScene) {
  disc(c, 208, 161, 42, 7, "rgba(0,0,0,.20)");
  const t = getTreeArt();
  c.drawImage(t.cv, TREE_DX, TREE_DY);
  if (sc === "glacier") t.top.forEach((y, x) => { if (y >= 0) { const d = 2 + ((x * 7) % 5 > 2 ? 1 : 0); R(c, x + TREE_DX, y, 1, d, "#f6fbff"); R(c, x + TREE_DX, y + d, 1, 1, "#bcd2e8"); } });   // tuyết đọng trên mép tán
}
export function drawApples(c: Ctx) {   // táo chín to (8×7) trên tán cây — vẽ ở lớp trên cùng, đè lên dây xích đu
  [[94, 34], [116, 24], [130, 46], [150, 30], [166, 46], [210, 38], [226, 30]].forEach(([x0, y0]) => { const x = x0 + 12, y = y0 + 6;   // dời sang phải, xuống dưới cho nằm giữa tán mới
    R(c, x + 3, y - 3, 1, 3, "#5a3a1c"); R(c, x + 4, y - 3, 3, 2, "#3f8a3a"); R(c, x + 5, y - 4, 2, 1, "#5aa84a");
    R(c, x + 1, y, 6, 7, "#d8322e"); R(c, x, y + 1, 8, 5, "#d8322e"); R(c, x + 3, y, 2, 1, "#a82424");
    R(c, x + 1, y + 1, 2, 2, "#ff8a7a"); R(c, x + 1, y + 3, 1, 1, "#ff8a7a");
    R(c, x + 6, y + 3, 1, 3, "#a82424"); R(c, x + 2, y + 6, 4, 1, "#a82424"); R(c, x + 5, y + 5, 1, 1, "#a82424");
  });
}
function drawForegroundOut(c: Ctx, sc: OutScene) {
  if (sc === "beach") { palm(c, 24, 131, 74, 1, 1.4, true); palm(c, 66, 139, 112, -1, 1.7, true); palm(c, 24, 131, 74, 1, 1.4); palm(c, 66, 139, 112, -1, 1.7); drawSandCastle(c, 112, 151); }   // dừa nằm ở lớp trước, đè lên sóng
  if (sc === "hill") drawHillPath(c);
  else if (sc !== "glacier") (sc === "beach" ? [[250, 160, 7], [236, 167, 7], [222, 172, 8], [206, 176, 8]] : [[272, 160, 8], [250, 170, 8], [220, 176, 8], [188, 175, 8], [160, 168, 7]]).forEach(([x, y, rx]) => { disc(c, x, y, rx, 2.5, "#a99a7e"); disc(c, x, y - 0.5, rx - 1, 2, "#bfb092"); });   // lối đá từ cửa nhà; Thành phố + Khu rừng: vòng trước gốc cây tới xích đu theo đường của Đồi ven biển, thưa hơn (5 viên), giữ màu cũ
  drawHouseFg(c, sc); if (sc !== "beach") drawTreeFg(c, sc); else drawSurfboard(c);
}

/** Lớp tĩnh: trời, khung cảnh phía sau, mặt đất, vật chạy ngang cuối cảnh (hàng rào rừng). */
export function drawOutStatic(c: Ctx, { scene }: { scene: OutScene }): void {
  drawSky(c, scene); drawSceneBack(c, scene); drawGround(c, scene); drawSceneFront(c, scene);
}

/** Tiền cảnh tĩnh: lối đi, nhà gỗ, cây lớn (hoặc dừa, lâu đài cát, ván lướt ở bãi biển). */
export function drawOutForeground(c: Ctx, { scene }: { scene: OutScene }): void { drawForegroundOut(c, scene); }

export function drawOutLight(c: Ctx, { scene, frame: f }: OutLightEnv): void {
  const tint = { city: "20,20,70", forest: "40,90,60", beach: "255,170,120", glacier: "255,190,120", hill: "255,240,210" }[scene], tA = { city: 0.30, forest: 0.07, beach: 0.10, glacier: 0.07, hill: 0.04 }[scene];
  c.clearRect(0, 0, 160, 90);
  c.fillStyle = `rgba(${tint},${tA})`; c.fillRect(0, 0, 160, 90);
  const g = c.createRadialGradient(80, 48, 30, 80, 48, 100); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(6,10,8,.38)");
  c.fillStyle = g; c.fillRect(0, 0, 160, 90);
  if (scene === "city") {   // tối: đục lỗ sáng quanh cửa sổ nhà và đèn đường
    c.globalCompositeOperation = "destination-out";
    const hole = (x: number, y: number, r: number, a: number) => { const g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, `rgba(0,0,0,${a})`); g2.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g2; c.fillRect(0, 0, 160, 90); };
    hole(123, 54, 22, 0.7); hole(148, 54, 22, 0.7); hole(136, 32, 15, 0.95);
    [24, 82, 140, 198, 256, 314].forEach(x => hole(x / 2, 43, 15, 0.85));
    c.globalCompositeOperation = "source-over";
  } else
  for (let i = 0; i < 8; i++) { c.fillStyle = `rgba(255,250,200,${0.05 + 0.04 * Math.sin(f * 0.2 + i)})`; c.fillRect(62 + (i * 7) % 28, 66 + (i * 5) % 14, 3, 1); }   // nắng loang lổ qua tán cây
}
