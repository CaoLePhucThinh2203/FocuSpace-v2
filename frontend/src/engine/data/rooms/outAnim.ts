/**
 * Lớp hoạt hoạ Sân vườn (10 FPS): mây, cảnh động của từng khung cảnh (nằm sau cây và nhà), tiền cảnh đã cache,
 * khói ống khói, người đọc sách trên xích đu / ghế bãi biển, táo, lá rơi hoặc tuyết. Chép nguyên từ engine cũ (Bước 4e).
 * Đổi hình (Bước 5): viết lại thân hàm, giữ tên và tham số (docs/ENGINE-REFACTOR.md mục 4b).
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

function gull(c: Ctx, x: number, y: number, f: number) { const up = f % 6 < 3; R(c, x, y + (up ? 0 : 1), 2, 1, "#4a5662"); R(c, x + 2, y + 1, 1, 1, "#4a5662"); R(c, x + 3, y + (up ? 0 : 1), 2, 1, "#4a5662"); }
function birdFly(c: Ctx, x: number, y: number, f: number) { const up = f % 4 < 2; R(c, x, y + (up ? 0 : 1), 1, 1, "#33302e"); R(c, x + 1, y + 1, 1, 1, "#33302e"); R(c, x + 2, y + (up ? 0 : 1), 1, 1, "#33302e"); }
function drawCityAnim(c: Ctx, f: number) {
  CITY.wins.forEach((w, i) => { if (i % 9 === 0 && ((f >> 3) + w.ph) % 7 === 0) R(c, w.x, w.y, 2, 2, w.lit ? "#232850" : "#fff0b0"); });
  CARS.forEach(k => {
    const span = W + 40, x = ((k.off + f * k.v) % span + span) % span - 20, y = k.y;
    R(c, x + 2, y, 6, 1, k.col); R(c, x, y + 1, 10, 3, k.col); R(c, x + 3, y + 1, 2, 1, "#cfe6f2"); R(c, x + 6, y + 1, 2, 1, "#cfe6f2");
    R(c, x + 1, y + 4, 2, 1, "#15151a"); R(c, x + 7, y + 4, 2, 1, "#15151a");
  });
}
function drawForestAnim(c: Ctx, f: number) {
  c.save();
  for (let i = 0; i < 4; i++) {   // chùm nắng xuyên qua tán rừng
    const x = 30 + i * 34, a = 0.05 + 0.035 * Math.sin(f * 0.06 + i * 1.7);
    c.fillStyle = `rgba(255,246,190,${a})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 12, 0); c.lineTo(x + 72, HZ); c.lineTo(x + 54, HZ); c.closePath(); c.fill();
  }
  c.restore();
  for (let i = 0; i < 12; i++) R(c, 10 + ((i * 53 + f * 0.3 * (1 + i % 3)) % 300), 40 + ((i * 37) % 60) + Math.sin(f * 0.1 + i) * 3, 1, 1, "rgba(255,250,210,.7)");   // bụi sáng lơ lửng
  [[0.9, 30, 0], [0.6, 46, 140]].forEach(([sp, y, o]) => birdFly(c, ((o + f * sp) % (W + 30)) - 15, y + Math.round(Math.sin(f * 0.12 + o) * 2), f));
}
function drawBeachAnim(c: Ctx, f: number) {
  for (let i = 0; i < 16; i++) if (((f >> 1) + i * 3) % 7 < 3) R(c, 62 + ((i * 13) % 36), 78 + ((i * 11) % 22), 2, 1, "#ffffff");   // nắng lấp lánh trên sóng
  for (let i = 0; i < 10; i++) {   // vệt nắng phản chiếu: các vạch ngang đứt đoạn, dài sáng ở gần mặt trời, ngắn và cam dần xuống dưới
    const y = 78 + i * 2, w = 26 - i * 2, sh = Math.round(Math.sin(f * 0.12 + i * 1.7) * 2), col = i < 3 ? "#ffe08a" : i < 6 ? "#ffc070" : "#f59a58";
    const gap = 2 + ((i * 7 + (f >> 2)) % 5);   // khe hở chạy qua lại tạo lấp lánh
    R(c, 98 - w / 2 + sh, y, gap + 3, 1, col); R(c, 98 - w / 2 + sh + gap + 5, y, w - gap - 5, 1, col);
    if (i % 3 === 1) R(c, 98 - w / 2 - 4 - sh, y, 2, 1, col);
  }
  const bx = ((60 + f * 0.4) % (W + 60)) - 30;   // thuyền trôi hết màn hình rồi quay lại từ mép trái
  R(c, bx, 76, 10, 2, "#3a2a2a"); R(c, bx + 1, 78, 8, 1, "rgba(255,255,255,.45)"); R(c, bx + 4, 67, 1, 9, "#e8e8e8");
  for (let i = 0; i < 8; i++) R(c, bx + 5, 68 + i, Math.round(1 + i * 0.6), 1, "#ffffff");
  [[0.8, 40, 0], [0.55, 54, 170]].forEach(([sp, y, o]) => gull(c, ((o + f * sp) % (W + 40)) - 20, y + Math.round(Math.sin(f * 0.1 + o) * 3), f));
  for (let k = 0; k < 3; k++) {   // bọt sóng
    const y = 97 + k * 2 + Math.round(Math.sin(f * 0.1 + k * 1.3) * 1.5);
    for (let x = (k * 23) % 40; x < W; x += 40) R(c, x, y, 18 + k * 4, 1, `rgba(255,255,255,${0.75 - k * 0.2})`);
  }
  const edge = HZ + Math.round(2 + Math.sin(f * 0.1) * 2);
  R(c, 0, edge, W, 1, "rgba(255,255,255,.8)"); R(c, 0, edge + 1, W, 1, "rgba(255,255,255,.35)");
}
function bigCloud(c: Ctx, x: number, y: number, s: number, base: number) {   // mây tích to đáy phẳng, có bóng dưới
  c.save(); c.beginPath(); c.rect(0, 0, W, base); c.clip();
  const B = [[0, 0, 22, 12], [18, -6, 18, 12], [-18, -3, 16, 9], [34, 0, 14, 8], [-32, 2, 12, 7], [8, -12, 14, 9]];
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s, y + dy * s + 3, rx * s, ry * s, "#cfe3e8"));
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s, y + dy * s, rx * s, ry * s, "#eef7f4"));
  B.forEach(([dx, dy, rx, ry]) => disc(c, x + dx * s - 2, y + dy * s - 3, rx * s * 0.6, ry * s * 0.5, "#ffffff"));
  c.restore();
}
function drawHillAnim(c: Ctx, f: number) {   // mây to trôi chậm + sóng biển gợn
  [[0.03, 78, 1.9, 40, 86], [0.05, 44, 1.3, 190, 90], [0.04, 20, 1.0, 100, 90], [0.06, 62, 1.1, 280, 90]].forEach(([sp, y, sc2, o, base]) => bigCloud(c, ((o + f * sp * 2.5) % (W + 150)) - 60, y, sc2, base));
  const seaX = (y: number) => { for (let x = W; x >= 0; x--) if (hillTop(x) > y) return x; return -1; };
  for (let i = 0; i < 16; i++) {   // vệt sóng trượt ngang
    const y = 88 + (i * 7) % 60, mx = seaX(y); if (mx < 6) continue;
    const w = 8 + (i % 4) * 5, x = ((f * 0.18 * (1 + i % 3) + i * 47) % (W + 40)) - 20; if (x > mx - 2) continue;
    R(c, x, y, Math.min(w, mx - x), 1, `rgba(255,255,255,${0.28 + 0.2 * Math.sin(f * 0.1 + i)})`);
  }
  for (let i = 0; i < 10; i++) if (((f >> 1) + i * 3) % 7 < 3) R(c, 34 + (i * 13) % 40, 108 + (i * 7) % 18, 2, 1, "#ffffff");   // nắng lấp lánh bên trái
}
function drawGlacierAnim(c: Ctx, f: number) {
  for (let k = 0; k < 26; k++) {   // ánh sáng lấp lánh trên hồ
    const x = 6 + (k * 41) % 205, y = 108 + (k * 23) % 46; if (y >= ety(x) - 2) continue;
    if (((f >> 1) + k * 3) % 7 < 2) R(c, x, y, 3 + (k % 3), 1, k % 3 ? "#f2c27a" : "#cfe6ff");
  }
}

/* ---------- Người ngồi xích đu / ghế bãi biển cầm sách, đeo tai nghe ---------- */
function drawBeachReader(c: Ctx, f: number, e: OutAnimEnv) {   // ghế sọc theo bản gốc (rút gọn) vẽ sau lưng, người giữ nguyên như bản FocuSpace
  const OL = "#231c17", WL = "#b17847", WM = "#8e5a32";
  const wood = (x: number, y: number, w: number, h: number) => { R(c, x, y, w, h, OL); R(c, x + 1, y + 1, w - 2, h - 2, WL); if (w > 3) R(c, x + 1, y + h - 2, w - 2, 1, WM); else R(c, x + w - 2, y + 1, 1, h - 2, WM); };
  disc(c, 160, 152, 30, 3, "rgba(110,80,40,.3)");
  R(c, 143, 89, 34, 53, OL);
  for (let x = 144; x < 176; x++) { const k = (x - 144) % 8; R(c, x, 90, 1, 51, k === 3 || k === 4 ? "#d12d2b" : k === 5 ? "#d86a68" : "#eeeded"); }
  R(c, 144, 90, 32, 1, "#a0a9a7"); R(c, 144, 108, 32, 32, "rgba(90,30,30,.25)");
  wood(140, 84, 4, 68); wood(176, 84, 4, 68); wood(140, 140, 40, 4);
  const b = (f % 30) < 15 ? 0 : 1, sw = Math.round(Math.sin(f * 0.1 - 0.9));
  R(c, 151, 142, 8, 6, "#e3b48a"); R(c, 161, 142, 8, 6, "#e3b48a"); R(c, 151, 142, 1, 6, "#cfa078"); R(c, 168, 142, 1, 6, "#cfa078");   // cẳng chân buông xuống mặt đá
  R(c, 150 + sw, 148, 10, 3, "#e3b48a"); R(c, 160 + sw, 148, 10, 3, "#e3b48a"); R(c, 150 + sw, 151, 10, 1, "#8a5a35"); R(c, 160 + sw, 151, 10, 1, "#8a5a35");   // bàn chân đung đưa
  R(c, 150, 139, 8, 4, "#f0c39b"); R(c, 162, 139, 8, 4, "#f0c39b");             // đầu gối nhô ra trước
  R(c, 147, 127, 26, 13, "#2f7ab0"); R(c, 147, 138, 26, 1, "#f6f0f2"); R(c, 159, 127, 2, 13, "#256290");   // quần đùi (đùi hướng về phía người xem)
  R(c, 149, 110 + b, 22, 19 - b, "#e8825a"); R(c, 147, 112 + b, 26, 17 - b, "#e8825a"); R(c, 147, 112 + b, 2, 17 - b, "#c96a46"); R(c, 171, 112 + b, 2, 17 - b, "#c96a46"); R(c, 156, 110 + b, 8, 2, "#f6e3c8");
  R(c, 157, 108 + b, 6, 3, "#e3b48a");
  drawHead(c, 94 + b, e.blink, f);
  R(c, 145, 114 + b, 4, 8 - b, "#d9714c"); R(c, 171, 114 + b, 4, 8 - b, "#d9714c");
  drawBookOpen(c, 148, 121, e.flipFrame);
  R(c, 146, 121, 5, 3, "#f0c39b"); R(c, 169, 121, 5, 3, "#f0c39b");
  if (e.headphoneOn) drawHeadNotes(c, f, 0, 14);
}
function drawSwing(c: Ctx, f: number, e: OutAnimEnv) {
  const dx = Math.round(Math.sin(f * 0.1) * 3), b = (f % 30) < 15 ? 0 : 1;   // dx: độ đưa của xích đu, b: nhịp thở
  [140, 179].forEach(x => {
    const ay = x < 160 ? 57 : 59;   // điểm treo nằm đúng trên cành xích đu của cây mới
    pline(c, x, ay, x + dx, 130, "#c9a96a"); pline(c, x + 1, ay, x + 1 + dx, 130, "#a8884a");
    R(c, x - 1, ay - 2, 4, 4, "#8a6a3a"); R(c, x - 1, ay - 2, 4, 1, "#a8884a");
  });
  R(c, 136 + dx, 130, 48, 4, "#8a5a35"); R(c, 136 + dx, 130, 48, 1, "#a8744a"); R(c, 136 + dx, 133, 48, 1, "#5c3a23");
  c.save(); c.translate(dx, 0);
  const kick = Math.round(Math.sin(f * 0.1 - 0.9) * 1.5);
  R(c, 149, 132, 10, 15, "#3f5a7a"); R(c, 161, 132, 10, 15, "#3f5a7a"); R(c, 149, 132, 1, 15, "#334a66"); R(c, 170, 132, 1, 15, "#334a66"); R(c, 159, 132, 2, 15, "#2f435c");
  R(c, 147 + kick, 146, 12, 6, "#3a2a22"); R(c, 161 + kick, 146, 12, 6, "#3a2a22"); R(c, 147 + kick, 146, 12, 1, "#5a463a"); R(c, 161 + kick, 146, 12, 1, "#5a463a");
  R(c, 147, 127, 26, 7, "#3f5a7a");
  R(c, 149, 110 + b, 22, 19 - b, "#4f7a74"); R(c, 147, 112 + b, 26, 17 - b, "#4f7a74"); R(c, 147, 112 + b, 2, 17 - b, "#40655f"); R(c, 171, 112 + b, 2, 17 - b, "#40655f"); R(c, 156, 110 + b, 8, 2, "#e8dcc4");
  R(c, 157, 108 + b, 6, 3, "#e3b48a");
  drawHead(c, 94 + b, e.blink, f);
  R(c, 145, 114 + b, 4, 8 - b, "#47706a"); R(c, 171, 114 + b, 4, 8 - b, "#47706a");
  drawBookOpen(c, 148, 121, e.flipFrame);
  R(c, 146, 121, 5, 3, "#f0c39b"); R(c, 169, 121, 5, 3, "#f0c39b");
  c.restore();
  if (e.headphoneOn) drawHeadNotes(c, f, dx, 14);
}

/** Toàn bộ lớp hoạt hoạ Sân vườn của một nhịp */
export function drawOutAnim(c: Ctx, f: number, e: OutAnimEnv): void {
  const sc = e.scene;
  CLOUDS[sc].forEach(([sp, y, w, o]) => cloud(c, ((o + f * sp * (sc === "beach" ? 4.5 : 2.5)) % (W + 70)) - 40, y, w, sc === "beach" ? "#ffd9c8" : sc === "city" ? "#8f7fb0" : "#ffffff", sc === "glacier" ? "#cfe0ee" : sc === "beach" ? "#e8a8a0" : sc === "city" ? "#5c5088" : "#dfeaf2"));
  if (sc === "city") drawCityAnim(c, f); else if (sc === "forest") drawForestAnim(c, f); else if (sc === "beach") drawBeachAnim(c, f); else if (sc === "hill") drawHillAnim(c, f); else drawGlacierAnim(c, f);
  c.drawImage(e.foreground, 0, 0);
  drawSmoke(c, f);
  if (sc === "beach") drawBeachReader(c, f, e); else drawSwing(c, f, e);
  if (sc === "forest") drawApples(c);
  if (sc === "glacier") stepSnow(c, e.particles, f); else if (sc !== "beach") stepLeaves(c, e.particles, f);   // núi băng: tuyết rơi
}
