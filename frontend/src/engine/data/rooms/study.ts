import { ROOM_H as H, ROOM_W as W } from "@focuspace/shared";
import { LayerCache } from "../../core/layerCache";
import { type Ctx, R, disc, rng } from "../../core/pixel";
import { type LightSpot, paintSpots } from "../../systems/lighting";
import { CURTAIN_GEO, glassGap } from "./curtains";

/**
 * Hình Phòng học (docs/ENGINE-REFACTOR.md, Bước 4b): lớp tĩnh, bàn học, lớp ánh sáng. Chép nguyên từ
 * engine cũ (roomEngine.js, đã xoá ở Bước 4e), chỉ đổi trạng thái phòng thành tham số. Thay hình phòng (Bước 5) = viết lại các hàm này,
 * giữ chữ ký và toạ độ các vùng mà engine dùng (khung cửa sổ, lò sưởi, mặt bàn — xem mục 4a của tài liệu).
 */
export type FireSide = "left" | "right";
export const FY = 16;   // lò sưởi dịch lên 16 px so với prototype: đáy chân lò nằm ở hàng sàn số 1 (y 112–120)
/** Độ dời ngang của lò sưởi khi đặt bên trái. */
export const fireDx = (side: FireSide): number => (side === "left" ? -266 : 0);

export const STUDY_RUGS = [{ n: "Đỏ rượu", a: "#6a3030", b: "#7d3a35", c: "#a35a44", d: "#5a2828" }, { n: "Xanh rêu", a: "#2f4a3a", b: "#3b5d49", c: "#8fc09a", d: "#243a2d" }, { n: "Xanh lam", a: "#27384f", b: "#34506f", c: "#9fc3e8", d: "#1d2b3d" }, { n: "Kem len", a: "#8a7360", b: "#a68f78", c: "#efe0c6", d: "#6e5a49" }];

function drawPainting(c: Ctx, x: number, y: number) {   // tranh phong cảnh 52×40 (gấp đôi tranh cũ): núi tuyết, rừng thông, hồ phản chiếu hoàng hôn
  R(c, x + 1, y + 2, 52, 40, "rgba(0,0,0,.28)");
  R(c, x, y, 52, 40, "#2b1a10"); R(c, x + 1, y + 1, 50, 38, "#c9a24a"); R(c, x + 1, y + 1, 50, 1, "#f0d27a"); R(c, x + 1, y + 1, 1, 38, "#e0bc5e"); R(c, x + 50, y + 2, 1, 37, "#8a6a2a"); R(c, x + 2, y + 38, 49, 1, "#8a6a2a");
  R(c, x + 4, y + 4, 44, 32, "#7a5a2a"); R(c, x + 5, y + 5, 42, 30, "#efe3c8");
  const ix = x + 7, iy = y + 7, iw = 38;
  c.save(); c.beginPath(); c.rect(ix, iy, iw, 26); c.clip();   // hình vẽ không tràn ra viền giấy trắng
  ["#4f6fb0", "#7a86c0", "#c58aa0", "#f2a56e", "#f8c98a"].forEach((col, i) => R(c, ix, iy + Math.floor(i * 3.5), iw, 4, col));
  disc(c, ix + 27, iy + 14, 6, 6, "rgba(255,240,190,.35)"); disc(c, ix + 27, iy + 14, 4, 4, "#fff0b8");
  [[5, 12], [9, 9]].forEach(([bx, by]) => { R(c, ix + bx, iy + by, 1, 1, "#3a2a44"); R(c, ix + bx + 1, iy + by + 1, 1, 1, "#3a2a44"); R(c, ix + bx + 2, iy + by, 1, 1, "#3a2a44"); });
  for (let dx = 0; dx < iw; dx++) {   // núi tuyết: đỉnh chính bên trái, đỉnh phụ bên phải
    const h = Math.round(Math.max(15 - Math.abs(dx - 12) * 0.85, 9 - Math.abs(dx - 31) * 0.8, 6 - Math.abs(dx - 3) * 0.7)), top = iy + 17 - h, lit = dx <= 12 || (dx > 22 && dx <= 31), sn = Math.max(2, Math.round(h * 0.4));
    if (h <= 0) continue;
    R(c, ix + dx, top, 1, sn, lit ? "#fff6e0" : "#d3cfe6"); R(c, ix + dx, top + sn, 1, h - sn, lit ? "#8a6f8a" : "#4a4a78");
  }
  for (let dx = 0; dx < iw; dx += 3) { const th = 4 + (dx * 7) % 3; for (let k = 0; k < th; k++) R(c, ix + dx - (k >> 1) + 1, iy + 17 + 1 - th + k, 1 + (k >> 1) * 2, 1, k % 2 ? "#1d3a42" : "#264a52"); }   // rừng thông
  R(c, ix, iy + 18, iw, 8, "#6f93bd");
  ([["#7fa8c8", 18], ["#6f93bd", 20], ["#5d82ad", 22], ["#4f78a0", 24]] as const).forEach(([col, ry]) => R(c, ix, iy + ry, iw, 2, col));
  for (let k = 0; k < 6; k++) R(c, ix + 24 + (k % 2) * 2, iy + 19 + k, 6 - (k % 3) * 2, 1, "#ffe3a0");   // vệt nắng trên hồ
  for (let dx = 2; dx < 20; dx += 4) R(c, ix + dx, iy + 19 + (dx % 3) * 2, 3, 1, "#264a52");   // bóng rừng phản chiếu
  c.restore();
  R(c, x + 5, y + 5, 42, 1, "#c9b88e"); R(c, x + 5, y + 34, 42, 1, "#d8cba4"); R(c, x + 6, y + 6, 40, 1, "#3a2a1a"); R(c, x + 6, y + 33, 40, 1, "#3a2a1a");
}

function drawStudyRug(c: Ctx, rug: number) {   // thảm dưới bàn: 4 họa tiết, đổi được như thảm phòng ngủ
  const g = STUDY_RUGS[rug] || STUDY_RUGS[0], k = rug | 0, x0 = 66, y0 = 150, x1 = 254, y1 = 176;
  R(c, x0, y0, x1 - x0, y1 - y0, g.a); R(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, g.b);
  if (k === 0) { for (let x = 72; x < 248; x += 8) { R(c, x, 155, 4, 2, g.c); R(c, x + 4, 169, 4, 2, g.c); } R(c, 70, 160, 180, 1, g.d); R(c, 70, 164, 180, 1, g.d); }
  else {
    for (let y = y0 + 6; y < y1 - 6; y += 6) for (let x = x0 + 8; x < x1 - 10; x += 8) {
      if (k === 1) { if (((x + y) / 6 | 0) % 2 === 0) R(c, x, y, 6, 4, g.a); } else if (k === 2) disc(c, x + 3, y + 2, 2, 1.5, g.c); else R(c, x, y + 2, 8, 1, g.c);
    }
    R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.c); R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.c);
  }
  for (let y = y0 + 2; y < y1; y += 4) { R(c, x0 - 2, y, 2, 1, g.c); R(c, x1, y, 2, 1, g.c); }   // tua rua hai đầu
}

/** Lớp tĩnh: tường gỗ, sàn, thảm, khung cửa sổ (kính x 124–196, y 18–70), tranh, giá treo, lò sưởi, lưng ghế. */
export function drawStudyStatic(c: Ctx, o: { fireSide: FireSide; rug: number }): void {
  const r = rng(7);
  // Tường gỗ
  for (let x = 0; x < W; x += 16) {
    R(c, x, 0, 16, 112, (x / 16) % 2 ? "#4f301e" : "#56351f");
    R(c, x, 0, 1, 112, "#2f1c12");
    for (let k = 0; k < 4; k++) R(c, x + 3 + r() * 10, r() * 100, 1, 4 + r() * 8, "#47291a");
    R(c, x + 8, 8, 1, 1, "#2a180f"); R(c, x + 8, 100, 1, 1, "#2a180f");
  }
  R(c, 0, 0, W, 4, "#3a2216"); R(c, 0, 4, W, 1, "#6e462b");
  R(c, 0, 105, W, 7, "#2f1c12"); R(c, 0, 105, W, 1, "#6e462b");
  // Sàn gỗ
  for (let y = 112, row = 0; y < H; y += 8, row++) {
    R(c, 0, y, W, 8, row % 2 ? "#6f4527" : "#784b2b");
    R(c, 0, y, W, 1, "#4a2e1a");
    for (let x = (row * 37) % 60; x < W; x += 60) R(c, x, y, 1, 8, "#4a2e1a");
  }
  drawStudyRug(c, o.rug);
  // Khung cửa sổ — đặt chính giữa tường (tâm x = 160)
  R(c, 118, 12, 84, 64, "#2b1a10"); R(c, 120, 14, 80, 60, "#8a5a35"); R(c, 121, 15, 78, 1, "#a8744a");
  R(c, 116, 74, 88, 4, "#a06e44"); R(c, 116, 74, 88, 1, "#c08a5a"); R(c, 116, 78, 88, 2, "#4e2f1b");
  // Tranh treo tường bên trái
  drawPainting(c, o.fireSide === "left" ? 58 : 40, 24);   // lò sưởi sang trái thì dời tranh sang phải để không bị che
  // Giá treo tường 3 tầng, độ dài và vị trí lệch nhau
  const sh = (x0: number, x1: number, y: number) => { R(c, x0, y, x1 - x0, 3, "#86552f"); R(c, x0, y, x1 - x0, 1, "#a8744a"); R(c, x0, y + 3, x1 - x0, 1, "#2b190f"); R(c, x0 + 3, y + 4, 2, 5, "#4e2f1b"); R(c, x1 - 5, y + 4, 2, 5, "#4e2f1b"); };
  sh(226, 268, 40); sh(214, 262, 66); sh(236, 270, 92);
  // Lò sưởi — dịch lên FY = 16 px để đáy chân lò nằm ở hàng sàn số 1 (y 112–120) thay vì hàng 3
  c.save(); c.translate(fireDx(o.fireSide), -FY);
  R(c, 278, 60, 40, 64, "#7b4a3a");
  for (let y = 62, i = 0; y < 122; y += 4, i++) { R(c, 278, y, 40, 1, "#5a3428"); for (let x = 278 + (i % 2) * 4; x < 318; x += 8) R(c, x, y, 1, 4, "#5a3428"); }
  R(c, 274, 56, 48, 5, "#5c3a23"); R(c, 274, 56, 48, 1, "#86552f");
  R(c, 286, 88, 24, 34, "#120b08"); R(c, 287, 87, 22, 1, "#120b08"); R(c, 289, 86, 18, 1, "#120b08");
  R(c, 284, 86, 2, 36, "#5a3428"); R(c, 310, 86, 2, 36, "#5a3428");
  R(c, 274, 122, 48, 4, "#6a5a52"); R(c, 274, 122, 48, 1, "#8a7a70");
  R(c, 276, 126, 44, 10, "#5c4a42"); R(c, 276, 126, 44, 1, "#7a6a60"); R(c, 276, 135, 44, 1, "#3a2c26");   // chân lò liền khối tới mặt sàn (đáy y = 136 − FY = 120)
  R(c, 282, 50, 6, 6, "#c9a24a"); R(c, 296, 48, 4, 8, "#d8cdb4"); R(c, 297, 46, 2, 2, "#ffd36b");
  c.restore();
  // Ghế (lưng ghế phía sau nhân vật)
  R(c, 144, 78, 32, 4, "#6b4226"); R(c, 144, 78, 32, 1, "#8a5a35");
  R(c, 144, 78, 3, 40, "#4e2f1b"); R(c, 173, 78, 3, 40, "#4e2f1b");
}

/** Bàn hộp: thân kín, không ngăn kéo, che toàn bộ phần dưới của nhân vật và ghế (mặt bàn y = 115). */
export function drawStudyDesk(c: Ctx): void {
  R(c, 90, 158, 140, 4, "rgba(0,0,0,.30)");
  R(c, 92, 114, 136, 4, "#a8744a"); R(c, 92, 114, 136, 1, "#c99560"); R(c, 92, 117, 136, 1, "#7a4e2c");
  R(c, 94, 118, 132, 40, "#6b4226");
  R(c, 94, 118, 132, 1, "#4e2f1b"); R(c, 94, 118, 2, 40, "#7a4e2c"); R(c, 224, 118, 2, 40, "#4e2f1b");
  R(c, 94, 155, 132, 3, "#4a2c18"); R(c, 94, 155, 132, 1, "#5c3a23");
  R(c, 102, 124, 116, 27, "#5c3a23"); R(c, 102, 124, 116, 1, "#47291a"); R(c, 102, 124, 1, 27, "#47291a");
  R(c, 102, 150, 116, 1, "#7a4e2c"); R(c, 217, 124, 1, 27, "#7a4e2c");
  const r = rng(99);
  for (let k = 0; k < 14; k++) R(c, 106 + r() * 106, 127 + r() * 21, 6 + r() * 10, 1, "#53341f");
}

export interface StudyLightEnv {
  weather: string;                    // clear | sunset | rain | storm
  lampOn: boolean; fireOn: boolean; fireSide: FireSide;
  curtAmt: number;                    // độ kéo rèm hiện tại (0–1, chạy dần tới đích)
  lamp: { x: number; y: number } | null;   // đèn bàn đang đặt
  flash: boolean;                     // chớp sáng lúc giông
  flick: number;                      // hệ số chập chờn 0,9–1 của nhịp này (lửa, nến)
  spots: { hole: LightSpot[]; glow: LightSpot[] };   // nguồn sáng của đồ vật (systems/lighting.ts)
}

const sunFan = new LayerCache(160, 90);   // quạt sáng từ cửa sổ: vẽ lại khi rèm hoặc trời đổi

/** Lớp ánh sáng 160×90: phủ tối theo trời, đục sáng quanh đèn bàn, lò sưởi, đồ vật, ô kính hở; quạt sáng từ cửa sổ. */
export function drawStudyLight(c: Ctx, e: StudyLightEnv): void {
  const w = e.weather, flash = e.flash, curtAmt = e.curtAmt, flick = e.flick, FDX = fireDx(e.fireSide), lampObj = e.lamp;
  c.clearRect(0, 0, 160, 90);
  const g = CURTAIN_GEO.study, SWX = 124, SWW = 72;   // phần kính còn thấy giữa hai tấm rèm
  const { gl, gr, open } = glassGap(g, curtAmt, SWX, SWW), k = Math.max(0, open) / SWW;
  let dark = w === "clear" ? 0.08 : w === "sunset" ? 0.16 : w === "rain" ? 0.42 : 0.52;
  if (!e.lampOn) dark += 0.08;
  if (!e.fireOn) dark += 0.05;
  if (flash) dark = 0.05 + 0.4 * curtAmt;
  c.globalCompositeOperation = "source-over";
  c.fillStyle = w === "clear" ? `rgba(20,14,8,${dark})` : w === "sunset" ? `rgba(44,14,28,${dark})` : `rgba(8,8,22,${dark})`; c.fillRect(0, 0, 160, 90);
  c.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 160, 90); };
  if (e.lampOn && lampObj) hole((lampObj.x + 10) / 2, (lampObj.y + 6) / 2, 34, 0.95);
  if (e.fireOn) hole(149 + FDX / 2, 52 - FY / 2, 26 * flick, 0.9);
  paintSpots(c, e.spots.hole);
  if (open > 0) { c.fillStyle = `rgba(0,0,0,${w === "clear" || w === "sunset" ? 0.78 : 0.4})`; c.fillRect(gl / 2, 9, open / 2, 26); }   // chỉ đục đúng phần kính còn hở
  c.globalCompositeOperation = "source-over";
  const glow = (x: number, y: number, r: number, col: string) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 160, 90); };
  if (e.lampOn && lampObj) glow((lampObj.x + 10) / 2, (lampObj.y + 8) / 2, 30, "rgba(255,196,110,.20)");
  if (e.fireOn) glow(149 + FDX / 2, 54 - FY / 2, 24 * flick, `rgba(255,120,50,${0.16 * flick})`);
  paintSpots(c, e.spots.glow);
  {                                                    // ánh sáng tỏa khắp phòng từ mép trên cửa sổ, nghiêng nhẹ sang trái; kính hở cho qua đủ, rèm chặn bớt (lọt khoảng 22%)
    const day = w === "clear" || w === "sunset", col = w === "sunset" ? "255,170,150" : day ? "255,240,200" : flash ? "200,220,255" : "110,140,210", base = day ? 0.17 : flash ? 0.24 : 0.07;
    if (open > 6) { c.fillStyle = `rgba(${col},${(day ? 0.10 : flash ? 0.30 : 0.08) * k})`; c.fillRect(gl / 2, 9, open / 2, 26); }
    // vẽ quạt sáng ra canvas phụ ở độ đậm đầy đủ rồi mới trộn một lần: tránh các lớp alpha quá thấp bị làm tròn gây lốm đốm
    // quạt chỉ phụ thuộc phần kính hở, độ kéo rèm và màu trời nên cache theo đó (khi rèm đứng yên không vẽ lại, không blur lại)
    const dx = -10, L = 7;
    const fc = sunFan.get(`${gl}|${gr}|${curtAmt}|${col}`, fx => {
      fx.filter = "blur(1px)";
      const fan = (xa: number, xb: number, wt: number) => {   // nhiều lớp quạt xếp chồng, càng ngoài càng loe rộng => mép mềm, phủ gần hết phòng
        if (xb - xa < 1 || wt <= 0) return;
        for (let i = 0; i < L; i++) {
          const sp = i * 9, gr2 = fx.createLinearGradient(0, 9, 0, 88), al = Math.min(1, wt * 1.6 / L);
          gr2.addColorStop(0, `rgba(${col},${al})`); gr2.addColorStop(1, `rgba(${col},${al * 0.35})`);
          fx.fillStyle = gr2; fx.beginPath(); fx.moveTo(xa, 9); fx.lineTo(xb, 9); fx.lineTo(xb + dx + sp, 88); fx.lineTo(xa + dx - sp, 88); fx.closePath(); fx.fill();
        }
      };
      fan(gl / 2, gr / 2, open > 0 ? 1 : 0);           // qua kính
      fan(g.x0 / 2, Math.min(gl, g.x1) / 2, 0.22 * Math.min(1, curtAmt * 2 + 0.3));   // lọt qua rèm trái (mỏng hơn)
      fan(Math.max(gr, g.x0) / 2, g.x1 / 2, 0.22 * Math.min(1, curtAmt * 2 + 0.3));   // lọt qua rèm phải
      fx.filter = "none";
    });
    c.globalAlpha = base * 0.62; c.drawImage(fc, 0, 0); c.globalAlpha = 1;
  }
}
