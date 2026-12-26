/** Khối hình dùng lại ở nhiều khung cảnh Sân vườn: thông rừng, thông tuyết, dừa, mây. */
import { R, type Ctx } from "../../core/pixel";

export function forestPine(
  c: Ctx, x: number, base: number, h: number,
  col: string, shade: string, lit: string, seed: number, near: boolean
) {
  // Gốc thân loe ngắn (lớp xa hòa theo màu sương, lớp gần dùng nâu gỗ)
  const stumpH = Math.max(3, Math.round(h * 0.08));
  const trunkMid = near ? "#4e382e" : shade;
  const trunkLit = near ? "#735645" : col;
  const trunkSh = near ? "#2e201e" : shade;
  for (let dy = 0; dy < stumpH; dy++) {
    const tw = Math.max(2, Math.round(h * 0.06 + (dy / stumpH) * Math.max(2, h * 0.06)));
    const tx = Math.round(x - tw / 2);
    const yy = base - stumpH + dy;
    R(c, tx, yy, tw, 1, trunkMid);
    if (tw >= 3) R(c, tx, yy, 1, 1, trunkLit);
    if (tw >= 4) R(c, tx + tw - 1, yy, 1, 1, trunkSh);
  }

  // Tán thông rộng, nhiều tầng cành rủ có mép lá răng cưa (theo cây giữa-trái)
  const crownH = h - stumpH, topY = base - h;
  const n = Math.max(5, Math.round(crownH / 6.5)), th = crownH / n;
  R(c, x, topY - 1, 1, 2, lit);

  for (let t = 0; t < n; t++) {
    const p = (t + 1) / n;
    const ty = Math.round(topY + t * th);
    const tierH = Math.max(4, Math.ceil(th) + 2);
    const hL = ((seed * 17 + t * 31) & 7) - 3;
    const hR = ((seed * 23 + t * 19) & 7) - 3;
    const maxL = Math.max(2, Math.round(1.5 + Math.pow(p, 0.85) * h * 0.29 + hL * 0.45));
    const maxR = Math.max(2, Math.round(1.5 + Math.pow(p, 0.85) * h * 0.29 + hR * 0.45));

    for (let dy = 0; dy < tierH; dy++) {
      const u = dy / (tierH - 1);
      const spread = 0.35 + 0.65 * Math.sin(u * Math.PI * 0.72);
      const wl = Math.max(1, Math.round(maxL * spread));
      const wr = Math.max(1, Math.round(maxR * spread));
      const jagL = (seed + t * 13 + dy * 7) % 3 === 0 ? 1 : 0;
      const jagR = (seed + t * 11 + dy * 5) % 3 === 0 ? 1 : 0;
      const lx = x - wl - jagL, rx = x + wr + jagR, w = rx - lx + 1, yy = ty + dy;

      R(c, lx, yy, w, 1, col);
      if (u < 0.48) R(c, lx, yy, Math.max(1, Math.round(wl * 0.75)), 1, lit);
      if (u > 0.68) {
        R(c, lx + 1, yy, Math.max(1, w - 1), 1, shade);
      } else {
        const sx = x + Math.max(0, Math.round(wr * 0.25));
        R(c, sx, yy, Math.max(1, rx - sx + 1), 1, shade);
      }
      // Đầu cành rủ nhẹ ở hai mép tầng dưới
      if (t >= 2 && dy === tierH - 1) {
        R(c, x - maxL, yy + 1, 2, 1, shade);
        R(c, x + maxR - 1, yy + 1, 2, 1, shade);
      }
    }
    // Lộ thoáng thân tối ở khe giữa các tầng tán lớp gần
    if (near && t >= 2 && t < n - 1) {
      R(c, x - 1, ty + tierH - 2, 2, 2, trunkSh);
      R(c, x - 1, ty + tierH - 2, 1, 1, trunkMid);
    }
  }
}

export function glacierPine(
  c: Ctx, x: number, base: number, h: number,
  col: string, shade: string, lit: string, seed: number, near: boolean
) {
  // Thân gỗ nâu lộ rõ ở phần dưới (~22% chiều cao), loe nhẹ về gốc
  const trunkH = Math.max(4, Math.round(h * 0.22));
  const crownH = h - trunkH;
  const topY = base - h;
  const trMid = near ? "#4f3822" : "#56463c";
  const trLit = near ? "#6b4d30" : "#6e5c50";
  const trSh = near ? "#302013" : "#3c312b";

  for (let dy = 0; dy < trunkH; dy++) {
    const u = dy / Math.max(1, trunkH - 1);
    const tw = Math.max(2, Math.round(h * 0.08 + u * Math.max(1.5, h * 0.06)));
    const tx = Math.round(x - tw / 2);
    const yy = base - trunkH + dy;
    R(c, tx, yy, tw, 1, trMid);
    if (tw >= 2) R(c, tx, yy, 1, 1, trLit);
    if (tw >= 3) R(c, tx + tw - 1, yy, 1, 1, trSh);
  }

  // Tán thông hình chóp nhiều tầng cành xòe rộng + dải tuyết phủ lượn theo từng tầng
  const n = Math.max(4, Math.round(crownH / 4.2));
  const th = crownH / n;
  const snowTop = near ? "#ffffff" : "#eef6fc";
  const snowSh = near ? "#c8e0ea" : "#bfd4e4";

  R(c, x, topY - 1, 1, 2, lit);

  for (let t = 0; t < n; t++) {
    const p = (t + 1) / n;
    const ty = Math.round(topY + t * th);
    const tierH = Math.max(3, Math.ceil(th) + 1);
    const jitterL = ((seed * 13 + t * 17) & 3) - 1;
    const jitterR = ((seed * 19 + t * 23) & 3) - 1;
    const maxL = Math.max(2, Math.round(1 + Math.pow(p, 0.92) * h * 0.28 + jitterL * 0.35));
    const maxR = Math.max(2, Math.round(1 + Math.pow(p, 0.92) * h * 0.28 + jitterR * 0.35));

    // Vẽ tán lá xanh thông tối của tầng
    for (let dy = 0; dy < tierH; dy++) {
      const u = dy / Math.max(1, tierH - 1);
      const spread = 0.28 + 0.72 * Math.pow(u, 0.78);
      const wl = Math.max(1, Math.round(maxL * spread));
      const wr = Math.max(1, Math.round(maxR * spread));
      const jagL = (seed + t * 7 + dy * 5) % 3 === 0 ? 1 : 0;
      const jagR = (seed + t * 11 + dy * 3) % 3 === 0 ? 1 : 0;
      const lx = x - wl - jagL, rx = x + wr + jagR, w = rx - lx + 1, yy = ty + dy;

      R(c, lx, yy, w, 1, col);
      if (u < 0.45) R(c, lx, yy, Math.max(1, Math.round(wl * 0.65)), 1, lit);
      if (u > 0.72) {
        R(c, lx + 1, yy, Math.max(1, w - 1), 1, shade);
      } else {
        const sx = x + Math.max(0, Math.round(wr * 0.25));
        R(c, sx, yy, Math.max(1, rx - sx + 1), 1, shade);
      }
      // Đầu lá vểnh nhẹ ở hai mép tầng dưới
      if (t >= 2 && dy === tierH - 2) {
        R(c, lx - 1, yy, 1, 1, lit);
        R(c, rx + 1, yy, 1, 1, shade);
      }
    }

    // Khe lộ nhẹ thân nâu giữa các tầng tán (chỉ ở lớp gần)
    if (near && t >= 1 && t < n - 1 && (t + seed) % 2 === 0) {
      R(c, x - 1, ty, 2, 1, trMid);
    }

    // Dải tuyết phủ chéo/lượn theo từng cành (trắng trên, xanh băng dưới)
    const snowY = ty + Math.max(1, Math.floor(tierH * 0.4));
    const swL = Math.max(1, Math.round(maxL * 0.78));
    const swR = Math.max(1, Math.round(maxR * 0.78));
    const dir = ((seed + t) & 1) ? 1 : -1;
    const gap = t >= 2 && (t + seed) % 3 === 0;

    for (let dx = -swL; dx <= swR; dx++) {
      if (gap && Math.abs(dx) <= 1) continue;
      // Tuyết lượn nhẹ tạo cảm giác cành trĩu tuyết thay vì vạch ngang cứng
      const droop = Math.round((dx * dir) / Math.max(3, swL + 1) * 0.7);
      const sy = Math.min(ty + tierH - 2, Math.max(ty, snowY + droop));
      R(c, x + dx, sy, 1, 1, snowTop);
      if (sy + 1 <= ty + tierH - 1 && ((dx + t + seed) & 3) !== 0) {
        R(c, x + dx, sy + 1, 1, 1, snowSh);
      }
    }
  }
}

export function palm(c: Ctx, x: number, base: number, h: number, lean: number, k = 1, sh = false) {   // k > 1: cây to hơn; sh: bóng cây đổ trên cát
  const P: (X: number, Y: number, w: number, hh: number, col: string) => void = sh
    ? (X, Y, w, hh) => R(c, X, base + (base - Y) * 0.5, w, Math.max(1, Math.round(hh * 0.5)), "#b5915b")
    : (X, Y, w, hh, col) => R(c, X, Y, w, hh, col);
  const tw = k > 1.3 ? 5 : 3, hw = tw >> 1, fs = k > 1.3 ? 3 : 2;
  for (let i = 0; i <= h; i++) {
    const t = i / h, px = x + lean * 10 * k * t * t, py = base - i;
    P(px - hw, py, tw, 1, i % 4 === 0 ? "#66432b" : "#8c613e");
    P(px - hw, py, 1, 1, "#b38252");
    if (tw > 3) P(px + hw, py, 1, 1, "#4e3222");
  }
  const tx = x + lean * 10 * k, ty = base - h;
  [-170, -145, -118, -90, -62, -35, -10].forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const isTop = deg >= -145 && deg <= -35;
    for (let s = 0; s <= 15 * k; s++) {
      const fx = tx + Math.cos(a) * s * 1.1;
      const fy = ty + Math.sin(a) * s * 0.55 + (s * s * 0.045) / k;
      P(fx, fy, fs, fs, i % 2 ? "#2b6e3c" : "#3f8f48");
      if (!sh && isTop && s > 2 && s < 13 * k) P(fx, fy, Math.max(1, fs - 1), 1, "#69b559");
    }
  });
  P(tx - hw, ty, tw, 3, "#66432b");
  if (k > 1.3) {
    P(tx - 3, ty + 2, 3, 3, "#4e3222");
    P(tx - 3, ty + 2, 1, 1, "#8c613e");
    P(tx + 1, ty + 2, 3, 3, "#66432b");
    P(tx + 1, ty + 2, 1, 1, "#a47448");
  }
}

export function cloud(c: Ctx, x: number, y: number, w: number, col: string, sh: string) {
  R(c, x, y, w, 3, col);
  R(c, x + 3, y - 2, w - 7, 2, col);
  R(c, x + 6, y - 3, Math.max(3, w - 14), 1, col);
  R(c, x + 1, y + 3, w - 2, 1, sh);
}
