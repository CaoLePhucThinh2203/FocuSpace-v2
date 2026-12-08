/**
 * Mưa theo mô hình vật lý (GĐ2 âm thật, PRD v6.12) — thay tiếng "bíp" sin của bản cũ.
 *
 * Đối chiếu 11 bản ghi mưa thật (Wikimedia Commons, giấy phép CC; chỉ đo, không chép vào repo) và Liu et al. SIGGRAPH 2019:
 * - mỗi giọt chạm bề mặt cứng là một xung rất ngắn + chút nước bắn; trên lá thêm tiếng "bộp" trầm của lá; xuống vũng nước có thể thêm
 *   bọt khí kêu "plíp" (cao độ trượt lên); trên kính thêm tiếng "tách" sáng, ngân rất ngắn;
 * - giọt rải đều trên mặt đất quanh người nghe nên giọt gần (to) ít, giọt xa (nhỏ) nhiều; giọt xa nghe đục hơn (lớp xa lọc bớt tiếng cao);
 * - phổ mưa thật có bướu 1–2 kHz, tiếng cao trên 8 kHz nhỏ hẳn, tiếng trầm dưới 250 Hz nhỏ; độ to lên xuống chậm 0,5–2 dB theo cơn, nhưng tiếng mưa dài không lặp lại;
 *   tương quan hai tai 0,1–0,97 (mỗi giọt một vị trí, tới hai tai lệch nhau một chút).
 *
 * Ba lớp: xa (vòng lặp, nhiễu + rất nhiều giọt nhỏ, lọc đục), vừa (vòng lặp, giọt 2,5–10 m), gần (tiếng lẻ phát ngẫu nhiên lúc chạy).
 * Mọi giọt lấy vị trí, âm sắc từ hạt ngẫu nhiên chung cho hai kênh; mỗi kênh chỉ khác độ lợi và độ trễ tới tai.
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addBubble, addBurst, addImpact, addMode, addNoise, diskRadius, filterInPlace, panGain, svf } from "./dsp";

export type Surface = "ground" | "leaf" | "water" | "glass" | "tile";
/** Tỉ lệ bề mặt giọt rơi xuống (cộng lại 1). */
export type SurfaceMix = Partial<Record<Surface, number>>;

/** Độ trễ lớn nhất giữa hai tai (giây) cho nguồn ở hẳn một bên. */
const ITD = 0.0006;

export function createRain(SR: number) {
  const logU = (r: () => number, a: number, b: number) => a * Math.pow(b / a, r());
  const pick = (u: number, mix: SurfaceMix): Surface => {
    let acc = 0;
    for (const [s, w] of Object.entries(mix) as [Surface, number][]) { acc += w; if (u < acc) return s; }
    return (Object.keys(mix)[0] as Surface) ?? "ground";
  };
  /** Vị trí ghi của kênh c cho nguồn ở pan: tai xa nguồn nghe muộn hơn tới ITD. */
  /** Nhiễu trắng giữ cùng mật độ phổ ở mọi tần số lấy mẫu (chuẩn 48 kHz): lọc cùng dải thì độ to như nhau. */
  const NS = Math.sqrt(SR / 48000);
  const delayed = (at: number, pan: number, c: number) => at + Math.round(Math.max(0, c ? 0.5 - pan : pan - 0.5) * 2 * ITD * SR);

  /** Một giọt chạm bề mặt s, độ to amp, ghi vào d. Âm sắc lấy từ hạt seed (giống nhau ở hai kênh). */
  function hit(d: Float32Array, at: number, s: Surface, amp: number, seed: number): void {
    const r = rng(seed);
    if (s === "ground") {        // đất, sân ướt: "tách" ngắn + nước bắn tóe
      addImpact(d, at, logU(r, 1500, 6000), amp, SR);
      addBurst(d, at, r, svf("bp", logU(r, 2500, 6000), 0.9, SR), amp * 0.5, 0.0002, 0.0015 + r() * 0.0025, 0.015, SR);
      if (r() < 0.3) addBurst(d, at, r, svf("bp", 250 + r() * 250, 1.2, SR), amp * 0.25, 0.0005, 0.003, 0.015, SR);   // giọt to: "bịch" nhẹ
    } else if (s === "leaf") {   // lá: va nhẹ + lá rung "bộp" trầm, hơi có cao độ
      addImpact(d, at, logU(r, 900, 3000), amp * 0.5, SR);
      addBurst(d, at, r, svf("bp", logU(r, 350, 1100), 3, SR), amp * 1.1, 0.0004, 0.004 + r() * 0.006, 0.04, SR);
    } else if (s === "water") {  // vũng nước: va + (60%) bọt khí "plíp" cao độ trượt lên
      addImpact(d, at, logU(r, 1000, 4000), amp * 0.35, SR);
      addBurst(d, at, r, svf("hp", 3000, 0.7, SR), amp * 0.25, 0.0002, 0.002, 0.01, SR);
      if (r() < 0.6) addBubble(d, at + Math.floor(r() * 0.002 * SR), logU(r, 0.0007, 0.0025), amp * 0.8, SR, 0.15);
    } else if (s === "tile") {   // mái ngói nghe từ trong phòng (bản ghi mưa trên mái ngói thu từ gác: tiếng "lộp" dồn ở ~1 kHz, tắt 4 dB trong 5 ms đầu):
      const f1 = logU(r, 700, 2000), tau = 0.002 + r() * 0.002;   // viên ngói rung vài mode (tắt nhanh: ngói ướt, gác lên mè), mái chặn bớt tiếng cao
      addMode(d, at, f1, amp * 0.4, tau, SR); addMode(d, at, f1 * (1.8 + r() * 0.4), amp * 0.2, tau * 0.7, SR);
      addMode(d, at, 150 + r() * 150, amp * 0.12, 0.006, SR);                                      // rui mè, trần gỗ rung "bộp" trầm
      addBurst(d, at, r, svf("bp", logU(r, 1500, 5000), 0.7, SR), amp * 0.8, 0.0002, 0.0012, 0.008, SR);   // tiếng "tách" ngắn lọt qua mái
    } else {                     // kính cửa sổ (nghe từ trong phòng): "tách" sáng + ngân rất ngắn của tấm kính + rung trầm của cả tấm
      addImpact(d, at, logU(r, 2500, 9000), amp * 0.8, SR);
      const f1 = logU(r, 1800, 2600), tau = 0.004 + r() * 0.004;
      addMode(d, at, f1, amp * 0.35, tau, SR); addMode(d, at, f1 * 1.62, amp * 0.2, tau * 0.8, SR); addMode(d, at, f1 * 2.71, amp * 0.12, tau * 0.6, SR);
      addMode(d, at, 150 + r() * 110, amp * 0.25, 0.01, SR);
    }
  }

  interface FarOpts { seed: number; perSec: number; noise: number; drops: number; low: number; corr: number; hp: number; lp: number; gain: number; warm?: number; limit?: number }
  /**
   * Lớp xa (vòng lặp): nhiễu (tiếng mưa xa hòa thành "xào") tương quan hai tai `corr` + perSec giọt nhỏ ở 8–30 m (hạt "lấm tấm"),
   * lọc hp…lp, cộng tiếng ù trầm `low` (dưới ~200 Hz: mưa trên mái, sân rộng quanh nhà); `warm` nâng dải dưới 500 Hz (mái, trần nhà rung theo);
   * `limit`: nén mềm các đỉnh hiếm của nhiễu (tai không nghe ra trong tiếng rào rào) để âm to vẫn còn chỗ cho giọt gần. Độ to đều: cơn to/nhỏ do BedSpec.swell lo lúc chạy (không lặp theo vòng).
   */
  function far(o: FarOpts): Fill {
    return (d, len, c) => {
      const t = new Float32Array(len), rd = rng(o.seed + 3);
      addNoise(t, o.seed * 977 + 1, Math.sqrt(o.corr) * o.noise * NS);                 // phần chung hai tai
      addNoise(t, o.seed * 977 + 2 + c, Math.sqrt(1 - o.corr) * o.noise * NS);         // phần riêng mỗi tai
      for (let k = 0, N = Math.round(o.perSec * len / SR); k < N; k++) {
        const at = Math.floor(rd() * len), pan = rd(), dist = diskRadius(rd(), 8, 30), f = logU(rd, 1000, 5000);
        addImpact(t, delayed(at, pan, c), f, o.drops * 8 / dist * panGain(pan, c), SR);
      }
      if (o.hp > 0) filterInPlace(t, "hp", o.hp, 0.6, SR);
      if (o.lp > 0) filterInPlace(t, "lp", o.lp, 0.6, SR);
      if (o.warm) { const w = Float32Array.from(t); filterInPlace(w, "lp", 500, 0.6, SR); for (let i = 0; i < len; i++) t[i] += w[i] * o.warm; }
      if (o.low) {                                                                // hai tai cùng tiếng ù
        const l = new Float32Array(len); addNoise(l, o.seed * 977 + 5, o.low * NS);
        filterInPlace(l, "lp", 200, 0.6, SR); filterInPlace(l, "hp", 40, 0.6, SR);
        for (let i = 0; i < len; i++) t[i] += l[i];
      }
      const L = o.limit ?? Infinity;
      for (let i = 0; i < len; i++) { const v = t[i] * o.gain; d[i] += Math.abs(v) < L * 0.5 ? v : L * Math.tanh(v / L); }
    };
  }

  /** Ngân hàng n giọt (mono, dài 60 ms) rơi lên các bề mặt theo mix, độ to 1: lớp giọt dày chép từ đây thay vì dựng từng giọt. */
  function grains(mix: SurfaceMix, n: number, seed: number): Float32Array[] {
    return Array.from({ length: n }, (_, k) => {
      const g = new Float32Array(Math.floor(0.06 * SR)); hit(g, 0, pick((k + 0.5) / n, mix), 1, seed + k * 131);
      let e = g.length; while (e > 1 && Math.abs(g[e - 1]) < 1e-5) e--;   // bỏ đuôi im lặng: chép nhanh hơn
      return g.subarray(0, e);
    });
  }

  interface MidOpts { seed: number; perSec: number; mix: SurfaceMix; rMin: number; rMax: number; lp: number; gain: number; limit?: number }
  /** Lớp vừa (vòng lặp): perSec giọt rơi lên các bề mặt ở rMin…rMax mét, độ to 1/khoảng cách; `limit` nén mềm đỉnh hiếm khi hai giọt gần trùng nhau (như `far`). */
  function mid(o: MidOpts): Fill {
    let bank: Float32Array[] | null = null;
    return (d, len, c) => {
      bank ??= grains(o.mix, 64, o.seed * 7919);
      const t = new Float32Array(len), rd = rng(o.seed);
      for (let k = 0, N = Math.round(o.perSec * len / SR); k < N; k++) {
        const at = Math.floor(rd() * len), pan = rd(), dist = diskRadius(rd(), o.rMin, o.rMax), g = bank[Math.floor(rd() * bank.length)], a = (0.8 + 0.4 * rd()) * panGain(pan, c) / dist;
        const s0 = delayed(at, pan, c), end = Math.min(g.length, len - s0);
        for (let i = 0; i < end; i++) t[s0 + i] += g[i] * a;
      }
      if (o.lp > 0) filterInPlace(t, "lp", o.lp, 0.6, SR);
      const L = o.limit ?? Infinity;
      for (let i = 0; i < len; i++) { const v = t[i] * o.gain; d[i] += Math.abs(v) < L * 0.5 ? v : L * Math.tanh(v / L); }
    };
  }

  /**
   * Tiếng lẻ: một giọt gần (biến thể k trong n), rơi lên bề mặt theo mix ở rMin…rMax mét, vị trí trái–phải rải đều theo k.
   * Đỉnh nén mềm về dưới `limit`: xung va chạm chỉ dài ~0,2 ms nên tai không nghe ra méo, mà giọt gần đủ to để nổi rõ như mưa thật
   * trong khi âm nền vẫn giữ độ to cũ, không vượt ngưỡng.
   */
  function near(k: number, n: number, mix: SurfaceMix, rMin: number, rMax: number, gain: number, panRange: [number, number] = [0, 1], limit = 0.6): Fill {
    const q = ((k * 7) % n + 0.5) / n, pan = panRange[0] + (panRange[1] - panRange[0]) * ((k * 11) % n + 0.5) / n;
    const s = pick(((k * 5) % n + 0.5) / n, mix), dist = diskRadius(q, rMin, rMax);
    return (d, len, c) => {
      const t = new Float32Array(len); hit(t, delayed(0, pan, c), s, gain * panGain(pan, c) / dist, 7001 + k * 31);
      for (let i = 0; i < len; i++) d[i] += limit * Math.tanh(t[i] / limit);
    };
  }

  /** Lọc "qua kính cửa sổ đóng": tiếng cao bị chặn nhiều (kính cách âm theo khối lượng: tần số càng cao càng bị chặn), còn tiếng "xào" trầm. */
  function throughGlass(f: Fill, lp: number, gain: number): Fill {
    return (d, len, c) => {
      const t = new Float32Array(len); f(t, len, c);
      filterInPlace(t, "lp", lp, 0.6, SR); filterInPlace(t, "lp", lp * 2.5, 0.6, SR);
      for (let i = 0; i < len; i++) d[i] += t[i] * gain;
    };
  }

  /**
   * Tiếng lẻ: một giọt nước to nhỏ từ mái hiên xuống vũng (biến thể k) ở vị trí pan, cách dist mét — luôn có bọt "plíp".
   * Phát đều đặn (PoolSpec.regular) như nước nhỏ giọt thật, mỗi giọt cao độ hơi khác.
   */
  function drip(k: number, pan: number, dist: number, gain: number): Fill {
    return (d, _len, c) => {
      const rr = rng(9001 + k * 37), at = delayed(0, pan, c), amp = gain * panGain(pan, c) / dist;
      addImpact(d, at, logU(rr, 1200, 3500), amp * 0.4, SR);
      addBubble(d, at + Math.floor(rr() * 0.0015 * SR), logU(rr, 0.0012, 0.003), amp, SR, 0.12 + rr() * 0.1);
    };
  }

  return { hit, far, mid, near, throughGlass, drip };
}
