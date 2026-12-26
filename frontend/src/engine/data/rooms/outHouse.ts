/** Tiền cảnh Sân vườn: nhà gỗ (cửa sổ, giàn hoa); lâu đài cát và ván lướt sóng ở bãi biển. */
import { R, disc, type Ctx } from "../../core/pixel";
import type { OutScene } from "./outBack";

export function drawSandCastle(c: Ctx, cx: number, by: number) {   // lâu đài cát: 2 tháp bên, tháp giữa cao, cờ đỏ
  const S = "#dbb978", L = "#f5e2b5", D = "#b08d56", DD = "#85663a";
  disc(c, cx + 2, by + 1, 17, 2.5, "rgba(105,74,38,.30)");
  disc(c, cx, by - 1, 15, 3, S);
  disc(c, cx - 2, by - 1.5, 11, 2, L);
  const tower = (x: number, y: number, w: number, h: number) => {
    R(c, x, y, w, h, S);
    R(c, x, y, 1, h, L);
    R(c, x + w - 1, y, 1, h, D);
    for (let i = 0; i < w; i += 2) R(c, x + i, y - 2, 1, 2, i ? S : L);
  };
  tower(cx - 12, by - 11, 6, 10);
  tower(cx + 6, by - 11, 6, 10);
  R(c, cx - 6, by - 8, 12, 7, S);
  R(c, cx - 6, by - 8, 12, 1, L);
  tower(cx - 4, by - 17, 8, 16);
  // Cổng vòm & ô cửa sâu
  R(c, cx - 1, by - 5, 2, 4, DD);
  R(c, cx - 10, by - 7, 2, 2, DD);
  R(c, cx + 8, by - 7, 2, 2, DD);
  // Cột cờ & lá cờ có sáng-tối
  R(c, cx, by - 25, 1, 6, "#6b4031");
  R(c, cx + 1, by - 25, 4, 2, "#d94e43");
  R(c, cx + 1, by - 25, 3, 1, "#f07c6a");
}

export function drawSurfboard(c: Ctx) {   // ván lướt sóng dựa vào tường trái của nhà, nghiêng 15°
  const bx = 217, by = 152, L = 60, HW = 4, s = Math.sin((15 * Math.PI) / 180), co = Math.cos((15 * Math.PI) / 180);
  disc(c, bx + 3, by, 7, 1.5, "rgba(75,50,28,.36)");
  for (let y = Math.round(by - L * co); y <= by; y++) {
    const t = (by - y) / co, u = (2 * t) / L - 1;
    const hw = Math.round(HW * Math.sqrt(Math.max(0, 1 - (u > 0 ? u * u : u * u * u * u))) + 0.3);
    const cx = Math.round(bx + t * s);
    if (hw < 1) continue;
    R(c, cx - hw, y, hw * 2, 1, "#3ba4c2");
    R(c, cx - hw, y, 1, 1, "#266882");
    R(c, cx + hw - 1, y, 1, 1, "#80d6e8");
    R(c, cx, y, 1, 1, (by - y) % 18 < 9 ? "#fff4e0" : "#d94e43");
    R(c, cx + hw, y, 1, 1, "rgba(35,18,12,.26)");
  }
}

export function drawHouseFg(c: Ctx, sc: OutScene) {
  const x0 = 232, x1 = 312, top = 80, bot = 150;
  // Bóng tiếp đất
  R(c, x0 - 3, bot, x1 - x0 + 8, 5, "rgba(20,18,36,.26)");
  // Tường ván gỗ dọc hue-shifted
  for (let x = x0; x < x1; x += 8) {
    R(c, x, top, 8, bot - top, ((x - x0) / 8) % 2 ? "#966144" : "#a36c4c");
    R(c, x, top, 1, bot - top, "#422823");
    R(c, x + 1, top, 1, bot - top, "#b87f5a");
  }
  for (let k = 0; k < 22; k++) R(c, x0 + 2 + ((k * 29) % 76), top + 4 + ((k * 17) % 56), 1, 4, "#7a4a38");
  R(c, x1 - 2, top, 2, bot - top, "#6b4031");
  // Bóng mái hắt xuống đỉnh tường gỗ
  R(c, x0, top, x1 - x0, 3, "rgba(20,18,36,.28)");

  // Móng đá ấm
  R(c, x0, 143, x1 - x0, 7, "#82776b");
  R(c, x0, 143, x1 - x0, 1, "#b8a48c");
  R(c, x0, 149, x1 - x0, 1, "#4d453e");
  for (let x = x0 + 4; x < x1; x += 10) {
    R(c, x, 144, 1, 6, "#544c44");
    R(c, x + 1, 144, 1, 5, "#9c8f80");
  }

  // Mái ngói đỏ trầm hue-shifted (sáng cạnh trái, tối cạnh phải)
  for (let k = 0; k < 32; k++) {
    const y = 46 + k, hw = 4 + Math.round(k * 1.55), xl = 272 - hw, xr = 272 + hw;
    R(c, xl, y, hw * 2 + 1, 1, k % 5 === 4 ? "#421d22" : k % 2 ? "#733034" : "#873c3f");
    if (k % 5 !== 4) for (let x = xl + (k % 2) * 2; x < xr; x += 4) R(c, x, y, 1, 1, "#572328");
    R(c, xl, y, 2, 1, "#c26d62");
    R(c, xr - 1, y, 2, 1, "#542228");
  }
  R(c, 217, 77, 110, 3, "#36181c");
  R(c, 217, 77, 110, 1, "#6e3136");

  // Cửa sổ tròn trên gác mái
  disc(c, 272, 63, 6, 6, "#36181c");
  disc(c, 272, 63, 4.5, 4.5, "#f2d58a");
  disc(c, 271, 62, 2.5, 2.5, "#fff4d6");
  R(c, 271, 58, 2, 11, "#36181c");
  R(c, 267, 62, 11, 1, "#36181c");

  // Ống khói gạch đất nung
  R(c, 293, 40, 12, 28, "#8f4a3a");
  R(c, 293, 40, 2, 28, "#b8644d");
  R(c, 303, 40, 2, 28, "#5e2f28");
  for (let y = 44; y < 68; y += 4) R(c, 293, y, 12, 1, "#542a24");
  R(c, 291, 38, 16, 3, "#422823");
  R(c, 291, 38, 16, 1, "#7a4a38");

  // Cửa chính & bậc thềm đá
  R(c, 260, 98, 22, 52, "#422823");
  R(c, 262, 100, 18, 50, "#6b4031");
  R(c, 262, 100, 1, 50, "#966144");
  for (let x = 266; x < 280; x += 5) R(c, x, 100, 1, 50, "#422823");
  R(c, 276, 126, 2, 3, "#d9a452");
  R(c, 276, 126, 1, 2, "#f2d58a");
  R(c, 262, 149, 18, 1, "#8a3e40");
  R(c, 258, 150, 26, 3, "#82776b");
  R(c, 258, 150, 26, 1, "#b8a48c");
  R(c, 254, 153, 34, 3, "#6e645a");
  R(c, 254, 153, 34, 1, "#9c8f80");

  houseWindow(c, 236, 96, "study");
  houseWindow(c, 286, 96, "bed");

  if (sc === "glacier") {   // mái nhà phủ tuyết & cột băng
    const keep = (x: number, y: number) => (x - 272) ** 2 + (y - 63) ** 2 < 49 || (x >= 293 && x < 305);
    for (let x = 240; x <= 304; x++) {
      const hwAt = (y: number) => 4 + Math.round((y - 46) * 1.55);
      const edge = 60 + Math.round(2 * Math.sin(x * 0.45) + 1.5 * Math.sin(x * 0.17 + 1));
      for (let y = 46; y <= edge; y++) {
        if (Math.abs(x - 272) <= hwAt(y) && !keep(x, y)) {
          R(c, x, y, 1, 1, y === edge ? "#b8cee6" : x < 272 ? "#ffffff" : "#e3eff9");
        }
      }
    }
    R(c, 216, 74, 112, 3, "#f6fbff");
    R(c, 216, 74, 112, 1, "#ffffff");
    R(c, 216, 77, 112, 1, "#b8cee6");
    for (let x = 220; x < 326; x += 7) R(c, x + (x % 3), 78, 1, 2 + ((x * 5) % 3), "#dcebf7");
    R(c, 290, 35, 18, 3, "#f6fbff");
    R(c, 291, 34, 16, 1, "#ffffff");
  }

  if (sc === "city") {   // buổi tối: đèn trong nhà & đèn hiên sáng rực
    const glow = (x: number, y: number, r: number, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,226,150,${a})`);
      g.addColorStop(1, "rgba(255,226,150,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    glow(246, 108, 30, 0.34);
    glow(296, 108, 30, 0.34);
    glow(271, 92, 14, 0.60);
    R(c, 236, 96, 20, 24, "rgba(255,232,165,.12)");
    R(c, 286, 96, 20, 24, "rgba(255,232,165,.12)");
    disc(c, 272, 63, 6, 6, "#36181c");
    disc(c, 272, 63, 4.5, 4.5, "#fff4c8");
    disc(c, 272, 63, 3, 3, "#ffffff");
    R(c, 271, 58, 2, 11, "#36181c");
    R(c, 267, 62, 11, 1, "#36181c");
    glow(272, 63, 30, 0.50);
    R(c, 271, 89, 1, 1, "#422823");
    R(c, 270, 90, 3, 4, "#fff2b8");
    disc(c, 246, 154, 22, 3, "rgba(255,214,130,.24)");
    disc(c, 296, 154, 22, 3, "rgba(255,214,130,.24)");
  }
}

function houseWindow(c: Ctx, x: number, y: number, kind: "study" | "bed") {   // cửa sổ nhìn vào nội thất thu nhỏ (đồng bộ study.ts & bed.ts)
  const w = 20, h = 24;
  R(c, x - 2, y - 2, w + 4, h + 4, "#422823");
  R(c, x - 2, y - 2, w + 4, 1, "#6b4031");
  if (kind === "study") {
    R(c, x, y, w, h, "#4b2e27");
    for (let px = 4; px < w; px += 5) R(c, x + px, y, 1, h, "#38211e");
    R(c, x, y + 19, w, 5, "#754736");
    R(c, x, y + 19, w, 1, "#422823");
    R(c, x + 7, y + 3, 8, 6, "#d9a452");
    R(c, x + 8, y + 4, 6, 4, "#84b8db");
    R(c, x + 8, y + 7, 6, 1, "#4e8a5c");
    R(c, x + 2, y + 9, 2, 9, "#422823");
    R(c, x + 2, y + 16, 5, 2, "#6b4031");
    R(c, x + 3, y + 18, 1, 3, "#2c1b1a");
    R(c, x + 6, y + 18, 1, 3, "#2c1b1a");
    R(c, x + 8, y + 14, 12, 2, "#966144");
    R(c, x + 8, y + 14, 12, 1, "#c4895d");
    R(c, x + 9, y + 16, 10, 5, "#6b4031");
    R(c, x + 9, y + 16, 10, 1, "#422823");
    R(c, x + 9, y + 12, 4, 2, "#fff4d6");
    R(c, x + 10, y + 12, 1, 2, "#8a3e40");
    R(c, x + 14, y + 11, 3, 3, "#fff4d6");
    R(c, x + 17, y + 12, 1, 1, "#e8d8be");
    R(c, x + 15, y + 9, 1, 2, "rgba(255,244,214,.55)");
    R(c, x, y, w, 6, "rgba(242,213,138,.14)");
  } else {
    R(c, x, y, w, h, "#1c1636");
    for (let px = 3; px < w; px += 6) R(c, x + px, y, 3, h, "#221b40");
    R(c, x, y + 19, w, 5, "#2a2247");
    R(c, x, y + 19, w, 1, "#141224");
    R(c, x + 8, y + 3, 6, 6, "#141224");
    disc(c, x + 11, y + 6, 2, 2, "#f2d58a");
    R(c, x + 1, y + 6, 8, 8, "rgba(242,213,138,.16)");
    R(c, x + 2, y + 13, 6, 9, "#544485");
    R(c, x + 2, y + 13, 6, 1, "#7c7a9e");
    R(c, x + 2, y + 17, 6, 1, "#36295c");
    R(c, x + 4, y + 19, 2, 1, "#f2d58a");
    R(c, x + 4, y + 11, 2, 2, "#966144");
    R(c, x + 3, y + 8, 4, 3, "#f2d58a");
    R(c, x + 8, y + 17, 9, 4, "#36295c");
    R(c, x + 8, y + 14, 8, 4, "#5f529c");
    R(c, x + 8, y + 14, 8, 1, "#9c8fd6");
    R(c, x + 12, y + 12, 4, 2, "#e8e2f5");
    R(c, x + 16, y + 9, 2, 12, "#463673");
  }
  // Rèm trong nhỏ & vệt bóng kính nhẹ
  R(c, x, y, 2, h, "#e8d8be");
  R(c, x + w - 2, y, 2, h, "#d4c2a4");
  R(c, x, y, w, 2, "#b8a48c");
  R(c, x + 3, y + 3, 1, 4, "rgba(255,244,214,.22)");
  // Bậu cửa sổ & bồn hoa
  R(c, x - 3, y + h, w + 6, 3, "#c4895d");
  R(c, x - 3, y + h, w + 6, 1, "#dba66e");
  R(c, x - 2, y + h + 3, w + 4, 4, "#6b4031");
  R(c, x - 2, y + h + 7, w + 4, 1, "rgba(20,18,36,.28)");
  windowGarland(c, x - 2, y + h, w + 4);
}

function windowGarland(c: Ctx, x0: number, sy: number, bw: number) {   // bồn hoa & 2 vòng dây hoa rủ
  const PET = ["#e89284", "#f2d58a", "#c78ae0", "#fff4d6"], LD = "#2f634d", LM = "#4e8a5c", LL = "#8cc26e";
  for (let i = 0; i < bw; i++) {
    const hh = 1 + ((i * 3) % 4 === 1 ? 1 : 0);
    R(c, x0 + i, sy - hh, 1, hh + 1, i % 3 ? LM : LD);
    if (i % 4 === 2) R(c, x0 + i, sy - hh - 1, 1, 1, LL);
  }
  [[2, 0], [7, 1], [12, 2], [17, 0], [21, 1]].forEach(([dx, k]) => {
    const fx = x0 + dx, fy = sy - 3, col = PET[k];
    R(c, fx, fy - 1, 1, 3, col);
    R(c, fx - 1, fy, 3, 1, col);
    R(c, fx, fy, 1, 1, k === 1 ? "#fff4d6" : "#f2d58a");
  });
  const half = (bw - 1) >> 1;
  for (let s = 0; s < 2; s++) {
    for (let t = 0; t <= half; t++) {
      const xx = x0 + s * half + t, yy = sy + 3 + Math.round(3 * Math.sin((Math.PI * t) / half));
      R(c, xx, yy, 1, 2, t % 2 ? LM : LD);
      if (t % 3 === 1) R(c, xx, yy - 1, 1, 1, LL);
      if (t === 2 || t === half - 2) R(c, xx, yy + 1, 1, 1, PET[(s + t) % 3]);
      if (t === half >> 1) {
        R(c, xx - 1, yy + 1, 3, 1, PET[s ? 2 : 0]);
        R(c, xx, yy, 1, 3, PET[s ? 2 : 0]);
        R(c, xx, yy + 1, 1, 1, "#f2d58a");
      }
    }
  }
  [0, half, half * 2].forEach(dx => {
    R(c, x0 + dx, sy + 2, 1, 2, "#e89284");
    R(c, x0 + dx, sy + 3, 1, 1, "#f2d58a");
  });
}
