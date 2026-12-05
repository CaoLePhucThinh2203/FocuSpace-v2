/**
 * Lớp hoạt hoạ Sân vườn (10 FPS — Bước 5.8): mây, cảnh động của từng khung cảnh,
 * tiền cảnh đã cache, khói ống khói, người đọc sách trên xích đu / ghế bãi biển, táo, lá rơi hoặc tuyết.
 * Đồng bộ bảng màu hue-shifted và hướng sáng trên-trái với out.ts & character.ts; giữ nguyên mọi tọa độ hợp đồng.
 */
import { R, disc, pline, type Ctx } from "../../core/pixel";
import { W } from "../../core/config";
import { drawSmoke, stepLeaves, stepSnow, type Particles } from "../../systems/particles";
import { drawBookOpen, drawHead, drawHeadNotes } from "./character";
import { CARS, CITY, CLOUDS, HZ, cloud, drawApples, ety, hillTop, type OutScene } from "./out";

export interface OutAnimEnv {
  scene: OutScene;
  headphoneOn: boolean;   // nốt nhạc bay quanh tai nghe
  flipFrame: number;      // trang sách đang lật (-1 = không lật)
  blink: boolean;
  foreground: CanvasImageSource;   // nhà + cây đã vẽ sẵn (drawOutForeground)
  particles: Particles;
}

function gull(c: Ctx, x: number, y: number, f: number) {
  const up = f % 6 < 3;
  R(c, x, y + (up ? 0 : 1), 2, 1, "#3f4668");
  R(c, x + 2, y + 1, 1, 1, "#272442");
  R(c, x + 3, y + (up ? 0 : 1), 2, 1, "#3f4668");
}

function birdFly(c: Ctx, x: number, y: number, f: number) {
  const up = f % 4 < 2;
  R(c, x, y + (up ? 0 : 1), 1, 1, "#272442");
  R(c, x + 1, y + 1, 1, 1, "#272442");
  R(c, x + 2, y + (up ? 0 : 1), 1, 1, "#272442");
}

function drawCityAnim(c: Ctx, f: number) {
  // Cửa sổ nhà bật/tắt xen kẽ đồng bộ với out.ts
  CITY.wins.forEach((w, i) => {
    if (i % 9 === 0 && ((f >> 3) + w.ph) % 7 === 0) {
      if (w.lit) {
        R(c, w.x, w.y, 2, 2, "#1f244a");
      } else {
        R(c, w.x, w.y, 2, 2, "#f2d58a");
        R(c, w.x, w.y, 1, 1, "#fff4d6");
      }
    }
  });
  // Xe chạy 2 làn kèm đèn pha & đèn hậu theo chiều di chuyển
  CARS.forEach(k => {
    const span = W + 40;
    const x = (((k.off + f * k.v) % span) + span) % span - 20;
    const y = k.y;
    const right = k.v > 0;
    // Chùm đèn pha hắt nhẹ lên mặt đường
    R(c, right ? x + 10 : x - 5, y + 2, 5, 2, "rgba(255,244,190,.28)");
    R(c, right ? x + 10 : x - 2, y + 2, 2, 1, "rgba(255,250,220,.45)");
    // Thân xe, kính & bóng gầm
    R(c, x + 2, y, 6, 1, k.col);
    R(c, x, y + 1, 10, 3, k.col);
    R(c, x + 3, y + 1, 2, 1, "#cde4f2");
    R(c, x + 6, y + 1, 2, 1, "#cde4f2");
    // Đèn pha vàng sáng & đèn hậu đỏ
    R(c, right ? x + 9 : x, y + 2, 1, 1, "#fff4c8");
    R(c, right ? x : x + 9, y + 2, 1, 1, "#ff5c5c");
    // Bánh xe
    R(c, x + 1, y + 4, 2, 1, "#141224");
    R(c, x + 7, y + 4, 2, 1, "#141224");
  });
}

function drawForestAnim(c: Ctx, f: number) {
  c.save();
  for (let i = 0; i < 4; i++) {   // chùm nắng ấm xuyên qua tán rừng
    const x = 30 + i * 34;
    const a = 0.05 + 0.035 * Math.sin(f * 0.06 + i * 1.7);
    c.fillStyle = `rgba(255,244,200,${a})`;
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + 12, 0);
    c.lineTo(x + 72, HZ);
    c.lineTo(x + 54, HZ);
    c.closePath();
    c.fill();
  }
  c.restore();
  for (let i = 0; i < 12; i++) {   // bụi sáng lơ lửng nhấp nháy dịu
    const tw = 0.45 + 0.35 * Math.sin(f * 0.14 + i * 1.9);
    R(c, 10 + ((i * 53 + f * 0.3 * (1 + (i % 3))) % 300), 40 + ((i * 37) % 60) + Math.sin(f * 0.1 + i) * 3, 1, 1, `rgba(255,244,214,${tw})`);
  }
  [[0.9, 30, 0], [0.6, 46, 140]].forEach(([sp, y, o]) =>
    birdFly(c, ((o + f * sp) % (W + 30)) - 15, y + Math.round(Math.sin(f * 0.12 + o) * 2), f)
  );
}

function drawBeachAnim(c: Ctx, f: number) {
  // Nắng lấp lánh trên sóng
  for (let i = 0; i < 16; i++) {
    if (((f >> 1) + i * 3) % 7 < 3) R(c, 62 + ((i * 13) % 36), 78 + ((i * 11) % 22), 2, 1, "#fff8e0");
  }
  // Vệt nắng bình minh phản chiếu trên biển
  for (let i = 0; i < 10; i++) {
    const y = 78 + i * 2;
    const w = 26 - i * 2;
    const sh = Math.round(Math.sin(f * 0.12 + i * 1.7) * 2);
    const col = i < 3 ? "#fff0b0" : i < 6 ? "#f5c270" : "#e88f54";
    const gap = 2 + ((i * 7 + (f >> 2)) % 5);
    R(c, 98 - w / 2 + sh, y, gap + 3, 1, col);
    R(c, 98 - w / 2 + sh + gap + 5, y, w - gap - 5, 1, col);
    if (i % 3 === 1) R(c, 98 - w / 2 - 4 - sh, y, 2, 1, col);
  }
  // Thuyền buồm trôi ngang chân trời
  const bx = ((60 + f * 0.4) % (W + 60)) - 30;
  R(c, bx, 76, 10, 2, "#422823");
  R(c, bx + 1, 76, 8, 1, "#6b4031");
  R(c, bx + 1, 78, 8, 1, "rgba(255,244,214,.42)");
  R(c, bx + 4, 67, 1, 9, "#d8cbb8");
  for (let i = 0; i < 8; i++) {
    const sw = Math.round(1 + i * 0.6);
    R(c, bx + 5, 68 + i, sw, 1, "#fff4d6");
    if (sw > 2) R(c, bx + 4 + sw, 68 + i, 1, 1, "#e8d8be");
  }
  // Mòng biển
  [[0.8, 40, 0], [0.55, 54, 170]].forEach(([sp, y, o]) =>
    gull(c, ((o + f * sp) % (W + 40)) - 20, y + Math.round(Math.sin(f * 0.1 + o) * 3), f)
  );
  // Bọt sóng & mép nước dâng hạ
  for (let k = 0; k < 3; k++) {
    const y = 97 + k * 2 + Math.round(Math.sin(f * 0.1 + k * 1.3) * 1.5);
    for (let x = (k * 23) % 40; x < W; x += 40) {
      R(c, x, y, 18 + k * 4, 1, `rgba(255,248,232,${0.72 - k * 0.2})`);
    }
  }
  const edge = HZ + Math.round(2 + Math.sin(f * 0.1) * 2);
  R(c, 0, edge, W, 1, "rgba(255,248,232,.80)");
  R(c, 0, edge + 1, W, 1, "rgba(255,244,214,.32)");
}

function bigCloud(c: Ctx, x: number, y: number, s: number, base: number) {   // mây tích to đáy phẳng, chuyển sắc xanh-kem dịu
  c.save();
  c.beginPath();
  c.rect(0, 0, W, base);
  c.clip();
  const B = [[0, 0, 22, 12], [18, -6, 18, 12], [-18, -3, 16, 9], [34, 0, 14, 8], [-32, 2, 12, 7], [8, -12, 14, 9]];
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s, y + dy * s + 3, rx * s, ry * s, "#c2d8e6"));
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s, y + dy * s, rx * s, ry * s, "#eef5f2"));
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s - 2, y + dy * s - 3, rx * s * 0.6, ry * s * 0.5, "#ffffff"));
  c.restore();
}

function drawHillAnim(c: Ctx, f: number) {   // mây to trôi chậm + sóng biển gợn
  [[0.03, 78, 1.9, 40, 86], [0.05, 44, 1.3, 190, 90], [0.04, 20, 1.0, 100, 90], [0.06, 62, 1.1, 280, 90]].forEach(
    ([sp, y, sc2, o, base]) => bigCloud(c, ((o + f * sp * 2.5) % (W + 150)) - 60, y, sc2, base)
  );
  const seaX = (y: number) => {
    for (let x = W; x >= 0; x--) if (hillTop(x) > y) return x;
    return -1;
  };
  for (let i = 0; i < 16; i++) {
    const y = 88 + ((i * 7) % 60), mx = seaX(y);
    if (mx < 6) continue;
    const w = 8 + (i % 4) * 5;
    const x = ((f * 0.18 * (1 + (i % 3)) + i * 47) % (W + 40)) - 20;
    if (x > mx - 2) continue;
    R(c, x, y, Math.min(w, mx - x), 1, `rgba(255,252,240,${0.28 + 0.2 * Math.sin(f * 0.1 + i)})`);
  }
  for (let i = 0; i < 10; i++) {
    if (((f >> 1) + i * 3) % 7 < 3) R(c, 34 + ((i * 13) % 40), 108 + ((i * 7) % 18), 2, 1, "#fffaf0");
  }
}

function drawGlacierAnim(c: Ctx, f: number) {
  for (let k = 0; k < 26; k++) {   // ánh sáng lấp lánh trên mặt hồ núi băng
    const x = 6 + ((k * 41) % 205), y = 108 + ((k * 23) % 46);
    if (y >= ety(x) - 2) continue;
    if (((f >> 1) + k * 3) % 7 < 2) R(c, x, y, 3 + (k % 3), 1, k % 3 ? "#f2d58a" : "#d4e6fa");
  }
}

/* ---------- Người ngồi xích đu / ghế bãi biển cầm sách, đeo tai nghe ---------- */
function drawBeachReader(c: Ctx, f: number, e: OutAnimEnv) {
  const OL = "#231718", WL = "#c4895d", WM = "#966144", WD = "#6b4031";
  const wood = (x: number, y: number, w: number, h: number) => {
    R(c, x, y, w, h, OL);
    R(c, x + 1, y + 1, w - 2, h - 2, WM);
    if (w > 3) {
      R(c, x + 1, y + 1, w - 2, 1, WL);
      R(c, x + 1, y + h - 2, w - 2, 1, WD);
    } else {
      R(c, x + 1, y + 1, 1, h - 2, WL);
      R(c, x + w - 2, y + 1, 1, h - 2, WD);
    }
  };
  // Bóng ghế trên cát
  disc(c, 160, 152, 30, 3, "rgba(105,74,38,.32)");
  // Tấm vải ghế sọc đỏ-kem
  R(c, 143, 89, 34, 53, OL);
  for (let x = 144; x < 176; x++) {
    const k = (x - 144) % 8;
    R(c, x, 90, 1, 51, k === 3 || k === 4 ? "#cc3b3b" : k === 5 ? "#e06d64" : "#f5eedc");
  }
  R(c, 144, 90, 32, 1, "#b8a48c");
  R(c, 144, 108, 32, 32, "rgba(66,28,32,.24)");
  wood(140, 84, 4, 68);
  wood(176, 84, 4, 68);
  wood(140, 140, 40, 4);

  const b = (f % 30) < 15 ? 0 : 1;
  const sw = Math.round(Math.sin(f * 0.1 - 0.9));
  // Cẳng chân & bàn chân đung đưa (đồng bộ dải Da character.ts)
  R(c, 151, 142, 8, 6, "#e8b892");
  R(c, 161, 142, 8, 6, "#e8b892");
  R(c, 151, 142, 1, 6, "#f7d6b5");
  R(c, 158, 142, 1, 6, "#c48864");
  R(c, 161, 142, 1, 6, "#f7d6b5");
  R(c, 168, 142, 1, 6, "#c48864");
  R(c, 150 + sw, 148, 10, 3, "#e8b892");
  R(c, 150 + sw, 148, 8, 1, "#f7d6b5");
  R(c, 160 + sw, 148, 10, 3, "#e8b892");
  R(c, 160 + sw, 148, 8, 1, "#f7d6b5");
  R(c, 150 + sw, 151, 10, 1, "#6b4031");
  R(c, 160 + sw, 151, 10, 1, "#6b4031");
  // Đầu gối
  R(c, 150, 139, 8, 4, "#f7d6b5");
  R(c, 150, 142, 8, 1, "#e8b892");
  R(c, 162, 139, 8, 4, "#f7d6b5");
  R(c, 162, 142, 8, 1, "#e8b892");
  // Quần đùi xanh biển
  R(c, 147, 127, 26, 13, "#3678a8");
  R(c, 147, 127, 2, 12, "#549bc4");
  R(c, 171, 127, 2, 12, "#24527a");
  R(c, 147, 138, 26, 1, "#fff4d6");
  R(c, 159, 127, 2, 13, "#24527a");
  // Áo thun cam san hô
  R(c, 149, 110 + b, 22, 19 - b, "#e87d52");
  R(c, 147, 112 + b, 26, 17 - b, "#e87d52");
  R(c, 149, 110 + b, 10, 2, "#f59d70");
  R(c, 147, 112 + b, 2, 17 - b, "#f59d70");
  R(c, 171, 112 + b, 2, 17 - b, "#b8563a");
  R(c, 156, 110 + b, 8, 2, "#e8d8be");
  R(c, 156, 110 + b, 8, 1, "#fff4d6");
  // Cổ & đầu
  R(c, 157, 108 + b, 6, 3, "#e8b892");
  R(c, 157, 108 + b, 6, 1, "#c48864");
  drawHead(c, 94 + b, e.blink, f);
  // Tay áo, sách & bàn tay
  R(c, 145, 114 + b, 4, 8 - b, "#e87d52");
  R(c, 145, 114 + b, 1, 8 - b, "#f59d70");
  R(c, 171, 114 + b, 4, 8 - b, "#cc6642");
  R(c, 174, 114 + b, 1, 8 - b, "#b8563a");
  drawBookOpen(c, 148, 121, e.flipFrame);
  R(c, 146, 121, 5, 3, "#e8b892");
  R(c, 146, 121, 4, 1, "#f7d6b5");
  R(c, 146, 123, 5, 1, "#c48864");
  R(c, 169, 121, 5, 3, "#e8b892");
  R(c, 169, 121, 4, 1, "#f7d6b5");
  R(c, 169, 123, 5, 1, "#c48864");
  if (e.headphoneOn) drawHeadNotes(c, f, 0, 14);
}

function drawSwing(c: Ctx, f: number, e: OutAnimEnv) {
  const dx = Math.round(Math.sin(f * 0.1) * 3);
  const b = (f % 30) < 15 ? 0 : 1;
  // Bóng xích đu đung đưa nhẹ trên mặt đất
  disc(c, 160 + dx, 162, 20, 3, "rgba(18,22,30,.18)");
  // Dây thừng treo vào đúng 2 điểm neo trên cành cây (x = 140, 179)
  [140, 179].forEach(x => {
    const ay = x < 160 ? 57 : 59;
    pline(c, x, ay, x + dx, 130, "#d9b878");
    pline(c, x + 1, ay, x + 1 + dx, 130, "#967242");
    R(c, x - 1, ay - 2, 4, 4, "#6b4031");
    R(c, x - 1, ay - 2, 4, 1, "#966144");
  });
  // Ghế gỗ xích đu
  R(c, 136 + dx, 130, 48, 4, "#966144");
  R(c, 136 + dx, 130, 48, 1, "#c4895d");
  R(c, 136 + dx, 133, 48, 1, "#422823");

  c.save();
  c.translate(dx, 0);
  const kick = Math.round(Math.sin(f * 0.1 - 0.9) * 1.5);
  // Quần jean & giày (bắt sáng trái, bóng phải)
  R(c, 149, 132, 10, 15, "#395273");
  R(c, 161, 132, 10, 15, "#395273");
  R(c, 149, 132, 2, 15, "#4e6d94");
  R(c, 161, 132, 1, 15, "#4e6d94");
  R(c, 170, 132, 1, 15, "#253752");
  R(c, 159, 132, 2, 15, "#253752");
  R(c, 147 + kick, 146, 12, 6, "#36241f");
  R(c, 161 + kick, 146, 12, 6, "#36241f");
  R(c, 147 + kick, 146, 10, 1, "#6b4031");
  R(c, 161 + kick, 146, 10, 1, "#6b4031");
  R(c, 147 + kick, 151, 12, 1, "#1a1314");
  R(c, 161 + kick, 151, 12, 1, "#1a1314");
  R(c, 147, 127, 26, 7, "#395273");
  R(c, 147, 127, 2, 7, "#4e6d94");
  R(c, 171, 127, 2, 7, "#253752");

  // Áo len xanh cổ vịt đồng bộ 100% với character.ts
  R(c, 149, 110 + b, 22, 19 - b, "#356b60");
  R(c, 147, 112 + b, 26, 17 - b, "#356b60");
  R(c, 149, 110 + b, 10, 2, "#4c8a7a");
  R(c, 147, 112 + b, 2, 17 - b, "#4c8a7a");
  R(c, 171, 112 + b, 2, 17 - b, "#1e3b38");
  R(c, 156, 110 + b, 8, 2, "#e8d8be");
  R(c, 156, 110 + b, 8, 1, "#fff4d6");
  // Cổ & đầu
  R(c, 157, 108 + b, 6, 3, "#e8b892");
  R(c, 157, 108 + b, 6, 1, "#c48864");
  drawHead(c, 94 + b, e.blink, f);
  // Tay áo, sách & bàn tay
  R(c, 145, 114 + b, 4, 8 - b, "#356b60");
  R(c, 145, 114 + b, 1, 8 - b, "#4c8a7a");
  R(c, 171, 114 + b, 4, 8 - b, "#2a564d");
  R(c, 174, 114 + b, 1, 8 - b, "#1e3b38");
  drawBookOpen(c, 148, 121, e.flipFrame);
  R(c, 146, 121, 5, 3, "#e8b892");
  R(c, 146, 121, 4, 1, "#f7d6b5");
  R(c, 146, 123, 5, 1, "#c48864");
  R(c, 169, 121, 5, 3, "#e8b892");
  R(c, 169, 121, 4, 1, "#f7d6b5");
  R(c, 169, 123, 5, 1, "#c48864");
  c.restore();

  if (e.headphoneOn) drawHeadNotes(c, f, dx, 14);
}

/** Toàn bộ lớp hoạt hoạ Sân vườn của một nhịp */
export function drawOutAnim(c: Ctx, f: number, e: OutAnimEnv): void {
  const sc = e.scene;
  const cloudCol = sc === "beach" ? "#ffe0cc" : sc === "city" ? "#8b7ab0" : "#f8faf8";
  const cloudSh = sc === "glacier" ? "#c6dceb" : sc === "beach" ? "#e3a49c" : sc === "city" ? "#574a82" : "#d4e4ec";
  CLOUDS[sc].forEach(([sp, y, w, o]) =>
    cloud(c, ((o + f * sp * (sc === "beach" ? 4.5 : 2.5)) % (W + 70)) - 40, y, w, cloudCol, cloudSh)
  );
  if (sc === "city") drawCityAnim(c, f);
  else if (sc === "forest") drawForestAnim(c, f);
  else if (sc === "beach") drawBeachAnim(c, f);
  else if (sc === "hill") drawHillAnim(c, f);
  else drawGlacierAnim(c, f);

  c.drawImage(e.foreground, 0, 0);
  drawSmoke(c, f);
  if (sc === "beach") drawBeachReader(c, f, e);
  else drawSwing(c, f, e);
  if (sc === "forest") drawApples(c);
  if (sc === "glacier") stepSnow(c, e.particles, f);
  else if (sc !== "beach") stepLeaves(c, e.particles, f);
}