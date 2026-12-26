/** Mặt đất Sân vườn và các vật đè lên mặt đất: vách núi băng, đồi cỏ, lối đi, hàng rào rừng. */
import { H, W } from "../../core/config";
import { R, disc, rng, type Ctx } from "../../core/pixel";
import { HZ, ety, hillTop, mtnAt, mtnSnow, type OutScene } from "./outBack";

const GROUND: Record<OutScene | "cliff", string[]> = {   // hai tông nền xen kẽ, điểm sáng, điểm tối
  city:    ["#295238", "#315f40", "#427852", "#1e3d2b"],   // cỏ buổi tối
  forest:  ["#459c44", "#4ea84c", "#6dc45a", "#2b7335"],   // cỏ xanh tươi
  beach:   ["#e8d199", "#dfc68a", "#f5e6ba", "#c4a870"],   // cát nắng ấm
  glacier: ["#e6f0f8", "#dbe8f2", "#ffffff", "#b8cee2"],
  hill:    ["#a4d682", "#98cc78", "#c2e89c", "#68a674"],   // cỏ đồi xanh sáng, vệt tối xanh ngọc
  cliff:   ["#eef5fb", "#e1ebf5", "#ffffff", "#bdd0e4"],   // tuyết phủ sân núi băng
};

function drawCliffGround(c: Ctx) {   // hồ núi phía sau và mặt vách núi nơi ngôi nhà đứng
  const p = GROUND.cliff, r = rng(153);
  for (let x = 0; x < W; x++) {
    const eY = Math.floor(ety(x)); if (x >= 215) continue;
    for (let y = 106; y < eY; y++) R(c, x, y, 1, 1, y < 114 ? "#26476d" : y < 126 ? "#203e66" : y < 140 ? "#1a365e" : "#152e56");
    const [h, px, sr] = mtnAt(x); if (h <= 0) continue;
    const lenR = Math.round((h + 6) * 0.6), lit = x <= px, snH = mtnSnow(x, h, sr), treeR = 7 + ((x * 5) % 3);
    for (let dy = 0; dy < lenR && 106 + dy < eY; dy++) {
      if ((dy + (x >> 2)) % 4 === 3) continue;
      const m = dy / 0.6 - 6, col = dy < treeR ? "#0f2438" : m < h - snH ? (lit ? "#4a4458" : "#2d3d5f") : (lit ? "#ccb996" : "#7e9cc8");
      R(c, x, 106 + dy, 1, 1, col);
    }
  }
  for (let k = 0; k < 24; k++) {
    const gx = (k * 37) % 120, gy = 108 + ((k * 17) % 22);
    if (gy < ety(gx) - 2) R(c, gx, gy, 3 + (k % 4), 1, k % 3 ? "#e3a454" : "#f2c878");
  }
  for (let x = 0; x < W; x++) {
    const g = x >= 215 ? HZ : Math.round(ety(x)) + 4;
    for (let y = g; y < H; y++) R(c, x, y, 1, 1, p[Math.floor((y - HZ) / 8) % 2 === 0 ? 0 : 1]);
    if (x < 215) {
      const e = Math.round(ety(x));
      R(c, x, e - 1, 1, 2, "#ffffff");
      R(c, x, e + 1, 1, 3, "#8a99ad");
      R(c, x, e + 4, 1, 1, "#556278");
      if (x % 9 === 0) R(c, x, e - 2, 1, 2, "#dfeaf6");
    }
  }
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + ((r() * 2) | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + 10 + r() * (H - HZ - 10), 1 + ((r() * 2) | 0), 1, p[3]);
  for (let k = 0; k < 40; k++) { const fx = r() * W, fy = 112 + r() * 64; R(c, fx, fy, 3 + (k % 3), 1, "#ffffff"); }
}

function drawHillGround(c: Ctx) {   // đồi cỏ cao nhìn ra biển
  const p = GROUND.hill, r = rng(163);
  for (let x = 0; x < W; x++) {
    const top = hillTop(x);
    for (let y = top; y < H; y += 1) R(c, x, y, 1, 1, p[(y >> 3) % 2]);
    R(c, x, top - 1, 1, 1, "#d6f2a8");
    if (x % 5 === 0) R(c, x, top - 3, 1, 2, "#76bd68");
    if (x % 11 === 3) R(c, x, top - 4, 1, 3, "#b4e08a");
  }
  [[262, 140, 46, 11]].forEach(([x, y, rx, ry]) => {   // vệt tối dưới xích đu đã thay bằng bóng tán cây (PRD v6.17)
    disc(c, x, y, rx, ry, "#68a674");
    disc(c, x + 2, y + 1, rx * 0.6, ry * 0.55, "#57927b");
  });
  for (let k = 0; k < 200; k++) R(c, r() * W, 130 + r() * 50, 1 + ((r() * 2) | 0), 1, p[2]);
  for (let k = 0; k < 40; k++) {
    const fx = r() * W, fy = 135 + r() * 40;
    R(c, fx, fy, 2, 2, ["#fff4e8", "#f2d58a", "#e8a4c2"][k % 3]);
  }
}

export function drawHillPath(c: Ctx) {   // lối đất hồng từ cửa nhà tới xích đu (có viền bóng nhẹ & ngọn cỏ ôm mép)
  const pts = [[272, 160, 9], [262, 165, 10], [250, 170, 10], [236, 174, 10], [220, 176, 10], [204, 176, 10], [188, 175, 10], [173, 172, 10], [160, 168, 9]];
  pts.forEach(([x, y, rx]) => {
    disc(c, x, y + 0.5, rx, 2.8, "#c29b94");
    disc(c, x, y, rx, 2.6, "#dab4ac");
    disc(c, x - 0.5, y - 0.5, rx - 1.2, 2.0, "#edd0c8");
  });
  // Vài ngọn cỏ nhỏ ôm mép đường để lối đi hòa vào nền đồi
  [[258, 167], [232, 176], [200, 178], [170, 173]].forEach(([gx, gy]) => R(c, gx, gy, 2, 1, "#76bd68"));
}

export function drawGround(c: Ctx, sc: OutScene) {
  if (sc === "hill") { drawHillGround(c); return; }
  if (sc === "glacier") { drawCliffGround(c); return; }
  const r = rng(151), p = GROUND[sc];
  for (let y = HZ, row = 0; y < H; y += 8, row++) R(c, 0, y, W, 8, p[row % 2]);
  for (let k = 0; k < 220; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + ((r() * 2) | 0), 1, p[2]);
  for (let k = 0; k < 140; k++) R(c, r() * W, HZ + r() * (H - HZ), 1 + ((r() * 2) | 0), 1, p[3]);
  R(c, 0, HZ, W, 1, p[3]);
  if (sc === "city" || sc === "forest") {
    for (let k = 0; k < 36; k++) {
      const fx = r() * W, fy = HZ + 6 + r() * (H - HZ - 8);
      R(c, fx, fy, 2, 2, ["#e89284", "#f2d58a", "#fff4d6", "#c78ae0"][k % 4]);
      R(c, fx, fy + 2, 1, 1, p[3]);
    }
  }
  if (sc === "beach") {
    R(c, 0, HZ, W, 5, "#c4a870");
    R(c, 0, HZ + 5, W, 2, "#d4ba82");
    R(c, 0, HZ + 7, W, 1, "#dfc68a");
  }
}

function drawFence(c: Ctx, base: number) {   // hàng rào gỗ đồng bộ màu cabin, có đinh ngang & bụi cỏ chân trụ
  R(c, 0, base, W, 2, "rgba(20,18,36,.22)");
  for (let x = 0; x < W; x += 6) {
    R(c, x, base - 14, 4, 14, "#b8824e");
    R(c, x, base - 14, 1, 14, "#dba66e");
    R(c, x + 3, base - 14, 1, 14, "#7a4e32");
    R(c, x + 1, base - 16, 2, 2, "#b8824e");
    R(c, x + 1, base - 16, 1, 1, "#dba66e");
  }
  R(c, 0, base - 10, W, 2, "#7a4e32");
  R(c, 0, base - 10, W, 1, "#a67044");
  R(c, 0, base - 4, W, 2, "#7a4e32");
  R(c, 0, base - 4, W, 1, "#a67044");
  for (let x = 2; x < W; x += 48) {
    R(c, x, base - 19, 5, 19, "#6b4031");
    R(c, x, base - 19, 1, 19, "#966144");
    R(c, x + 4, base - 19, 1, 19, "#422823");
    R(c, x - 1, base - 21, 7, 2, "#7a4a38");
    R(c, x - 1, base - 21, 7, 1, "#b8824e");
    // Chấm cỏ nhỏ chân trụ
    R(c, x - 1, base - 1, 2, 2, "#2b7335");
    R(c, x + 4, base - 1, 2, 2, "#459c44");
  }
}

function drawForestFront(c: Ctx) {
  drawFence(c, HZ + 9);
}

export function drawSceneFront(c: Ctx, sc: OutScene) {
  if (sc === "forest") drawForestFront(c);
}
