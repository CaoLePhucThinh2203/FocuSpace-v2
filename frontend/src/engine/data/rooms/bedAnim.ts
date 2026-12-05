/**
 * Lớp hoạt hoạ Phòng ngủ (10 FPS — Bước 5.7): bầu trời đêm ngoài cửa sổ, dây đèn,
 * người nằm ngủ, đèn ngủ, đồng hồ treo tường.
 * Giữ nguyên chữ ký hàm và tọa độ hợp đồng.
 */
import { R, pline, type Ctx } from "../../core/pixel";
import { drawBedStars, stepBedRain, stepBedSnow, type Particles } from "../../systems/particles";
import { drawCurtains } from "./curtains";
import { BW } from "./bed";
import { drawSleepHead } from "./character";

export interface BedAnimEnv {
  weather: string;     // "stars" | "rain" | "wind" (tuyết rơi)
  curtAmt: number;     // độ kéo rèm 0–1 (đang trượt dần)
  lampOn: boolean;
  particles: Particles;
}

function drawMoon(c: Ctx, cx: number, cy: number, main: string, edge: string): void {
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      const d1 = dx * dx + dy * dy;
      if (d1 > 30.25) continue;
      const d2 = (dx - 3) * (dx - 3) + (dy + 1.5) * (dy + 1.5);
      if (d2 <= 23.04) continue;
      // Viền ngoài trên-trái sáng hơn nhẹ, lòng trăng dịu ấm
      R(c, cx + dx, cy + dy, 1, 1, d1 > 18 && dx <= 0 ? edge : main);
    }
  }
}

function drawWindowBed(c: Ctx, f: number, e: BedAnimEnv): void {
  const { gx, gy, gw, gh } = BW, w = e.weather;
  c.save();
  c.beginPath();
  c.rect(gx, gy, gw, gh);
  c.clip();

  // Bầu trời đêm tím sâu 3 dải
  R(c, gx, gy, gw, 18, "#0e0c24");
  R(c, gx, gy + 18, gw, 16, "#161336");
  R(c, gx, gy + 34, gw, 16, "#201c4a");

  if (w === "stars") {
    drawBedStars(c, e.particles, gx, gy, f);
    drawMoon(c, gx + 13, gy + 11, "#f2d58a", "#fff4d6");
  } else if (w === "rain") {
    R(c, gx, gy, gw, 12, "#1f1b45");
    R(c, gx + 6, gy + 10, 22, 4, "#27244f");
    R(c, gx + 34, gy + 9, 20, 5, "#27244f");
  } else {
    drawMoon(c, gx + 13, gy + 11, "#c9b36a", "#e6d598");
    R(c, gx, gy + 14, 26, 3, "#27244f");
    R(c, gx + 30, gy + 8, 24, 3, "#27244f");
  }

  // Lớp thành phố xa mờ tạo chiều sâu
  [[4, 10, 21], [19, 12, 18], [39, 10, 24], [52, 8, 17]].forEach(([x, w2, h]) =>
    R(c, gx + x, gy + gh - h, w2, h, "#181533")
  );
  // Lớp thành phố gần
  const roofs: [number, number, number][] = [
    [0, 12, 14], [12, 9, 20], [21, 11, 12], [32, 14, 17], [46, 9, 22], [55, 5, 13],
  ];
  roofs.forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, h, "#0e0c1e"));
  [[3, 40], [14, 34], [16, 38], [25, 42], [36, 37], [39, 41], [49, 30], [57, 40]].forEach(([x, y], i) =>
    R(c, gx + x, gy + y, 1, 1, (i + (f >> 4)) % 5 ? "#f2d58a" : "#966144")
  );

  if (w === "rain") {
    stepBedRain(c, e.particles, gx, gy, gw, gh);
  } else if (w === "wind") {
    roofs.forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, 1, "#d8def2"));
    R(c, gx, gy + gh - 2, gw, 2, "#c2c6de");
    stepBedSnow(c, e.particles, gx, gy, gw, gh, f);
  }

  // Vệt bóng kính nhẹ góc trên-trái
  R(c, gx + 2, gy + 3, 1, 5, "rgba(194,198,222,.16)");
  R(c, gx + 4, gy + 2, 1, 3, "rgba(194,198,222,.10)");
  c.restore();

  // Song cửa đồng bộ khung bed.ts + bóng hắt
  R(c, 161, 18, 1, 50, "rgba(10,8,24,.30)");
  R(c, 130, 43, 60, 1, "rgba(10,8,24,.30)");
  R(c, 159, 18, 2, 50, "#3b3260");
  R(c, 130, 41, 60, 2, "#3b3260");
  R(c, 159, 18, 1, 50, "#5c508a");
  R(c, 130, 41, 60, 1, "#5c508a");
}

function drawStringLights(c: Ctx, f: number): void {
  const wy = (x: number) => 6 + Math.round(3 * Math.sin(((x - 4) / 308) * Math.PI * 3));
  for (let x = 4; x < 312; x++) R(c, x, wy(x), 1, 1, "#141224");
  for (let x = 10, i = 0; x < 312; x += 14, i++) {
    const hot = ((f >> 3) + i) % 4 === 0;
    if (hot) R(c, x - 1, wy(x), 4, 4, "rgba(242,213,138,.22)");
    R(c, x, wy(x) + 1, 2, 2, hot ? "#fff4d6" : "#f2d58a");
    if (hot) R(c, x, wy(x) + 1, 1, 1, "#ffffff");
  }
}

/** Canvas phụ vẽ một lần lúc dùng đầu tiên */
function once(make: () => HTMLCanvasElement): () => HTMLCanvasElement {
  let cv: HTMLCanvasElement | null = null;
  return () => cv || (cv = make());
}
function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext("2d")!];
}

function drawBedSleeper(c: Ctx, f: number): void {
  c.save();
  c.translate(376, 0);
  c.scale(-1, 1);
  drawBedSleeper0(c, f);
  c.restore();
  c.save();
  c.translate(288, 89);
  c.rotate(Math.PI / 2);
  drawSleepHead(c, -11, -9, f);
  c.restore();
}

function drawBedSleeper0(c: Ctx, f: number): void {
  const b = (f % 36) < 18 ? 0 : 1; // nhịp thở
  // Đệm & gối tông kem-oải hương mềm
  R(c, 74, 100, 102, 12, "#c8c2de");
  R(c, 74, 100, 102, 1, "#e6e0f5");
  R(c, 74, 111, 102, 1, "#9a94b8");
  // Gối mềm có bắt sáng trên & bóng lõm đáy
  R(c, 76, 90, 28, 10, "#e8e2f5");
  R(c, 76, 90, 28, 2, "#fff4d6");
  R(c, 76, 98, 28, 2, "#b0a8cc");
  R(c, 76, 92, 1, 6, "#cfc8e6");
  R(c, 103, 92, 1, 6, "#b0a8cc");

  const LUMP = [
    [94, 4], [98, 9], [103, 10.5], [109, 11.5], [116, 10.5], [122, 8.5],
    [128, 8], [134, 8], [138.8, 7.5], [143.6, 7.5], [147.2, 7], [150.8, 7],
    [153.2, 5.5], [155.0, 6.5], [156.8, 6], [157.4, 3],
  ];
  const SLIM = 0.92;
  const lumpAt = (u: number) => {
    if (u <= LUMP[0][0]) return LUMP[0][1] * SLIM;
    for (let k = 0; k < LUMP.length - 1; k++) {
      const [x0, y0] = LUMP[k], [x1, y1] = LUMP[k + 1];
      if (u <= x1) return (y0 + ((y1 - y0) * (u - x0)) / (x1 - x0)) * SLIM;
    }
    return 1;
  };
  const sh = 3;
  // Lớp lót dưới chăn
  for (let x = 94 + sh; x < 176; x++) {
    const u = x - sh, lump = lumpAt(u);
    const top = Math.round(98 - lump - (u >= 98 && u < 124 ? b : 0));
    R(c, x, top, 1, 106 - top, (x >> 2) % 2 ? "#362b63" : "#3e3270");
    R(c, x, top, 1, 1, "#6353a3");
  }
  R(c, 94 + sh, 97, 82 - sh, 1, "#4e418c");
  R(c, 94 + sh, 101, 82 - sh, 1, "#4e418c");
  R(c, 94 + sh, 104, 82 - sh, 1, "#d9a452");
  R(c, 94 + sh, 105, 82 - sh, 1, "#1f1738");
  R(c, 94 + sh, 88 - b, 8, 6, "#54468f");

  // Lớp chăn bông chần ô mượt phủ lên dáng người
  const oldTop = (u: number) => 98 - lumpAt(u) - (u >= 98 && u < 124 ? b : 0);
  const smooth = (u: number) => {
    let s = 0;
    for (let k = -2; k <= 2; k++) s += oldTop(u + k);
    return s / 5;
  };
  for (let x = 97; x < 176; x++) {
    const u = x - sh;
    const t = Math.round(smooth(u)) - 1;
    const col = (x >> 3) % 2 ? "#5f529c" : "#6a5ca8";
    R(c, x, t, 1, 111 - t, col);
    for (let y = t + 4; y < 104; y += 6) if (x % 3 === 0) R(c, x, y, 1, 1, "#4a3f80");
    R(c, x, t, 1, 1, "#9c8fd6");
    R(c, x, t + 1, 1, 1, "#7e71bf");
    if (Math.abs(t - Math.round(smooth(u - 1)) + 1) >= 1) R(c, x, t + 2, 1, 2, "#4a3f80");
    // Phần chăn rủ xuống mép giường có nếp gấp & đường chỉ vàng đồng
    R(c, x, 105, 1, 6, (x * 5) % 13 < 2 ? "#362b63" : "#4c4085");
    R(c, x, 104, 1, 1, "#d9a452");
    R(c, x, 111, 1, 1, "#1f1738");
  }
  // Mép chăn gấp sáng cạnh ngực
  const ct = Math.round(smooth(100)) - 1 + 3;
  R(c, 97, ct, 6, 111 - ct, "#dcd5f0");
  R(c, 98, ct - 1, 4, 1, "#fff4d6");
  R(c, 97, ct, 1, 111 - ct, "#fff4d6");
  R(c, 102, ct, 1, 111 - ct, "#b0a8cc");
  R(c, 97, 110, 6, 1, "#8e85b0");
}

function drawBedLamp(c: Ctx, on: boolean): void {
  c.save();
  c.translate(259, 28);
  // Đế & thân đèn đồng ấm (bắt sáng trên-trái)
  R(c, 29, 95, 12, 1, "#231718");
  R(c, 29, 90, 12, 5, "#6b4031");
  R(c, 29, 90, 12, 1, "#c4895d");
  R(c, 30, 91, 4, 3, "#966144");
  R(c, 34, 78, 2, 12, "#966144");
  R(c, 34, 78, 1, 12, "#d9a452");
  // Chao đèn
  const body = on ? "#e8b85a" : "#48446b";
  const litSide = on ? "#f2d58a" : "#7c7a9e";
  const darkRim = on ? "#966144" : "#272442";
  R(c, 31, 70, 8, 1, body);
  R(c, 30, 71, 10, 1, body);
  R(c, 29, 72, 12, 1, body);
  R(c, 28, 73, 14, 5, body);
  R(c, 31, 70, 4, 1, litSide);
  R(c, 30, 71, 4, 2, litSide);
  R(c, 28, 73, 3, 5, litSide);
  R(c, 28, 78, 14, 1, darkRim);
  if (on) {
    R(c, 31, 71, 4, 2, "#fff4d6");
    R(c, 32, 79, 6, 1, "#fff4d6");
    R(c, 30, 79, 2, 1, "#f2d58a");
    R(c, 38, 79, 2, 1, "#f2d58a");
  }
  c.restore();
}

const clockFace = once(() => {   // đồng hồ gỗ tròn 25×25 bản cũ (viền sáng trên-trái, đổ bóng dưới-phải)
  const N = 25, C = 12, [cv, k] = canvas(N + 1, N + 1);
  const dots = new Set(["12,6", "12,18", "6,12", "18,12", "8,8", "16,8", "8,16", "16,16"]);
  const px: [number, number, string][] = [];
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