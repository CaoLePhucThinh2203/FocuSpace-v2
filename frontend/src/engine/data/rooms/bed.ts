import { ROOM_H as H, ROOM_W as W } from "@focuspace/shared";
import { LayerCache } from "../../core/layerCache";
import { type Ctx, R, disc, rng, tri } from "../../core/pixel";
import { type LightSpot, paintSpots } from "../../systems/lighting";
import { CURTAIN_GEO, glassGap } from "./curtains";

/**
 * Hình Phòng ngủ (Bước 5.7): lớp tĩnh và lớp ánh sáng.
 * Đồng bộ dải màu tím đêm hue-shifted + vàng ấm theo docs/ART-STYLE.md,
 * giữ nguyên chữ ký hàm và tọa độ hợp đồng (BW, BART, 3 kệ treo, giường, tủ đầu giường).
 */
export const BW = { gx: 130, gy: 18, gw: 60, gh: 50 };   // kính cửa sổ phòng ngủ

export const RUGS = [
  { n: "Tím sao", a: "#2e2452", b: "#3c3068", c: "#f2d58a", d: "#1b1533" },
  { n: "Xanh đêm", a: "#1d354a", b: "#294b63", c: "#8fb8db", d: "#122130" },
  { n: "Hồng nhạt", a: "#633654", b: "#7d486a", c: "#f2c4d4", d: "#422138" },
  { n: "Kem len", a: "#857363", b: "#b8a48c", c: "#fff4d6", d: "#6b4031" },
];

/** Tranh hồ núi phía trên giường; ix, iy: góc trong của ô tranh (lớp ánh sáng vẽ trăng, sao dạ quang theo đây). */
const BART = {
  x: 262,
  y: 24,
  ix: 267,
  iy: 29,
  iw: 26,
  stars: [[3, 1], [8, 2], [13, 1], [23, 3], [6, 5], [17, 2]] as [number, number][],
  moon: [19, 4] as [number, number],
};

const bartRidge = (dx: number) =>
  Math.round(Math.max(6 - Math.abs(dx - 6) * 0.8, 5 - Math.abs(dx - 17) * 0.7, 3));

function drawBedRug(c: Ctx, rug: number) {   // lót dưới giường, nhô ra bên trái và phía trước
  const g = RUGS[rug] || RUGS[0], k = rug | 0;
  const x0 = 174, x1 = 316, y0 = 122, y1 = 173;
  R(c, x0 + 1, y0 + 2, x1 - x0, y1 - y0, "rgba(10,8,24,.28)");
  R(c, x0, y0, x1 - x0, y1 - y0, g.a);
  R(c, x0, y0, x1 - x0, 1, g.d);
  R(c, x0, y1 - 1, x1 - x0, 1, g.d);
  R(c, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, g.b);
  for (let y = y0 + 8; y < y1 - 8; y += 8) {
    for (let x = x0 + 8; x < x1 - 10; x += 8) {
      if (k === 0) {
        R(c, x + ((y / 8) % 2) * 4, y, 2, 2, g.c);
      } else if (k === 1) {
        if ((((x + y) / 8) | 0) % 2 === 0) R(c, x, y, 8, 8, g.a);
      } else if (k === 2) {
        disc(c, x + 3, y + 3, 2, 2, g.c);
      } else {
        R(c, x, y + 3, 8, 1, g.c);
      }
    }
  }
  R(c, x0 + 4, y0 + 4, x1 - x0 - 8, 1, g.c);
  R(c, x0 + 4, y1 - 5, x1 - x0 - 8, 1, g.c);
  for (let y = y0 + 2; y < y1; y += 4) {
    R(c, x0 - 2, y, 2, 1, g.c);
    R(c, x0 - 2, y + 1, 2, 1, g.d);
    R(c, x1, y, 2, 1, g.c);
    R(c, x1, y + 1, 2, 1, g.d);
  }
}

function drawBedPainting(c: Ctx) {
  const { x, y, ix, iy, iw } = BART;
  // Bóng đổ & khung vàng kem vát cạnh (nổi trên tường tím đêm)
  R(c, x + 2, y + 2, 36, 28, "rgba(10,8,24,.38)");
  R(c, x, y, 36, 28, "#231718");
  R(c, x + 1, y + 1, 34, 26, "#d9a452");
  R(c, x + 1, y + 1, 34, 1, "#f2d58a");
  R(c, x + 1, y + 1, 1, 26, "#f2d58a");
  R(c, x + 34, y + 2, 1, 25, "#6b4031");
  R(c, x + 2, y + 26, 33, 1, "#6b4031");
  // Bo giấy kem & viền vát lõm 4 cạnh ôm gọn lòng tranh
  R(c, x + 3, y + 3, 30, 22, "#e8d8be");
  R(c, x + 3, y + 3, 30, 1, "#fff4d6");
  R(c, x + 3, y + 24, 30, 1, "#b8a48c");
  R(c, x + 4, y + 4, 28, 20, "#b8a48c");
  R(c, x + 4, y + 4, 28, 1, "#857363");
  R(c, x + 4, y + 4, 1, 20, "#857363");

  c.save();
  c.beginPath();
  c.rect(ix, iy, iw, 18);
  c.clip();
  // Bầu trời chạng vạng 8 dải mượt
  (
    [
      [2, "#2f2a60"],
      [2, "#46397a"],
      [2, "#62488e"],
      [1, "#845a98"],
      [1, "#b06e9a"],
      [1, "#d48492"],
      [1, "#e8a280"],
      [1, "#f2c48d"],
    ] as const
  ).reduce((yy, [h, col]) => {
    R(c, ix, iy + yy, iw, h, col);
    return yy + h;
  }, 0);
  // Trăng & sao
  disc(c, ix + BART.moon[0], iy + BART.moon[1], 4.5, 4.5, "rgba(255,244,214,.28)");
  disc(c, ix + BART.moon[0], iy + BART.moon[1], 3, 3, "#fff4d6");
  BART.stars.forEach(([a, b]) => R(c, ix + a, iy + b, 1, 1, "#fff4d6"));
  // Hai lớp núi tím
  for (let dx = 0; dx < iw; dx++) {
    const h = bartRidge(dx);
    R(c, ix + dx, iy + 11 - h, 1, h, "#635596");
    R(c, ix + dx, iy + 11 - h, 1, 1, "#8f7fc0");
    const h2 = Math.round(3 + 1.5 * Math.sin(dx * 0.4 + 1));
    R(c, ix + dx, iy + 11 - h2 + 1, 1, h2 - 1, "#443e7a");
  }
  // Mặt hồ chuyển sắc dịu
  ["#527ca8", "#486e99", "#486e99", "#3d5e88", "#3d5e88", "#324f78", "#2a4268"].forEach((col, i) =>
    R(c, ix, iy + 11 + i, iw, 1, col)
  );
  // Phản chiếu ánh trăng & gợn nước
  R(c, ix + 18, iy + 12, 3, 1, "#fff4d6");
  R(c, ix + 19, iy + 14, 2, 1, "#f2d58a");
  R(c, ix + 8, iy + 13, 5, 1, "#7299c2");
  R(c, ix + 2, iy + 15, 4, 1, "#6288b0");
  // Rặng thông tiền cảnh
  tri(c, ix + 3, iy + 17, 9, "#1d2b47");
  tri(c, ix + 7, iy + 17, 6, "#243554");
  tri(c, ix + 23, iy + 17, 7, "#1d2b47");
  // Bóng bo giấy nhẹ mép trên-trái
  R(c, ix, iy, iw, 1, "rgba(14,12,28,.18)");
  R(c, ix, iy, 1, 18, "rgba(14,12,28,.14)");
  c.restore();
}

/** Lớp tĩnh: tường, sàn, thảm, khung cửa sổ (kính BW), tranh, giường, tủ đầu giường, giá treo. */
export function drawBedStatic(c: Ctx, o: { rug: number }): void {
  const r = rng(21);

  // Tường tím than hue-shifted, sọc giấy dán tường tinh tế
  R(c, 0, 0, W, 112, "#1c1636");
  for (let x = 0; x < W; x += 12) {
    R(c, x, 0, 6, 112, "#221b40");
    R(c, x, 0, 1, 112, "#16112c");
    R(c, x + 6, 0, 1, 112, "#28204a");
  }
  for (let k = 0; k < 26; k++) R(c, Math.floor(r() * W), 8 + Math.floor(r() * 90), 1, 1, "#32285c");

  // Phào trần + bóng đổ
  R(c, 0, 0, W, 4, "#141224");
  R(c, 0, 4, W, 1, "#3a3163");
  R(c, 0, 5, W, 2, "rgba(10,8,24,.26)");
  // Chân tường (baseboard)
  R(c, 0, 104, W, 1, "#141224");
  R(c, 0, 105, W, 1, "#3a3163");
  R(c, 0, 106, W, 6, "#141224");
  R(c, 0, 111, W, 1, "#0d0a1a");

  // Sàn gỗ tím đêm với mạch ghép so le và vân gỗ
  const rf = rng(43);
  for (let y = 112, row = 0; y < H; y += 8, row++) {
    R(c, 0, y, W, 8, row % 2 ? "#241d3d" : "#2a2247");
    R(c, 0, y, W, 1, "#141224");
    R(c, 0, y + 1, W, 1, row % 2 ? "#2f264f" : "#352c59");
    for (let k = 0; k < 3; k++) {
      R(c, Math.floor(rf() * (W - 14)), y + 3 + Math.floor(rf() * 4), 6 + Math.floor(rf() * 10), 1, "#1d1733");
    }
    for (let x = (row * 41) % 64; x < W; x += 64) {
      R(c, x, y, 1, 8, "#141224");
      R(c, x + 1, y + 1, 1, 7, "#352c59");
    }
  }
  R(c, 0, 112, W, 2, "rgba(10,8,24,.28)");

  drawBedRug(c, o.rug);

  // Khung cửa sổ (kính BW: x 130–190, y 18–68)
  R(c, 127, 15, 68, 58, "rgba(10,8,24,.32)");
  R(c, 126, 14, 68, 58, "#141224");
  R(c, 128, 16, 64, 54, "#3b3260");
  R(c, 128, 16, 64, 1, "#5c508a");
  R(c, 128, 16, 1, 54, "#5c508a");
  R(c, 191, 17, 1, 53, "#272442");
  R(c, 129, 17, 62, 52, "#201a38");
  // Bậu cửa sổ nổi
  R(c, 122, 70, 76, 4, "#48446b");
  R(c, 122, 70, 76, 1, "#7c7a9e");
  R(c, 122, 73, 76, 1, "#272442");
  R(c, 122, 74, 76, 2, "#141224");
  R(c, 122, 76, 76, 2, "rgba(10,8,24,.30)");

  drawBedPainting(c);

  // Giường (lật ngang: đầu giường sát góc phải)
  c.save();
  c.translate(376, 0);
  c.scale(-1, 1);
  R(c, 60, 128, 130, 4, "rgba(10,8,24,.36)");
  // Đầu giường có panel chìm & gờ bắt sáng
  R(c, 62, 56, 12, 72, "#463673");
  R(c, 62, 56, 12, 2, "#6c59a3");
  R(c, 62, 56, 12, 1, "#8a78bd");
  R(c, 62, 58, 2, 70, "#5e4c91");
  R(c, 72, 58, 2, 70, "#2b204d");
  R(c, 64, 66, 8, 2, "#2b204d");
  R(c, 64, 68, 8, 1, "#5e4c91");
  R(c, 64, 76, 8, 2, "#2b204d");
  R(c, 64, 78, 8, 1, "#5e4c91");
  R(c, 64, 86, 8, 2, "#2b204d");
  R(c, 64, 88, 8, 1, "#5e4c91");
  // Khung thành giường
  R(c, 74, 112, 112, 14, "#36295c");
  R(c, 74, 112, 112, 1, "#5e4c91");
  R(c, 74, 113, 112, 1, "#463673");
  R(c, 74, 124, 112, 2, "#1f1738");
  // Chân giường
  R(c, 76, 126, 6, 6, "#1f1738");
  R(c, 76, 126, 2, 6, "#36295c");
  R(c, 178, 126, 6, 6, "#1f1738");
  R(c, 178, 126, 2, 6, "#36295c");
  // Thành cuối giường
  R(c, 176, 96, 10, 30, "#463673");
  R(c, 176, 96, 10, 2, "#6c59a3");
  R(c, 176, 96, 10, 1, "#8a78bd");
  R(c, 176, 98, 2, 28, "#5e4c91");
  R(c, 185, 98, 1, 28, "#2b204d");
  c.restore();

  // Tủ đầu giường đứng cạnh giường (sát tường phải, mặt tủ y = 124)
  c.save();
  c.translate(34, 0);
  R(c, 236, 158, 48, 4, "rgba(10,8,24,.36)");
  // Mặt tủ vát cạnh
  R(c, 238, 124, 44, 4, "#544485");
  R(c, 238, 124, 44, 1, "#7c7a9e");
  R(c, 238, 124, 1, 4, "#7c7a9e");
  R(c, 238, 127, 44, 1, "#36295c");
  // Thân tủ
  R(c, 240, 128, 40, 30, "#36295c");
  R(c, 240, 128, 40, 1, "#141224");
  R(c, 240, 129, 1, 29, "#48446b");
  R(c, 279, 129, 1, 29, "#1f1738");
  // Hộc trống trên
  R(c, 242, 130, 36, 16, "#141224");
  R(c, 242, 130, 36, 1, "#0b0818");
  R(c, 242, 130, 1, 16, "#0b0818");
  R(c, 242, 145, 36, 1, "#272442");
  // Thanh ngăn + ngăn kéo dưới với tay nắm vàng đồng
  R(c, 240, 146, 40, 2, "#48446b");
  R(c, 240, 146, 40, 1, "#5e508f");
  R(c, 244, 149, 32, 7, "#2b204d");
  R(c, 244, 149, 32, 1, "#48446b");
  R(c, 244, 155, 32, 1, "#141224");
  R(c, 258, 151, 4, 2, "#d9a452");
  R(c, 258, 151, 4, 1, "#f2d58a");
  // Chân tủ
  R(c, 242, 158, 4, 4, "#1f1738");
  R(c, 242, 158, 1, 4, "#36295c");
  R(c, 274, 158, 4, 4, "#1f1738");
  R(c, 274, 158, 1, 4, "#36295c");
  c.restore();

  // Giá treo tường 3 tầng (giữ nguyên tọa độ đặt đồ vật: y 40, 66, 92)
  const sh = (x0: number, x1: number, y: number) => {
    const w = x1 - x0;
    R(c, x0 + 1, y + 4, w, 3, "rgba(10,8,24,.30)");
    R(c, x0, y, w, 3, "#544485");
    R(c, x0, y, w, 1, "#7c7a9e");
    R(c, x0, y + 2, w, 1, "#36295c");
    R(c, x0, y + 3, w, 1, "#141224");
    R(c, x0 + 3, y + 4, 2, 5, "#2b204d");
    R(c, x0 + 3, y + 4, 1, 4, "#48446b");
    R(c, x1 - 5, y + 4, 2, 5, "#2b204d");
    R(c, x1 - 5, y + 4, 1, 4, "#48446b");
  };
  sh(14, 66, 40);
  sh(40, 100, 66);
  sh(14, 66, 92);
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
  c.fillStyle = `rgba(12,10,28,${lamp ? 0.42 : 0.80})`;
  c.fillRect(0, 0, 160, 90);

  const { gl, gr, open } = glassGap(g, e.curtAmt, BW.gx, BW.gw);
  c.globalCompositeOperation = "destination-out";
  if (lamp) {
    const gd = c.createRadialGradient(147, 52, 0, 147, 52, 38);
    gd.addColorStop(0, "rgba(0,0,0,.9)");
    gd.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gd;
    c.fillRect(0, 0, 160, 90);
  }
  if (open > 0) {
    c.fillStyle = `rgba(0,0,0,${e.weather === "stars" ? 0.78 : 0.52})`;
    c.fillRect(gl / 2, BW.gy / 2, open / 2, BW.gh / 2);
  }
  if (!lamp) {
    c.fillStyle = "rgba(0,0,0,.30)";
    c.fillRect(BART.x / 2, BART.y / 2, 18, 14);
  }
  paintSpots(c, e.spots.hole);

  c.globalCompositeOperation = "source-over";
  paintSpots(c, e.spots.glow);
  if (lamp) {
    const gw2 = c.createRadialGradient(147, 54, 0, 147, 54, 34);
    gw2.addColorStop(0, `rgba(242,213,138,${0.17 + 0.02 * ((f >> 3) % 2)})`);
    gw2.addColorStop(1, "rgba(242,213,138,0)");
    c.fillStyle = gw2;
    c.fillRect(0, 0, 160, 90);
  }

  if (open > 6) {
    const k = open / BW.gw, mw = e.weather === "stars" ? 1 : 0.5;
    const x0 = gl / 2, x1 = gr / 2, ow = x1 - x0, y0 = 38, y1 = 80, dx = 47;
    const fc = moonBeam.get(`${gl}|${gr}`, fx => {
      fx.filter = "blur(1.6px)";
      const gs = fx.createLinearGradient(x0, y0, x0 + dx, y1);
      gs.addColorStop(0, "rgba(194,198,222,.9)");
      gs.addColorStop(1, "rgba(194,198,222,.15)");
      fx.fillStyle = gs;
      fx.beginPath();
      fx.moveTo(x0, y0);
      fx.lineTo(x1, y0);
      fx.lineTo(x1 + dx, y1);
      fx.lineTo(x0 + dx, y1);
      fx.closePath();
      fx.fill();
      fx.filter = "none";
    });
    const px = x0 + 27, py = 64, sh = 0.68, fy = 0.6, ph = BW.gh / 2, mx = ow / 2, my = ph / 2;
    const pc = moonPanes.get(`${gl}|${gr}`, p2 => {
      p2.setTransform(2, 0, 0, 2, 0, 0);
      p2.filter = "blur(0.7px)";
      p2.fillStyle = "#b8c6f2";
      const pane = (u0: number, u1: number, v0: number, v1: number) => {
        p2.beginPath();
        p2.moveTo(px + u0 + sh * v0, py + fy * v0);
        p2.lineTo(px + u1 + sh * v0, py + fy * v0);
        p2.lineTo(px + u1 + sh * v1, py + fy * v1);
        p2.lineTo(px + u0 + sh * v1, py + fy * v1);
        p2.closePath();
        p2.fill();
      };
      pane(0, mx - 0.5, 0, my - 0.5);
      pane(mx + 0.5, ow, 0, my - 0.5);
      pane(0, mx - 0.5, my + 0.5, ph);
      pane(mx + 0.5, ow, my + 0.5, ph);
      p2.filter = "none";
    });
    const p2 = pc.getContext("2d")!;
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = "destination-out";
    c.globalAlpha = 0.30 * mw * k;
    c.drawImage(fc, 0, 0);
    c.globalAlpha = 0.62 * mw * k;
    c.drawImage(pc, 0, 0, 160, 90);
    c.globalAlpha = 1;

    c.globalCompositeOperation = "source-over";
    c.fillStyle = `rgba(165,180,235,${0.10 * k})`;
    c.fillRect(x0, BW.gy / 2, ow, BW.gh / 2);
    c.globalAlpha = 0.17 * mw * k;
    c.drawImage(fc, 0, 0);
    c.globalAlpha = 1;
    c.globalAlpha = 0.22 * mw * k;
    c.drawImage(pc, 0, 0, 160, 90);
    c.globalAlpha = 1;

    for (let i = 0; i < 5; i++) {
      const t = (f * 0.004 * (1 + (i % 3) * 0.4) + i * 0.17) % 1;
      const yy = y0 + (y1 - y0) * t;
      const tw = 0.5 + 0.5 * Math.sin(f * 0.15 + i * 1.7);
      const xx = x0 + ow * ((i * 0.37 + 0.12) % 1) + dx * t + Math.sin(f * 0.05 + i * 2) * 1.5;
      c.fillStyle = `rgba(255,244,214,${0.38 * tw * mw * k})`;
      c.fillRect(Math.floor(xx), Math.floor(yy), 1, 1);
    }

    e.cats.forEach(o => {
      const lit = Math.min(1, (p2.getImageData(Math.round(o.x + 12), Math.round(o.y + 9), 1, 1).data[3] / 255) * 1.6) * mw * k;
      if (lit <= 0.02) return;
      c.globalCompositeOperation = "destination-out";
      c.globalAlpha = 0.55 * lit;
      c.drawImage(o.canvas, o.x / 2, o.y / 2, 12, 6.5);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
    });
  }

  if (!lamp) {
    const pl = 0.85 + 0.15 * Math.sin(f * 0.08), px = (v: number) => Math.floor(v / 2);
    const mx = (BART.ix + BART.moon[0]) / 2, my = (BART.iy + BART.moon[1]) / 2;
    const gm = c.createRadialGradient(mx, my, 0, mx, my, 6);
    gm.addColorStop(0, `rgba(102,217,232,${0.34 * pl})`);
    gm.addColorStop(1, "rgba(102,217,232,0)");
    c.fillStyle = gm;
    c.fillRect(mx - 7, my - 7, 14, 14);
    c.fillStyle = `rgba(180,250,235,${0.5 * pl})`;
    BART.stars.forEach(([a, b]) => c.fillRect(px(BART.ix + a), px(BART.iy + b), 1, 1));
    c.fillStyle = `rgba(102,217,232,${0.22 * pl})`;
    for (let dx = 0; dx < BART.iw; dx += 2) c.fillRect(px(BART.ix + dx), px(BART.iy + 11 - bartRidge(dx)), 1, 1);
  }
}