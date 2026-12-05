/**
 * Lớp hoạt hoạ Phòng ngủ (10 FPS): bầu trời đêm ngoài cửa sổ, dây đèn, người nằm ngủ, đèn ngủ, đồng hồ treo tường.
 * Chép nguyên từ engine cũ (Bước 4e). Sao / mưa / tuyết ngoài cửa sổ: systems/particles.ts; rèm: curtains.ts.
 * Đổi hình (Bước 5): viết lại thân hàm, giữ tên và tham số (docs/ENGINE-REFACTOR.md mục 4b).
 */
import { R, disc, pline, type Ctx } from "../../core/pixel";
import { drawBedStars, stepBedRain, stepBedSnow, type Particles } from "../../systems/particles";
import { drawCurtains } from "./curtains";
import { BW } from "./bed";

export interface BedAnimEnv {
  weather: string;     // "stars" | "rain" | "wind" (tuyết rơi)
  curtAmt: number;     // độ kéo rèm 0–1 (đang trượt dần)
  lampOn: boolean;
  particles: Particles;
}

function drawWindowBed(c: Ctx, f: number, e: BedAnimEnv): void {
  const { gx, gy, gw, gh } = BW, w = e.weather;
  c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
  R(c, gx, gy, gw, 18, "#0b0a22"); R(c, gx, gy + 18, gw, 16, "#121036"); R(c, gx, gy + 34, gw, 16, "#1a1646");
  if (w === "stars") {
    drawBedStars(c, e.particles, gx, gy, f);
    disc(c, gx + 13, gy + 11, 6, 6, "#f7d070"); disc(c, gx + 16, gy + 9, 5, 5, "#0b0a22");
  } else if (w === "rain") {
    R(c, gx, gy, gw, 12, "#1d1a45"); R(c, gx + 6, gy + 10, 22, 4, "#1d1a45"); R(c, gx + 34, gy + 9, 20, 5, "#1d1a45");
  } else {
    disc(c, gx + 13, gy + 11, 6, 6, "#c9b36a"); disc(c, gx + 16, gy + 9, 5, 5, "#0b0a22");
    R(c, gx, gy + 14, 26, 3, "#1d1a45"); R(c, gx + 30, gy + 8, 24, 3, "#1d1a45");
  }
  const sil = "#0a0818";
  [[0, 12, 14], [12, 9, 20], [21, 11, 12], [32, 14, 17], [46, 9, 22], [55, 5, 13]].forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, h, sil));
  [[3, 40], [14, 34], [16, 38], [25, 42], [36, 37], [39, 41], [49, 30], [57, 40]].forEach(([x, y], i) => R(c, gx + x, gy + y, 1, 1, (i + (f >> 4)) % 5 ? "#f7d070" : "#7a6a3a"));
  if (w === "rain") {
    stepBedRain(c, e.particles, gx, gy, gw, gh);
  } else if (w === "wind") {   // tuyết rơi: bông tuyết rơi chậm, lắc nhẹ; tuyết phủ trên mái nhà và mặt đất
    [[0, 12, 14], [12, 9, 20], [21, 11, 12], [32, 14, 17], [46, 9, 22], [55, 5, 13]].forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, 1, "#c9d2f0"));
    R(c, gx, gy + gh - 2, gw, 2, "#b9c3e6");
    stepBedSnow(c, e.particles, gx, gy, gw, gh, f);
  }
  c.restore();
  R(c, 159, 18, 2, 50, "#3a2d58"); R(c, 130, 41, 60, 2, "#3a2d58"); R(c, 159, 18, 1, 50, "#54437f");
}

function drawStringLights(c: Ctx, f: number): void {
  const wy = (x: number) => 6 + Math.round(3 * Math.sin((x - 4) / 308 * Math.PI * 3));   // dây đèn kéo dài tới ngay trên đuôi giường
  for (let x = 4; x < 312; x++) R(c, x, wy(x), 1, 1, "#0d0820");
  for (let x = 10, i = 0; x < 312; x += 14, i++) {
    const hot = ((f >> 3) + i) % 4 === 0;
    R(c, x, wy(x) + 1, 2, 2, hot ? "#fff1b0" : "#f7d070");
    if (hot) R(c, x - 1, wy(x) + 3, 4, 1, "rgba(247,208,112,.35)");
  }
}

/** Canvas phụ vẽ một lần lúc dùng đầu tiên */
function once(make: () => HTMLCanvasElement): () => HTMLCanvasElement {
  let cv: HTMLCanvasElement | null = null;
  return () => cv || (cv = make());
}
function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  return [cv, cv.getContext("2d")!];
}

const sleepHead = once(() => {   // đầu giống nhân vật phòng học/sân vườn (không tai nghe, mắt nhắm), vẽ sẵn rồi xoay 90°
  const [cv, k] = canvas(22, 20), hy = 3;
  k.translate(-149, 0);
  R(k, 152, hy, 16, 15, "#f0c39b"); R(k, 151, hy + 2, 18, 11, "#f0c39b");
  R(k, 151, hy - 3, 18, 6, "#3a2418"); R(k, 150, hy, 2, 10, "#3a2418"); R(k, 168, hy, 2, 10, "#3a2418");
  [152, 153, 155, 156, 157, 160, 161, 163, 165, 166].forEach((x, i) => R(k, x, hy + 3, 1, i % 3 ? 2 : 1, "#3a2418"));
  R(k, 155, hy + 8, 3, 1, "#2a1a14"); R(k, 162, hy + 8, 3, 1, "#2a1a14");   // mắt nhắm
  R(k, 153, hy + 10, 2, 1, "#e8968a"); R(k, 165, hy + 10, 2, 1, "#e8968a"); R(k, 159, hy + 11, 2, 1, "#b0705a");
  return cv;
});

function drawBedSleeper(c: Ctx, f: number): void {
  c.save(); c.translate(376, 0); c.scale(-1, 1); drawBedSleeper0(c, f); c.restore();
  c.save(); c.translate(288, 89); c.rotate(Math.PI / 2); c.drawImage(sleepHead(), -11, -9); c.restore();   // nằm ngửa: đỉnh đầu về đầu giường, mặt nhìn lên
}
function drawBedSleeper0(c: Ctx, f: number): void {
  const b = (f % 36) < 18 ? 0 : 1;                // nhịp thở
  R(c, 74, 100, 102, 12, "#cfc6e6"); R(c, 74, 100, 102, 1, "#e6defa");
  R(c, 76, 90, 28, 10, "#e6defa"); R(c, 76, 90, 28, 2, "#ffffff"); R(c, 76, 98, 28, 2, "#b9afd6"); R(c, 76, 92, 1, 6, "#cfc6ea");
  const LUMP = [[94, 4], [98, 9], [103, 10.5], [109, 11.5], [116, 10.5], [122, 8.5], [128, 8], [134, 8], [138.8, 7.5], [143.6, 7.5], [147.2, 7], [150.8, 7], [153.2, 5.5], [155.0, 6.5], [156.8, 6], [157.4, 3]];   // chân duỗi tự nhiên, ngắn lại 40%: đùi → đầu gối → bắp chân gần bằng đùi → mắt cá thót lại → mũi bàn chân hướng lên
  const SLIM = 0.92;   // độ nổi của thân dưới chăn còn 92%
  const lumpAt = (u: number) => { if (u <= LUMP[0][0]) return LUMP[0][1] * SLIM; for (let k = 0; k < LUMP.length - 1; k++) { const [x0, y0] = LUMP[k], [x1, y1] = LUMP[k + 1]; if (u <= x1) return (y0 + (y1 - y0) * (u - x0) / (x1 - x0)) * SLIM; } return 1; };
  const sh = 3;                                       // chăn dịch xa đầu thêm 9px (mặt không còn bị che)
  for (let x = 94 + sh; x < 176; x++) {               // chăn len ôm theo dáng người nằm
    const u = x - sh, lump = lumpAt(u);
    const top = Math.round(98 - lump - ((u >= 98 && u < 124) ? b : 0));
    R(c, x, top, 1, 106 - top, ((x >> 2) % 2) ? "#3b2f6b" : "#42367a");
    R(c, x, top, 1, 1, "#6a58b0");
  }
  R(c, 94 + sh, 97, 82 - sh, 1, "#52459a"); R(c, 94 + sh, 101, 82 - sh, 1, "#52459a"); R(c, 94 + sh, 104, 82 - sh, 1, "#c9a24a"); R(c, 94 + sh, 105, 82 - sh, 1, "#241a45");
  R(c, 94 + sh, 88 - b, 8, 6, "#5a4c9a");              // (giữ nguyên hình dạng người cũ làm lớp dưới)
  // ---- LỚP CHĂN BÔNG phủ lên hình dạng người: dùng đúng đường nổi cũ (vai-ngực / chân / bàn chân) nhưng làm mượt và dày thêm 2px ----
  const oldTop = (u: number) => 98 - lumpAt(u) - ((u >= 98 && u < 124) ? b : 0);
  const smooth = (u: number) => { let s = 0; for (let k = -2; k <= 2; k++) s += oldTop(u + k); return s / 5; };
  for (let x = 97; x < 176; x++) {
    const u = x - sh, t = Math.round(smooth(u)) - 1, col = ((x >> 3) % 2) ? "#6a5aae" : "#7464bb";
    R(c, x, t, 1, 111 - t, col);
    for (let y = t + 4; y < 104; y += 6) if (x % 3 === 0) R(c, x, y, 1, 1, "#584a96");        // đường chần ô
    R(c, x, t, 1, 1, "#a594e6"); R(c, x, t + 1, 1, 1, "#8a79d0");                            // viền sáng mép trên
    if (Math.abs(t - Math.round(smooth(u - 1)) + 1) >= 1) R(c, x, t + 2, 1, 2, "#584a96");   // bóng ở chỗ chăn đổi độ cao theo dáng người
    R(c, x, 105, 1, 6, ((x * 5) % 13 < 2) ? "#3e3174" : "#55469a");                         // chăn rủ xuống mép giường, có nếp
    R(c, x, 104, 1, 1, "#c9a24a"); R(c, x, 111, 1, 1, "#241a45");
  }
  const ct = Math.round(smooth(100)) - 1 + 3;                                                // mép chăn gấp cạnh ngực (tay đã thu vào trong chăn)
  R(c, 97, ct, 6, 111 - ct, "#d8cff2"); R(c, 98, ct - 1, 4, 1, "#d8cff2"); R(c, 97, ct, 1, 111 - ct, "#f4eeff"); R(c, 102, ct, 1, 111 - ct, "#b9afd6"); R(c, 97, 110, 6, 1, "#9a8fc0");
}

function drawBedLamp(c: Ctx, on: boolean): void {
  c.save(); c.translate(259, 28);
  R(c, 29, 90, 12, 6, "#7a5a2a"); R(c, 29, 90, 12, 1, "#a98a3a"); R(c, 34, 78, 2, 12, "#7a5a2a");
  const body = on ? "#e9c46a" : "#5a4a78";
  R(c, 31, 70, 8, 1, body); R(c, 30, 71, 10, 1, body); R(c, 29, 72, 12, 1, body); R(c, 28, 73, 14, 5, body);
  R(c, 28, 78, 14, 1, on ? "#a98a3a" : "#3a2f58");
  if (on) { R(c, 31, 71, 4, 2, "#f7d070"); R(c, 32, 79, 6, 1, "#fff1b0"); }
  c.restore();
}

const clockFace = once(() => {   // đồng hồ gỗ tròn 25×25, viền sáng ở trên-trái, tối ở dưới-phải
  const N = 25, C = 12, [cv, k] = canvas(N + 1, N + 1);
  const dots = new Set(["12,6", "12,18", "6,12", "18,12", "8,8", "16,8", "8,16", "16,16"]), px: [number, number, string][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - C, dy = y - C, d = Math.hypot(dx, dy); if (d > 12.4) continue;
    const lit = d ? (-dx - dy) / (d * 1.414) : 0;
    let col;
    if (d > 11.3) col = lit < -0.2 ? "#160200" : "#391c08";
    else if (d > 8.7) col = lit > 0.55 ? "#96541d" : lit > -0.25 ? "#734117" : "#5a300f";
    else if (d > 7.8) col = lit > 0.1 ? "#a8a8a8" : "#bdbab9";
    else col = "#cecbc9";
    if (dots.has(x + "," + y)) col = "#c0781e";
    px.push([x, y, col]);
  }
  px.forEach(([x, y]) => R(k, x + 1, y + 1, 1, 1, "rgba(0,0,0,.28)"));
  px.forEach(([x, y, col]) => R(k, x, y, 1, 1, col));
  return cv;
});

/** Đồng hồ treo tường thuần trang trí: kim quay đều cùng chiều kim đồng hồ */
function drawWallClock(c: Ctx, f: number): void {
  const X = 227, Y = 38;
  c.drawImage(clockFace(), X - 12, Y - 12);
  const am = f / 1000 * Math.PI * 2 - Math.PI / 2, as = f / 100 * Math.PI * 2 - Math.PI / 2;
  const ax = Math.round(X + Math.cos(am) * 5.5), ay = Math.round(Y + Math.sin(am) * 5.5);
  const bx = Math.round(X + Math.cos(as) * 7.5), by = Math.round(Y + Math.sin(as) * 7.5);
  pline(c, X + 1, Y + 1, ax + 1, ay + 1, "#a8a8a8");
  pline(c, X, Y, ax, ay, "#010101");
  pline(c, X, Y, bx, by, "#a3361d");
  R(c, X, Y, 1, 1, "#c0781e");
}

/** Toàn bộ lớp hoạt hoạ Phòng ngủ của một nhịp */
export function drawBedAnim(c: Ctx, f: number, e: BedAnimEnv): void {
  drawWindowBed(c, f, e);
  drawCurtains(c, e.curtAmt, "bed");
  drawStringLights(c, f);
  drawBedSleeper(c, f);
  drawBedLamp(c, e.lampOn);
  drawWallClock(c, f);
}
