import { ROOM_H as H, ROOM_W as W } from "@focuspace/shared";
import { LayerCache } from "../../core/layerCache";
import { type Ctx, R, disc, rng, tri } from "../../core/pixel";
import { type LightSpot, paintSpots } from "../../systems/lighting";
import { CURTAIN_GEO, glassGap } from "./curtains";

/**
 * Hình Phòng ngủ (docs/ENGINE-REFACTOR.md, Bước 4b): lớp tĩnh và lớp ánh sáng. Chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e),
 * chỉ đổi trạng thái phòng thành tham số. Bảng màu: #130E26 · #1F173B · #F7D070.
 */
export const BW = { gx: 130, gy: 18, gw: 60, gh: 50 };   // kính cửa sổ phòng ngủ
export const RUGS = [{ n: "Tím sao", a: "#33265a", b: "#3c2d68", c: "#f7d070" }, { n: "Xanh đêm", a: "#1f3a4d", b: "#2a4d63", c: "#8fb3d9" }, { n: "Hồng nhạt", a: "#6a3a58", b: "#7d4868", c: "#f2c1d6" }, { n: "Kem len", a: "#8a7a66", b: "#a8977f", c: "#f2e4cf" }];
/** Tranh hồ núi phía trên giường; ix, iy: góc trong của ô tranh (lớp ánh sáng vẽ trăng, sao dạ quang theo đây). */
const BART = { x: 262, y: 24, ix: 267, iy: 29, iw: 26, stars: [[3, 1], [8, 2], [13, 1], [23, 3], [6, 5], [17, 2]] as [number, number][], moon: [19, 4] as [number, number] };
const bartRidge = (dx: number) => Math.round(Math.max(6 - Math.abs(dx - 6) * 0.8, 5 - Math.abs(dx - 17) * 0.7, 3));

function drawBedRug(c: Ctx, rug: number) {   // lót dưới giường, nhô ra bên trái và phía trước (trục z)
  const g = RUGS[rug] || RUGS[0], k = rug, x0 = 174, x1 = 316, y0 = 122, y1 = 173;   // v2: dài thêm 10px sang trái, thấp bớt 3px ở mép dưới
  R(c, x0, y0, x1 - x0, y1 - y0, g.a); R(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, g.b);
  for (let y = y0 + 8; y < y1 - 8; y += 8) for (let x = x0 + 8; x < x1 - 10; x += 8) {
    if (k === 0) R(c, x + (y / 8 % 2) * 4, y, 2, 2, g.c); else if (k === 1) { if (((x + y) / 8 | 0) % 2 === 0) R(c, x, y, 8, 8, g.a); } else if (k === 2) disc(c, x + 3, y + 3, 2, 2, g.c); else R(c, x, y + 3, 8, 1, g.c);
  }
  R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.c); R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.c);
  for (let y = y0 + 2; y < y1; y += 4) { R(c, x0 - 2, y, 2, 1, g.c); R(c, x1, y, 2, 1, g.c); }
}

function drawBedPainting(c: Ctx) {
  const { x, y, ix, iy, iw } = BART;
  R(c, x + 1, y + 2, 36, 28, "rgba(0,0,0,.35)");
  R(c, x, y, 36, 28, "#caa66e"); R(c, x, y, 36, 1, "#e8cc94"); R(c, x, y, 1, 28, "#e8cc94"); R(c, x + 35, y, 1, 28, "#8a6a3a"); R(c, x, y + 27, 36, 1, "#8a6a3a");
  R(c, x + 3, y + 3, 30, 22, "#f1e8d4"); R(c, x + 3, y + 3, 30, 1, "#d8cdb4"); R(c, x + 3, y + 3, 1, 22, "#d8cdb4");
  c.save(); c.beginPath(); c.rect(ix, iy, iw, 18); c.clip();   // hình vẽ không tràn ra viền giấy trắng
  ([[2, "#3b3478"], [2, "#52418c"], [2, "#6e4f9c"], [1, "#8f5fa6"], [1, "#b872a8"], [1, "#dc8c9c"], [1, "#f0a98a"], [1, "#f8c590"]] as const).reduce((yy, [h, col]) => { R(c, ix, iy + yy, iw, h, col); return yy + h; }, 0);
  disc(c, ix + BART.moon[0], iy + BART.moon[1], 4.5, 4.5, "rgba(255,243,196,.28)"); disc(c, ix + BART.moon[0], iy + BART.moon[1], 3, 3, "#fff3c4");
  BART.stars.forEach(([a, b]) => R(c, ix + a, iy + b, 1, 1, "#ffffff"));
  for (let dx = 0; dx < iw; dx++) {
    const h = bartRidge(dx); R(c, ix + dx, iy + 11 - h, 1, h, "#6a5aa0"); R(c, ix + dx, iy + 11 - h, 1, 1, "#8f7ac0");
    const h2 = Math.round(3 + 1.5 * Math.sin(dx * 0.4 + 1)); R(c, ix + dx, iy + 11 - h2 + 1, 1, h2 - 1, "#4a4488");
  }
  ["#4a7aa8", "#3f6a98", "#3f6a98", "#355a88", "#355a88", "#2d4f7c", "#2d4f7c"].forEach((col, i) => R(c, ix, iy + 11 + i, iw, 1, col));
  R(c, ix + 18, iy + 12, 3, 1, "#fff3c4"); R(c, ix + 19, iy + 14, 2, 1, "#d9d3c0"); R(c, ix + 8, iy + 13, 5, 1, "#6a8ab8"); R(c, ix + 2, iy + 15, 4, 1, "#5a7aa8");
  tri(c, ix + 3, iy + 17, 9, "#1f2f4a"); tri(c, ix + 7, iy + 17, 6, "#243656"); tri(c, ix + 23, iy + 17, 7, "#1f2f4a");
  c.restore();
  R(c, ix, iy, iw, 1, "rgba(0,0,0,.22)"); R(c, ix, iy, 1, 18, "rgba(0,0,0,.18)");
}

/** Lớp tĩnh: tường, sàn, thảm, khung cửa sổ (kính BW), tranh, giường, tủ đầu giường, giá treo. */
export function drawBedStatic(c: Ctx, o: { rug: number }): void {
  const r = rng(21);
  // Tường tím than, sọc giấy dán tường mờ
  R(c, 0, 0, W, 112, "#1F173B");
  for (let x = 0; x < W; x += 12) { R(c, x, 0, 6, 112, "#231a44"); R(c, x, 0, 1, 112, "#190f33"); }
  for (let k = 0; k < 26; k++) R(c, r() * W, 8 + r() * 90, 1, 1, "#2d2356");
  R(c, 0, 0, W, 4, "#130E26"); R(c, 0, 4, W, 1, "#33275c");
  R(c, 0, 105, W, 7, "#130E26"); R(c, 0, 105, W, 1, "#33275c");
  // Sàn gỗ tím sẫm
  for (let y = 112, row = 0; y < H; y += 8, row++) {
    R(c, 0, y, W, 8, row % 2 ? "#251c3d" : "#2a2045"); R(c, 0, y, W, 1, "#171029");
    for (let x = (row * 41) % 64; x < W; x += 64) R(c, x, y, 1, 8, "#171029");
  }
  drawBedRug(c, o.rug);
  // Khung cửa sổ
  R(c, 126, 14, 68, 58, "#10091f"); R(c, 128, 16, 64, 54, "#3a2d58"); R(c, 129, 17, 62, 1, "#54437f");
  R(c, 122, 70, 76, 4, "#54437f"); R(c, 122, 70, 76, 1, "#6a55a8"); R(c, 122, 74, 76, 2, "#241a45");
  drawBedPainting(c);   // tranh hồ núi hoàng hôn phía trên giường (khung kem sáng, nổi trên tường tím than)
  c.save(); c.translate(376, 0); c.scale(-1, 1);   // đầu giường sát góc phải
  // Giường: bóng, đầu giường, khung, chân, thành cuối giường
  R(c, 60, 128, 130, 4, "rgba(0,0,0,.30)");
  R(c, 62, 56, 12, 72, "#4a3478"); R(c, 62, 56, 12, 2, "#6a4fa0"); R(c, 62, 58, 2, 70, "#6a4fa0"); R(c, 72, 58, 2, 70, "#3a2a62");
  R(c, 64, 66, 8, 2, "#3a2a62"); R(c, 64, 76, 8, 2, "#3a2a62"); R(c, 64, 86, 8, 2, "#3a2a62");
  R(c, 74, 112, 112, 14, "#3a2a62"); R(c, 74, 112, 112, 1, "#5a4590"); R(c, 74, 124, 112, 2, "#241a45");
  R(c, 76, 126, 6, 6, "#241a45"); R(c, 178, 126, 6, 6, "#241a45");
  R(c, 176, 96, 10, 30, "#4a3478"); R(c, 176, 96, 10, 2, "#6a4fa0"); R(c, 176, 98, 2, 28, "#6a4fa0");
  c.restore();
  c.save(); c.translate(34, 0);   // tủ sát tường phải
  // Tủ đầu giường đứng cạnh giường, nhô ra phía trước (trục z), mặt tủ y = 124
  R(c, 236, 158, 48, 4, "rgba(0,0,0,.30)");
  R(c, 238, 124, 44, 4, "#5a4590"); R(c, 238, 124, 44, 1, "#7a62b5");
  R(c, 240, 128, 40, 30, "#3a2a62"); R(c, 240, 128, 40, 1, "#2a1e4f");
  R(c, 242, 130, 36, 16, "#150d2b"); R(c, 242, 130, 36, 1, "#0e0820"); R(c, 242, 130, 1, 16, "#0e0820");
  R(c, 240, 146, 40, 2, "#4a3a7c");
  R(c, 244, 149, 32, 7, "#2f2250"); R(c, 244, 149, 32, 1, "#4a3a7c"); R(c, 258, 151, 4, 2, "#f7d070");
  R(c, 242, 158, 4, 4, "#241a45"); R(c, 274, 158, 4, 4, "#241a45");
  c.restore();
  // Giá treo tường 3 tầng, các tầng dưới sát tầng trên cùng
  const sh = (x0: number, x1: number, y: number) => { R(c, x0, y, x1 - x0, 3, "#5a4590"); R(c, x0, y, x1 - x0, 1, "#7a62b5"); R(c, x0, y + 3, x1 - x0, 1, "#150d2b"); R(c, x0 + 3, y + 4, 2, 5, "#3a2a62"); R(c, x1 - 5, y + 4, 2, 5, "#3a2a62"); };
  sh(14, 66, 40); sh(40, 100, 66); sh(14, 66, 92);
}

export interface BedLightEnv {
  weather: string;                    // stars | rain | wind
  lampOn: boolean;
  curtAmt: number;                    // độ kéo rèm hiện tại (0–1)
  frame: number;                      // nhịp hiện tại (hạt bụi, quầng đèn, tranh dạ quang)
  spots: { hole: LightSpot[]; glow: LightSpot[] };   // nguồn sáng của đồ vật
  cats: { x: number; y: number; canvas: CanvasImageSource }[];   // mèo nằm trong vệt trăng được làm rõ màu lông
}

const moonBeam = new LayerCache(160, 90), moonPanes = new LayerCache(320, 180);   // ánh trăng: vẽ lại khi rèm đổi

/** Lớp ánh sáng 160×90: đêm tối, đèn ngủ, nến, ánh trăng qua cửa sổ (chùm sáng, ô sáng trên sàn, bụi), tranh dạ quang. */
export function drawBedLight(c: Ctx, e: BedLightEnv): void {
  const lamp = e.lampOn, g = CURTAIN_GEO.bed, f = e.frame;
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, 160, 90);
  c.fillStyle = `rgba(10,6,30,${lamp ? 0.42 : 0.80})`; c.fillRect(0, 0, 160, 90);
  // phần kính còn nhìn thấy giữa hai tấm rèm (logic px): ánh sáng cửa sổ chỉ nằm trong khoảng này, không tràn sang rèm
  const { gl, gr, open } = glassGap(g, e.curtAmt, BW.gx, BW.gw);
  c.globalCompositeOperation = "destination-out";
  if (lamp) { const gd = c.createRadialGradient(147, 52, 0, 147, 52, 38); gd.addColorStop(0, "rgba(0,0,0,.9)"); gd.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gd; c.fillRect(0, 0, 160, 90); }
  if (open > 0) { c.fillStyle = `rgba(0,0,0,${e.weather === "stars" ? 0.78 : 0.52})`; c.fillRect(gl / 2, BW.gy / 2, open / 2, BW.gh / 2); }
  if (!lamp) { c.fillStyle = "rgba(0,0,0,.30)"; c.fillRect(BART.x / 2, BART.y / 2, 18, 14); }   // tranh nhô nhẹ khỏi bóng tối
  paintSpots(c, e.spots.hole);
  c.globalCompositeOperation = "source-over";
  paintSpots(c, e.spots.glow);
  if (lamp) {                                          // đèn ngủ: quầng vàng ấm quanh đèn, lan về phía giường
    const gw2 = c.createRadialGradient(147, 54, 0, 147, 54, 34); gw2.addColorStop(0, `rgba(247,208,112,${0.17 + 0.02 * ((f >> 3) % 2)})`); gw2.addColorStop(1, "rgba(247,208,112,0)");
    c.fillStyle = gw2; c.fillRect(0, 0, 160, 90);
  }
  if (open > 6) {                                      // ánh trăng (phương án C): chùm sáng mềm + hình ô cửa sổ sắc nét trên sàn + hạt bụi + viền sáng mảnh
    const k = open / BW.gw, mw = e.weather === "stars" ? 1 : 0.5, x0 = gl / 2, x1 = gr / 2, ow = x1 - x0, y0 = 38, y1 = 80, dx = 47;   // chùm sáng dài tới sàn (y1=80), cùng độ dốc cũ; y0=38: xuất phát đúng mép dưới khung cửa sổ; dx giữ nguyên góc nghiêng cũ
    // chùm sáng mềm vẽ ra canvas phụ + làm mờ nhẹ (tránh lốm đốm do alpha quá thấp)
    // (cả hai chỉ phụ thuộc phần kính hở gl–gr nên cache theo đó, không vẽ lại mỗi nhịp)
    const fc = moonBeam.get(`${gl}|${gr}`, fx => {
      fx.filter = "blur(1.6px)";
      const gs = fx.createLinearGradient(x0, y0, x0 + dx, y1); gs.addColorStop(0, "rgba(165,185,255,.9)"); gs.addColorStop(1, "rgba(165,185,255,.15)");
      fx.fillStyle = gs; fx.beginPath(); fx.moveTo(x0, y0); fx.lineTo(x1, y0); fx.lineTo(x1 + dx, y1); fx.lineTo(x0 + dx, y1); fx.closePath(); fx.fill(); fx.filter = "none";
    });
    // hình ô cửa sổ chiếu xuống sàn trước giường: 4 ô kính, thanh chữ thập để lại khe tối
    const px = x0 + 27, py = 64, sh = 0.68, fy = 0.6, ph = BW.gh / 2, mx = ow / 2, my = ph / 2;   // vệt sàn lớn, thẳng hàng với đáy chùm sáng
    const pc = moonPanes.get(`${gl}|${gr}`, p2 => {
      p2.setTransform(2, 0, 0, 2, 0, 0); p2.filter = "blur(0.7px)"; p2.fillStyle = "#afc3ff";
      const pane = (u0: number, u1: number, v0: number, v1: number) => { p2.beginPath(); p2.moveTo(px + u0 + sh * v0, py + fy * v0); p2.lineTo(px + u1 + sh * v0, py + fy * v0); p2.lineTo(px + u1 + sh * v1, py + fy * v1); p2.lineTo(px + u0 + sh * v1, py + fy * v1); p2.closePath(); p2.fill(); };
      pane(0, mx - 0.5, 0, my - 0.5); pane(mx + 0.5, ow, 0, my - 0.5); pane(0, mx - 0.5, my + 0.5, ph); pane(mx + 0.5, ow, my + 0.5, ph); p2.filter = "none";   // 4 ô kính, đủ thanh chữ thập
    });
    const p2 = pc.getContext("2d")!;
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.30 * mw * k; c.drawImage(fc, 0, 0);   // chùm sáng làm bớt tối không khí
    c.globalAlpha = 0.62 * mw * k; c.drawImage(pc, 0, 0, 160, 90); c.globalAlpha = 1;                              // ô sáng trên sàn đục thủng bóng tối
    c.globalCompositeOperation = "source-over";
    c.fillStyle = `rgba(150,170,245,${0.10 * k})`; c.fillRect(x0, BW.gy / 2, ow, BW.gh / 2);               // kính sáng nhẹ
    c.globalAlpha = 0.17 * mw * k; c.drawImage(fc, 0, 0); c.globalAlpha = 1;
    c.globalAlpha = 0.22 * mw * k; c.drawImage(pc, 0, 0, 160, 90); c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {                       // hạt bụi lấp lánh trôi chậm trong chùm sáng
      const t = (f * 0.004 * (1 + (i % 3) * 0.4) + i * 0.17) % 1, yy = y0 + (y1 - y0) * t, tw = 0.5 + 0.5 * Math.sin(f * 0.15 + i * 1.7);
      const xx = x0 + ow * ((i * 0.37 + 0.12) % 1) + dx * t + Math.sin(f * 0.05 + i * 2) * 1.5;
      c.fillStyle = `rgba(225,235,255,${0.4 * tw * mw * k})`; c.fillRect(Math.floor(xx), Math.floor(yy), 1, 1);
    }
    e.cats.forEach(o => {   // mèo nằm trong vệt trăng: đục bớt bóng tối theo đúng hình mèo (55%) để màu lông rõ hơn
      const lit = Math.min(1, p2.getImageData(Math.round(o.x + 12), Math.round(o.y + 9), 1, 1).data[3] / 255 * 1.6) * mw * k;
      if (lit <= 0.02) return;
      c.globalCompositeOperation = "destination-out"; c.globalAlpha = 0.55 * lit; c.drawImage(o.canvas, o.x / 2, o.y / 2, 12, 6.5);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    });
  }
  if (!lamp) {                                         // tranh dạ quang: trăng, sao và đường núi phát sáng xanh ngọc rất khẽ
    const pl = 0.85 + 0.15 * Math.sin(f * 0.08), px = (v: number) => Math.floor(v / 2);
    const mx = (BART.ix + BART.moon[0]) / 2, my = (BART.iy + BART.moon[1]) / 2, gm = c.createRadialGradient(mx, my, 0, mx, my, 6);
    gm.addColorStop(0, `rgba(170,255,225,${0.34 * pl})`); gm.addColorStop(1, "rgba(170,255,225,0)"); c.fillStyle = gm; c.fillRect(mx - 7, my - 7, 14, 14);
    c.fillStyle = `rgba(190,255,230,${0.5 * pl})`; BART.stars.forEach(([a, b]) => c.fillRect(px(BART.ix + a), px(BART.iy + b), 1, 1));
    c.fillStyle = `rgba(140,235,200,${0.22 * pl})`; for (let dx = 0; dx < BART.iw; dx += 2) c.fillRect(px(BART.ix + dx), px(BART.iy + 11 - bartRidge(dx)), 1, 1);
  }
}
