/**
 * Lửa lò sưởi theo mô hình vật lý (GĐ2 âm thật, PRD v6.12) — thay nền nhiễu trầm + tiếng "xẹt" nhiễu trắng phát theo vòng lặp của bản cũ.
 *
 * Đối chiếu 3 bản ghi lửa thật (Wikimedia Commons, Category:Sounds of burning — cỏ khô cháy trong lò sưởi, lửa trại, bếp nướng; chỉ đo, không chép vào repo):
 * - tiếng "tách": hơi nước, nhựa trong gỗ nén lại rồi làm nứt thớ gỗ → xung rất ngắn, năng lượng dồn ở 2–8 kHz (cao hơn nền 12–18 dB),
 *   tắt 5–7 dB trong 5 ms đầu, ~10 dB sau 10 ms; tiếng to có thêm tiếng "bốp" của thanh gỗ và vang ngắn của lòng lò, của căn phòng;
 * - tiếng tách đến ngẫu nhiên (khoảng cách kiểu Poisson, hệ số biến thiên ~1), độ to theo luật lũy thừa: to hơn 5 dB thì thưa đi 2–4 lần
 *   (3–7 tiếng/giây nổi trên nền 10 dB, 0,1–1,5 tiếng/giây nổi 20 dB);
 * - tiếng "phù phù" của ngọn lửa (cháy rối): nhiễu dải rộng, bướu 300–600 Hz, thoải dần lên cao; bập bùng vài lần mỗi giây, lên xuống chậm 0,5–2 dB;
 * - gỗ ướt thỉnh thoảng "xì" hơi nước 0,5–2 giây (2–6 kHz), đôi khi rít thành tiếng huýt nhỏ.
 *
 * Lò sưởi ở một chỗ trước mặt nên mọi tiếng tách tới hai tai gần như cùng lúc (tương quan cao); vang phòng mỗi tai một khác.
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addBurst, addMode, addNoise, filterInPlace, panGain, slowNoise, svf } from "./dsp";

export function createFire(SR: number) {
  const NS = Math.sqrt(SR / 48000);   // nhiễu trắng: cùng độ to ở mọi tần số lấy mẫu
  const logU = (r: () => number, a: number, b: number) => a * Math.pow(b / a, r());

  /**
   * Một tiếng tách cỡ `size` (0 nhỏ … 1 nổ to) ở vị trí `pan`, độ to amp, ghi vào kênh c của d từ mẫu `at`.
   * Âm sắc lấy từ hạt seed (giống nhau ở hai kênh); vang phòng lấy hạt riêng mỗi kênh.
   */
  function crackle(d: Float32Array, at: number, size: number, amp: number, pan: number, c: number, seed: number): void {
    const r = rng(seed), a = amp * panGain(pan, c);
    addBurst(d, at, r, svf("hp", logU(r, 1500, 4000), 0.7, SR), a, 0.00005, 0.0002 + r() * 0.0004, 0.004, SR);      // thớ gỗ nứt: xung rất ngắn, sáng
    addBurst(d, at, r, svf("bp", logU(r, 2500, 7000), 0.7, SR), a * 0.9, 0.0002, 0.003 + r() * 0.005, 0.05, SR);   // đuôi xé thớ gỗ 2–8 kHz, tắt ~6 dB mỗi 5 ms
    for (let m = Math.floor(r() * (1 + 3 * size)); m > 0; m--) {                                                        // vài tiếng nứt nhỏ nối theo trong 2–15 ms
      const t = at + Math.floor(logU(r, 0.002, 0.015) * SR);
      addBurst(d, t, r, svf("hp", logU(r, 2000, 5000), 0.7, SR), a * (0.15 + r() * 0.35), 0.00005, 0.0003, 0.003, SR);
    }
    if (size > 0.4) {                                                                                                   // tiếng to: thanh gỗ rung "bốp", lòng lò dội lại
      addMode(d, at, logU(r, 400, 1400), a * 0.3 * size, 0.003 + r() * 0.005, SR);
      addMode(d, at, logU(r, 110, 220), a * 0.25 * size, 0.008 + r() * 0.006, SR);
      addBurst(d, at + Math.floor(0.003 * SR), r, svf("bp", 1500, 0.6, SR), a * 0.12 * size, 0.0003, 0.004, 0.02, SR);
    }
    const rr = rng(seed * 7 + 3 + c);                                                                                   // vang phòng nhỏ (RT60 ~0,4 s), mỗi tai một khác
    addBurst(d, at + Math.floor(0.008 * SR), rr, svf("lp", 2500, 0.6, SR), amp * (0.03 + 0.05 * size), 0.004, 0.06, 0.4, SR);
  }

  interface RoarOpts { seed: number; gain: number; corr: number; flicker: number }
  /**
   * Tiếng "phù phù" của ngọn lửa (vòng lặp): nhiễu tương quan hai tai `corr`, bướu ~450 Hz + phần trầm, thoải dần lên cao;
   * bập bùng ±flicker dB (nhanh ~4 lần/giây và chậm ~1 lần/giây), cùng nhịp ở hai tai.
   */
  function roar(o: RoarOpts): Fill {
    return (d, len, c) => {
      const t = new Float32Array(len), lo = new Float32Array(len), r = rng(o.seed);
      addNoise(t, o.seed * 977 + 1, Math.sqrt(o.corr) * NS); addNoise(t, o.seed * 977 + 2 + c, Math.sqrt(1 - o.corr) * NS);
      lo.set(t);
      filterInPlace(t, "bp", 450, 0.5, SR); filterInPlace(t, "lp", 3000, 0.6, SR);
      filterInPlace(lo, "lp", 180, 0.6, SR); filterInPlace(lo, "hp", 40, 0.6, SR);
      const fast = slowNoise(r, len, SR * 0.12), slow = slowNoise(r, len, SR * 0.9);
      for (let i = 0; i < len; i++) d[i] += (t[i] + lo[i] * 0.6) * o.gain * Math.pow(10, (fast[i] * 0.4 + slow[i]) * o.flicker / 20);
    };
  }

  interface TicksOpts { seed: number; perSec: number; amp: [number, number] }
  /** Lớp tí tách nhỏ (vòng lặp): perSec tiếng tách nhỏ, độ to theo luật lũy thừa trong amp[0]…amp[1], vị trí rải trong miệng lò. */
  function ticks(o: TicksOpts): Fill {
    return (d, len, c) => {
      const r = rng(o.seed);
      for (let k = 0, N = Math.round(o.perSec * len / SR); k < N; k++) {
        const at = Math.floor(r() * len), a = powerLaw(r(), o.amp[0], o.amp[1]), pan = 0.35 + 0.3 * r();
        crackle(d, at, 0, a, pan, c, o.seed * 7919 + k);
      }
    };
  }

  /** Độ to theo luật lũy thừa (số tiếng có độ to > A tỉ lệ A^-2) giữa lo và hi, u ∈ [0, 1). */
  function powerLaw(u: number, lo: number, hi: number): number {
    const b = 2, a = Math.pow(lo, -b), z = Math.pow(hi, -b);
    return Math.pow(a - u * (a - z), -1 / b);
  }

  /**
   * Tiếng lẻ: tiếng tách thứ k trong n, cỡ size, độ to theo luật lũy thừa trong amp[0]…amp[1] (rải đều theo k).
   * Đỉnh nén mềm về dưới `limit`: xung nứt chỉ dài vài phần mười ms nên tai không nghe ra méo (bản ghi thật: đỉnh cao hơn trung bình ~37 dB,
   * vượt khoảng âm của web), phần đuôi giữ nguyên.
   */
  function crack(k: number, n: number, size: [number, number], amp: [number, number], limit: number): Fill {
    const u = (k + 0.5) / n, r = rng(9000 + k * 131 + Math.round(size[0] * 1000)), s = size[0] + (size[1] - size[0]) * r(), pan = 0.35 + 0.3 * r();
    return (d, len, c) => {
      crackle(d, 0, s, powerLaw(u, amp[0], amp[1]), pan, c, 5000 + k * 97 + Math.round(s * 1000));
      for (let i = 0; i < len; i++) if (Math.abs(d[i]) > limit * 0.5) d[i] = limit * Math.tanh(d[i] / limit);
    };
  }

  /** Tiếng lẻ: gỗ ướt "xì" hơi nước 0,6–2,2 giây (dải 2,5–6 kHz), đôi khi rít thành tiếng huýt; cùng tiếng ở hai tai. */
  function hiss(k: number): Fill {
    return (d, len, c) => {
      const r = rng(700 + k * 31), dur = 0.6 + r() * 1.6, n = Math.min(len, Math.floor(dur * SR)), f = logU(r, 2500, 6000), whistle = r() < 0.35;
      const t = new Float32Array(n); addNoise(t, 700 + k * 31, NS); filterInPlace(t, "bp", f, 1.5, SR);
      const flut = slowNoise(r, n, SR * 0.08), g = 0.5 + 0.5 * panGain(0.4 + 0.2 * r(), c) / Math.SQRT2;
      let ph = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n, e = Math.min(1, x / 0.2) * Math.min(1, (1 - x) / 0.35) * (0.75 + 0.25 * flut[i]);
        ph += 2 * Math.PI * f * (1 + 0.01 * flut[i]) / SR;
        d[i] += (t[i] + (whistle ? Math.sin(ph) * 0.06 : 0)) * e * g * 0.25;
      }
    };
  }

  return { crackle, roar, ticks, crack, hiss };
}
