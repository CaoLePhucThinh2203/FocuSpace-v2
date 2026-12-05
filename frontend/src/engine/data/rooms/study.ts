import { ROOM_H as H, ROOM_W as W } from "@focuspace/shared";
import { LayerCache } from "../../core/layerCache";
import { type Ctx, R, disc, rng } from "../../core/pixel";
import { type LightSpot, paintSpots } from "../../systems/lighting";
import { CURTAIN_GEO, glassGap } from "./curtains";

/**
 * Hình Phòng học (Bước 5.5): lớp tĩnh, bàn học, lớp ánh sáng.
 * Đồng bộ bảng màu 24 màu hue-shifted và hướng sáng trên-trái theo docs/ART-STYLE.md,
 * giữ nguyên chữ ký và tọa độ hợp đồng (khung cửa sổ, 3 kệ treo, lò sưởi, mặt bàn y = 115).
 */
export type FireSide = "left" | "right";
export const FY = 16;   // lò sưởi dịch lên 16 px: đáy chân lò nằm ở hàng sàn số 1 (y 112–120)
/** Độ dời ngang của lò sưởi khi đặt bên trái. */
export const fireDx = (side: FireSide): number => (side === "left" ? -266 : 0);

export const STUDY_RUGS = [
  { n: "Đỏ rượu", a: "#6e3136", b: "#8a3e40", c: "#d9a452", d: "#422823" },
  { n: "Xanh rêu", a: "#1e3b38", b: "#2f634d", c: "#8cc26e", d: "#141224" },
  { n: "Xanh lam", a: "#272442", b: "#3c4b70", c: "#c2c6de", d: "#141224" },
  { n: "Kem len", a: "#857363", b: "#b8a48c", c: "#fff4d6", d: "#6b4031" },
];

function drawPainting(c: Ctx, x: number, y: number) {   // tranh phong cảnh 52×40: núi tuyết, rừng thông, hồ hoàng hôn
  R(c, x + 2, y + 2, 52, 40, "rgba(20,18,36,.34)");
  // Khung vàng đồng vát cạnh theo hướng sáng trên-trái
  R(c, x, y, 52, 40, "#231718");
  R(c, x + 1, y + 1, 50, 38, "#d9a452");
  R(c, x + 1, y + 1, 50, 1, "#f2d58a");
  R(c, x + 1, y + 1, 1, 38, "#f2d58a");
  R(c, x + 50, y + 2, 1, 37, "#6b4031");
  R(c, x + 2, y + 38, 49, 1, "#6b4031");
  R(c, x + 3, y + 3, 46, 34, "#966144");
  R(c, x + 4, y + 4, 44, 32, "#422823");
  // Bo giấy kem (matting) + viền vát lõm ôm sát 4 cạnh lòng tranh
  R(c, x + 5, y + 5, 42, 30, "#e8d8be");
  R(c, x + 5, y + 5, 42, 1, "#fff4d6");
  R(c, x + 5, y + 34, 42, 1, "#b8a48c");
  R(c, x + 6, y + 6, 40, 28, "#b8a48c");
  R(c, x + 6, y + 6, 40, 1, "#857363");
  R(c, x + 6, y + 6, 1, 28, "#857363");

  const ix = x + 7, iy = y + 7, iw = 38;
  c.save();
  c.beginPath();
  c.rect(ix, iy, iw, 26);
  c.clip();
  // Bầu trời hoàng hôn 5 dải hue-shifted
  ["#48446b", "#7c7a9e", "#c7787c", "#e88743", "#f2d58a"].forEach((col, i) =>
    R(c, ix, iy + Math.floor(i * 3.5), iw, 4, col)
  );
  disc(c, ix + 27, iy + 14, 6, 6, "rgba(255,244,214,.32)");
  disc(c, ix + 27, iy + 14, 4, 4, "#fff4d6");
  // Cánh chim nhỏ
  [[5, 12], [9, 9]].forEach(([bx, by]) => {
    R(c, ix + bx, iy + by, 1, 1, "#272442");
    R(c, ix + bx + 1, iy + by + 1, 1, 1, "#272442");
    R(c, ix + bx + 2, iy + by, 1, 1, "#272442");
  });
  // Dãy núi tuyết
  for (let dx = 0; dx < iw; dx++) {
    const h = Math.round(
      Math.max(
        15 - Math.abs(dx - 12) * 0.85,
        9 - Math.abs(dx - 31) * 0.8,
        6 - Math.abs(dx - 3) * 0.7
      )
    );
    const top = iy + 17 - h;
    const lit = dx <= 12 || (dx > 22 && dx <= 31);
    const sn = Math.max(2, Math.round(h * 0.4));
    if (h <= 0) continue;
    R(c, ix + dx, top, 1, sn, lit ? "#fff4d6" : "#c2c6de");
    R(c, ix + dx, top + sn, 1, h - sn, lit ? "#7c7a9e" : "#48446b");
  }
  // Rừng thông viền bờ (cao thấp tự nhiên)
  R(c, ix, iy + 16, iw, 2, "#1e3b38");
  for (let dx = 0; dx < iw; dx += 3) {
    const th = 3 + ((dx * 5 + 2) % 4);
    for (let k = 0; k < th; k++) {
      R(c, ix + dx - (k >> 1) + 1, iy + 18 - th + k, 1 + (k >> 1) * 2, 1, k % 2 ? "#1e3b38" : "#2f634d");
    }
  }
  // Mặt hồ hoàng hôn chuyển sắc dịu (không còn dải đen ở đáy)
  ([["#7c8eb2", 18], ["#6278a1", 20], ["#4e648c", 22], ["#3e5075", 24]] as const).forEach(([col, ry]) =>
    R(c, ix, iy + ry, iw, 2, col)
  );
  // Vệt nắng phản chiếu trên hồ (thu nhỏ dần xuống dưới)
  ([
    [24, 19, 6, "#fff4d6"],
    [25, 20, 5, "#f2d58a"],
    [24, 21, 4, "#f2d58a"],
    [26, 22, 4, "#e8b274"],
    [25, 23, 3, "#e8b274"],
    [26, 24, 2, "#d99a62"],
  ] as const).forEach(([rx, ry, rw, col]) => R(c, ix + rx, iy + ry, rw, 1, col));
  // Bóng rừng phản chiếu dịu trên mặt nước
  for (let dx = 2; dx < 20; dx += 4) R(c, ix + dx, iy + 19 + (dx % 3) * 2, 3, 1, "#2e4d54");
  // Bóng bo giấy rất nhẹ ở cạnh trên lòng tranh
  R(c, ix, iy, iw, 1, "rgba(20,18,36,.15)");
  c.restore();
}

function drawStudyRug(c: Ctx, rug: number) {   // thảm dưới bàn: 4 họa tiết, có bóng tiếp đất và tua rua 2 tông
  const g = STUDY_RUGS[rug] || STUDY_RUGS[0], k = rug | 0;
  const x0 = 66, y0 = 150, x1 = 254, y1 = 176;
  R(c, x0 + 1, y0 + 2, x1 - x0, y1 - y0, "rgba(20,18,36,.24)");
  R(c, x0, y0, x1 - x0, y1 - y0, g.a);
  R(c, x0, y0, x1 - x0, 1, g.d);
  R(c, x0, y1 - 1, x1 - x0, 1, g.d);
  R(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, g.b);

  if (k === 0) {
    R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.d);
    R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.d);
    for (let x = 72; x < 248; x += 8) {
      R(c, x, 155, 4, 2, g.c);
      R(c, x + 4, 169, 4, 2, g.c);
    }
    R(c, 70, 160, 180, 1, g.d);
    R(c, 70, 164, 180, 1, g.d);
  } else {
    for (let y = y0 + 6; y < y1 - 6; y += 6) {
      for (let x = x0 + 8; x < x1 - 10; x += 8) {
        if (k === 1) {
          if (((x + y) / 6 | 0) % 2 === 0) R(c, x, y, 6, 4, g.a);
        } else if (k === 2) {
          disc(c, x + 3, y + 2, 2, 1.5, g.c);
        } else {
          R(c, x, y + 2, 8, 1, g.c);
        }
      }
    }
    R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.c);
    R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.c);
  }
  // Tua rua hai đầu thảm
  for (let y = y0 + 2; y < y1; y += 4) {
    R(c, x0 - 2, y, 2, 1, g.c);
    R(c, x0 - 2, y + 1, 2, 1, g.d);
    R(c, x1, y, 2, 1, g.c);
    R(c, x1, y + 1, 2, 1, g.d);
  }
}

/** Lớp tĩnh: tường gỗ, sàn, thảm, khung cửa sổ (kính x 124–196, y 18–70), tranh, giá treo, lò sưởi, lưng ghế. */
export function drawStudyStatic(c: Ctx, o: { fireSide: FireSide; rug: number }): void {
  const r = rng(7);

  // Tường ốp gỗ dọc (hue-shifted ấm, có khe ghép và gờ bắt sáng)
  for (let x = 0; x < W; x += 16) {
    R(c, x, 0, 16, 112, (x / 16) % 2 ? "#422823" : "#4b2e27");
    R(c, x, 0, 1, 112, "#231718");
    R(c, x + 1, 5, 1, 100, "#57352c");
    for (let k = 0; k < 4; k++) {
      R(c, x + 3 + Math.floor(r() * 10), 6 + Math.floor(r() * 94), 1, 4 + Math.floor(r() * 8), "#38211e");
    }
    // Đinh gỗ chìm trên-dưới mỗi tấm ván
    R(c, x + 8, 8, 1, 1, "#231718");
    R(c, x + 8, 100, 1, 1, "#231718");
  }
  // Phào trần & bóng đổ nhẹ
  R(c, 0, 0, W, 4, "#2c1b1a");
  R(c, 0, 4, W, 1, "#6b4031");
  R(c, 0, 5, W, 2, "rgba(20,18,36,.24)");
  // Chân tường (baseboard)
  R(c, 0, 104, W, 1, "#231718");
  R(c, 0, 105, W, 1, "#6b4031");
  R(c, 0, 106, W, 6, "#2c1b1a");
  R(c, 0, 111, W, 1, "#231718");

  // Sàn gỗ ngang với mạch ghép so le và vân gỗ
  const rf = rng(23);
  for (let y = 112, row = 0; y < H; y += 8, row++) {
    R(c, 0, y, W, 8, row % 2 ? "#6b4031" : "#754736");
    R(c, 0, y, W, 1, "#422823");
    R(c, 0, y + 1, W, 1, row % 2 ? "#7a4a38" : "#87543e");
    for (let k = 0; k < 3; k++) {
      R(c, Math.floor(rf() * (W - 14)), y + 3 + Math.floor(rf() * 4), 6 + Math.floor(rf() * 10), 1, "#5c362a");
    }
    for (let x = (row * 37) % 60; x < W; x += 60) {
      R(c, x, y, 1, 8, "#422823");
      R(c, x + 1, y + 1, 1, 7, "#87543e");
    }
  }
  // Bóng chân tường hắt xuống sàn
  R(c, 0, 112, W, 2, "rgba(20,18,36,.26)");

  drawStudyRug(c, o.rug);

  // Khung cửa sổ — đặt chính giữa tường (tâm x = 160, kính x 124–196, y 18–70)
  R(c, 119, 13, 84, 64, "rgba(20,18,36,.30)");
  R(c, 118, 12, 84, 64, "#231718");
  R(c, 120, 14, 80, 60, "#966144");
  R(c, 120, 14, 80, 1, "#c4895d");
  R(c, 120, 14, 1, 60, "#c4895d");
  R(c, 199, 15, 1, 59, "#6b4031");
  R(c, 123, 17, 74, 54, "#422823");
  // Bậu cửa sổ nổi
  R(c, 116, 74, 88, 4, "#966144");
  R(c, 116, 74, 88, 1, "#c4895d");
  R(c, 116, 77, 88, 1, "#6b4031");
  R(c, 116, 78, 88, 2, "#422823");
  R(c, 116, 80, 88, 2, "rgba(20,18,36,.30)");

  // Tranh treo tường bên trái (dời sang phải khi lò sưởi ở bên trái)
  drawPainting(c, o.fireSide === "left" ? 58 : 40, 24);

  // Giá treo tường 3 tầng (giữ đúng tọa độ đặt đồ vật: y 40, 66, 92)
  const sh = (x0: number, x1: number, y: number) => {
    const w = x1 - x0;
    R(c, x0 + 1, y + 4, w, 3, "rgba(20,18,36,.26)");
    R(c, x0, y, w, 3, "#966144");
    R(c, x0, y, w, 1, "#c4895d");
    R(c, x0, y + 2, w, 1, "#6b4031");
    R(c, x0, y + 3, w, 1, "#231718");
    // Ke đỡ hai đầu có bắt sáng bên trái
    R(c, x0 + 3, y + 4, 2, 5, "#422823");
    R(c, x0 + 3, y + 4, 1, 4, "#6b4031");
    R(c, x1 - 5, y + 4, 2, 5, "#422823");
    R(c, x1 - 5, y + 4, 1, 4, "#6b4031");
  };
  sh(226, 268, 40);
  sh(214, 262, 66);
  sh(236, 270, 92);

  // Lò sưởi — dịch lên FY = 16 px (đáy chân lò y = 120)
  c.save();
  c.translate(fireDx(o.fireSide), -FY);
  // Bóng đổ sau thân lò
  R(c, 277, 61, 42, 76, "rgba(20,18,36,.24)");
  // Khối gạch đất nung với sắc độ xen kẽ
  R(c, 278, 60, 40, 62, "#8f4a3a");
  const brickCols = ["#8f4a3a", "#9e5340", "#7c3f34", "#b85d43"];
  for (let y = 62, row = 0; y < 122; y += 4, row++) {
    const off = (row % 2) * 4;
    for (let x = 278 - off, idx = row; x < 318; x += 8, idx++) {
      const bx = Math.max(278, x);
      const bw = Math.min(318, x + 8) - bx;
      if (bw > 0) R(c, bx, y, bw, 3, brickCols[(idx * 3 + row) % brickCols.length]);
    }
    R(c, 278, y, 40, 1, "#422823");
    for (let x = 278 + off; x < 318; x += 8) R(c, x, y, 1, 4, "#422823");
  }
  // Bắt sáng mép trái & bóng mép phải thân lò
  R(c, 278, 61, 1, 61, "#b85d43");
  R(c, 317, 61, 1, 61, "#422823");

  // Bệ mặt lò (mantelpiece) + bóng đổ xuống gạch
  R(c, 274, 56, 48, 5, "#6b4031");
  R(c, 274, 56, 48, 1, "#c4895d");
  R(c, 274, 57, 48, 1, "#966144");
  R(c, 274, 60, 48, 1, "#231718");
  R(c, 276, 61, 44, 2, "rgba(20,18,36,.32)");

  // Hốc lửa vòm sâu
  R(c, 286, 88, 24, 34, "#141224");
  R(c, 287, 87, 22, 1, "#141224");
  R(c, 289, 86, 18, 1, "#141224");
  R(c, 284, 86, 2, 36, "#422823");
  R(c, 284, 86, 1, 36, "#6b4031");
  R(c, 310, 86, 2, 36, "#422823");
  R(c, 287, 85, 22, 1, "#422823");

  // Bệ đá & chân lò liền khối tới mặt sàn (đáy y = 136 − FY = 120)
  R(c, 274, 122, 48, 4, "#48446b");
  R(c, 274, 122, 48, 1, "#7c7a9e");
  R(c, 274, 125, 48, 1, "#272442");
  R(c, 276, 126, 44, 10, "#383454");
  R(c, 276, 126, 44, 1, "#7c7a9e");
  R(c, 276, 126, 1, 10, "#48446b");
  R(c, 319, 126, 1, 10, "#272442");
  R(c, 276, 135, 44, 1, "#141224");

  // Đồ trang trí nhỏ trên mặt lò (khung ảnh đồng & nến nhỏ)
  R(c, 282, 50, 6, 6, "#d9a452");
  R(c, 282, 50, 6, 1, "#f2d58a");
  R(c, 283, 51, 4, 4, "#48446b");
  R(c, 296, 48, 4, 8, "#e8d8be");
  R(c, 296, 48, 1, 8, "#fff4d6");
  R(c, 299, 48, 1, 8, "#b8a48c");
  R(c, 297, 46, 2, 2, "#f5b856");
  R(c, 297, 47, 1, 1, "#fff4d6");
  c.restore();

  // Ghế (lưng ghế phía sau nhân vật)
  R(c, 144, 78, 32, 4, "#6b4031");
  R(c, 144, 78, 32, 1, "#966144");
  R(c, 144, 81, 32, 1, "#422823");
  R(c, 147, 88, 26, 3, "#422823");
  R(c, 147, 88, 26, 1, "#6b4031");
  R(c, 144, 78, 3, 40, "#422823");
  R(c, 144, 78, 1, 40, "#6b4031");
  R(c, 173, 78, 3, 40, "#422823");
  R(c, 173, 78, 1, 40, "#6b4031");
}

/** Bàn hộp: thân kín, che toàn bộ phần dưới của nhân vật và ghế (mặt bàn y = 115). */
export function drawStudyDesk(c: Ctx): void {
  // Bóng tiếp đất dưới chân bàn
  R(c, 90, 158, 140, 4, "rgba(20,18,36,.34)");
  // Mặt bàn dày vát cạnh (mép sáng trên-trái)
  R(c, 92, 114, 136, 4, "#966144");
  R(c, 92, 114, 136, 1, "#c4895d");
  R(c, 92, 114, 1, 4, "#c4895d");
  R(c, 92, 117, 136, 1, "#6b4031");
  // Thân bàn chính
  R(c, 94, 118, 132, 40, "#6b4031");
  R(c, 94, 118, 132, 1, "#231718");   // bóng đổ ngay dưới mép mặt bàn
  R(c, 94, 119, 132, 1, "#422823");
  R(c, 94, 119, 2, 39, "#966144");    // cạnh sáng bên trái
  R(c, 224, 119, 2, 39, "#422823");   // cạnh tối bên phải
  // Chân đế bàn
  R(c, 94, 155, 132, 3, "#422823");
  R(c, 94, 155, 132, 1, "#6b4031");
  R(c, 94, 157, 132, 1, "#231718");
  // Panel âm trang trí ở mặt trước bàn
  R(c, 102, 124, 116, 27, "#593529");
  R(c, 102, 124, 116, 1, "#422823");
  R(c, 102, 124, 1, 27, "#422823");
  R(c, 102, 150, 116, 1, "#966144");
  R(c, 217, 124, 1, 27, "#966144");
  // Vân gỗ ngang nhẹ trong lòng panel
  const r = rng(99);
  for (let k = 0; k < 14; k++) {
    R(c, 106 + Math.floor(r() * 104), 127 + Math.floor(r() * 21), 6 + Math.floor(r() * 10), 1, "#4b2c23");
  }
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
  c.fillStyle =
    w === "clear"
      ? `rgba(24,18,16,${dark})`
      : w === "sunset"
        ? `rgba(42,18,30,${dark})`
        : `rgba(14,14,30,${dark})`;
  c.fillRect(0, 0, 160, 90);

  c.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, a: number) => {
    const grd = c.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(0,0,0,${a})`);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = grd;
    c.fillRect(0, 0, 160, 90);
  };
  if (e.lampOn && lampObj) hole((lampObj.x + 10) / 2, (lampObj.y + 6) / 2, 34, 0.95);
  if (e.fireOn) hole(149 + FDX / 2, 52 - FY / 2, 26 * flick, 0.9);
  paintSpots(c, e.spots.hole);
  if (open > 0) {
    c.fillStyle = `rgba(0,0,0,${w === "clear" || w === "sunset" ? 0.78 : 0.4})`;
    c.fillRect(gl / 2, 9, open / 2, 26);
  }

  c.globalCompositeOperation = "source-over";
  const glow = (x: number, y: number, r: number, col: string) => {
    const grd = c.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, col);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = grd;
    c.fillRect(0, 0, 160, 90);
  };
  if (e.lampOn && lampObj) glow((lampObj.x + 10) / 2, (lampObj.y + 8) / 2, 30, "rgba(242,213,138,.20)");
  if (e.fireOn) glow(149 + FDX / 2, 54 - FY / 2, 24 * flick, `rgba(232,135,67,${0.17 * flick})`);
  paintSpots(c, e.spots.glow);

  {
    const day = w === "clear" || w === "sunset";
    const col = w === "sunset" ? "245,175,135" : day ? "255,244,214" : flash ? "194,198,222" : "102,140,198";
    const base = day ? 0.17 : flash ? 0.24 : 0.07;
    if (open > 6) {
      c.fillStyle = `rgba(${col},${(day ? 0.10 : flash ? 0.30 : 0.08) * k})`;
      c.fillRect(gl / 2, 9, open / 2, 26);
    }
    const dx = -10, L = 7;
    const fc = sunFan.get(`${gl}|${gr}|${curtAmt}|${col}`, fx => {
      fx.filter = "blur(1px)";
      const fan = (xa: number, xb: number, wt: number) => {
        if (xb - xa < 1 || wt <= 0) return;
        for (let i = 0; i < L; i++) {
          const sp = i * 9;
          const gr2 = fx.createLinearGradient(0, 9, 0, 88);
          const al = Math.min(1, (wt * 1.6) / L);
          gr2.addColorStop(0, `rgba(${col},${al})`);
          gr2.addColorStop(1, `rgba(${col},${al * 0.35})`);
          fx.fillStyle = gr2;
          fx.beginPath();
          fx.moveTo(xa, 9);
          fx.lineTo(xb, 9);
          fx.lineTo(xb + dx + sp, 88);
          fx.lineTo(xa + dx - sp, 88);
          fx.closePath();
          fx.fill();
        }
      };
      fan(gl / 2, gr / 2, open > 0 ? 1 : 0);
      fan(g.x0 / 2, Math.min(gl, g.x1) / 2, 0.22 * Math.min(1, curtAmt * 2 + 0.3));
      fan(Math.max(gr, g.x0) / 2, g.x1 / 2, 0.22 * Math.min(1, curtAmt * 2 + 0.3));
      fx.filter = "none";
    });
    c.globalAlpha = base * 0.62;
    c.drawImage(fc, 0, 0);
    c.globalAlpha = 1;
  }
}