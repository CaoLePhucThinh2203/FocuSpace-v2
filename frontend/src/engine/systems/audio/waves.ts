/**
 * Sóng biển theo diễn biến một con sóng thật (GĐ2 âm thật, PRD v6.12) — thay nhiễu trầm nhấp nhô theo hình sin chu kỳ đều của bản cũ.
 *
 * Đối chiếu 2 bản ghi sóng thật (Wikimedia Commons: "Sea waves", "Manhã fria no mar"; chỉ đo, không chép vào repo):
 * - độ to lên xuống 7–14 dB theo từng con sóng, đều đặn nhưng không tuần hoàn: 5,7–11 giây một con, con to con nhỏ;
 * - phổ hai bướu: tiếng ầm trầm 63–250 Hz (sóng đổ, nước dồn) và tiếng "xèo" 4–16 kHz (bọt vỡ khi nước tràn, rút qua cát);
 *   trọng tâm phổ 850–1400 Hz; tương quan hai tai 0,1–0,6 (sóng đổ dọc bờ, tiếng tới từ nhiều chỗ).
 * Một con sóng: dâng lên ì ầm (~1 giây) → đổ "ào" (tiếng ầm trầm + tiếng vỡ dải rộng, lên trong 0,2–0,4 giây, tắt ~1 giây)
 * → bọt tràn lên bờ "xèo" (lên chậm, tắt 1,5–2,5 giây, lấm tấm tiếng bọt vỡ) → nước rút qua cát "rì rào" nhỏ dần.
 * Ở xa (biển nhìn từ đồi): nhỏ hơn, đục hơn, gần như chỉ còn tiếng ầm.
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addNoise, filterInPlace, slowNoise } from "./dsp";

export interface WaveOpts { gain: number; dist: number; sand: number; corr: number; low?: number }
/** Đỉnh một con sóng nén mềm về dưới mức này để âm đủ to mà không vượt ngưỡng. */
const LIMIT = 0.55;
/** Nhịp điều khiển: đường bao tính mỗi K mẫu một lần. */
const K = 32;

export function createWaves(SR: number) {
  const NS = Math.sqrt(SR / 48000);   // nhiễu trắng: cùng độ to ở mọi tần số lấy mẫu

  /** Nhiễu một kênh lọc hp…lp, tương quan hai tai corr (phần chung lấy hạt seed, phần riêng hạt seed + 1 + c). */
  function band(len: number, seed: number, c: number, corr: number, hp: number, lp: number): Float32Array {
    const t = new Float32Array(len);
    addNoise(t, seed, Math.sqrt(corr) * NS); addNoise(t, seed + 1 + c, Math.sqrt(1 - corr) * NS);
    if (hp > 0) filterInPlace(t, "hp", hp, 0.6, SR);
    if (lp > 0) filterInPlace(t, "lp", Math.min(lp, SR * 0.45), 0.6, SR);
    return t;
  }

  /** Đường bao lên trong `att` giây từ lúc t0, rồi tắt theo hằng số `tau` giây. */
  const env = (t: number, t0: number, att: number, tau: number) => t < t0 ? 0 : t < t0 + att ? Math.sin(Math.PI / 2 * (t - t0) / att) : Math.exp(-(t - t0 - att) / tau);

  /**
   * Tiếng lẻ: con sóng thứ k (to nhỏ, dài ngắn ngẫu nhiên theo k) ở khoảng cách o.dist mét; o.sand: độ lớn tiếng nước rút qua cát.
   * Hai tai dựng một lần, dùng chung cho cả hai lần gọi kênh.
   */
  function wave(k: number, o: WaveOpts): Fill {
    const r = rng(2101 + k * 59), size = 0.55 + 0.45 * r(), T0 = 0.8 + 0.6 * r(), crashTau = 0.7 + 0.6 * r(), washTau = 1.5 + 1 * r(), pan = 0.3 + 0.4 * r();
    const near = Math.min(1, 20 / o.dist), lpD = 12000 * Math.pow(near, 0.8);
    let out: Float32Array[] | null = null;
    return (d, len, c) => {
      if (!out || out[0].length !== len) {
        // đường bao (đổi chậm ≥ 25 ms) tính ở nhịp điều khiển: mỗi K mẫu một giá trị — nhanh hơn nhiều, tai không nghe ra
        const nc = Math.ceil(len / K) + 1, CR = SR / K, fizz = slowNoise(rng(2201 + k), nc, 0.025 * CR);    // lấm tấm bọt vỡ: độ to xèo xèo đổi mỗi ~25 ms
        const eLow = new Float32Array(nc), eCrash = new Float32Array(nc), eWash = new Float32Array(nc);
        for (let j = 0; j < nc; j++) {
          const t = j / CR, rise = t < T0 ? Math.pow(t / T0, 2) * 0.35 : 0;
          eLow[j] = 8 * (o.low ?? 1) * (rise + size * env(t, T0, 0.25, crashTau * 1.4)); eCrash[j] = 1.5 * size * env(t, T0, 0.2 + 0.2 * size, crashTau);
          eWash[j] = 0.45 * near * (size * env(t, T0 + 0.3, 0.6, washTau) * (0.7 + 0.3 * fizz[j]) + o.sand * size * 0.35 * env(t, T0 + 2.8, 1, 1.2) * (0.6 + 0.4 * fizz[nc - 1 - j]));
        }
        out = [0, 1].map(ch => {
          const seed = 5000 + k * 101, x = new Float32Array(len);
          const low = band(len, seed, ch, o.corr, 30, 180), crash = band(len, seed + 10, ch, o.corr, 200, Math.min(lpD, 2500)), wash = band(len, seed + 20, ch, o.corr, 1500, lpD);
          const g = (ch ? pan : 1 - pan) * 2 * o.gain * near;
          for (let i = 0; i < len; i++) {
            const j = (i / K) | 0;
            x[i] = (low[i] * eLow[j] + crash[i] * eCrash[j] + wash[i] * eWash[j]) * g;
          }
          for (let i = 0; i < len; i++) if (Math.abs(x[i]) > LIMIT * 0.5) x[i] = LIMIT * Math.tanh(x[i] / LIMIT);   // nén mềm đỉnh nhiễu hiếm (tai không nghe ra trong tiếng ào)
          const fade = Math.floor(0.3 * SR);                         // tắt hẳn ở cuối bộ đệm
          for (let i = 0; i < fade; i++) x[len - 1 - i] *= i / fade;
          return x;
        });
      }
      const x = out[c];
      for (let i = 0; i < len; i++) d[i] += x[i];
    };
  }

  /** Nền (vòng lặp): biển ì ầm ở xa, nhiễu trầm lp…, lên xuống chậm ±3 dB, tương quan hai tai corr. */
  function roar(o: { seed: number; gain: number; lp: number; corr: number }): Fill {
    return (d, len, c) => {
      const t = band(len, 7000 + o.seed * 13, c, o.corr, 30, o.lp), m = slowNoise(rng(o.seed), len, 2.5 * SR);
      for (let i = 0; i < len; i++) d[i] += t[i] * o.gain * Math.pow(10, 3 * m[i] / 20);
    };
  }

  return { wave, roar };
}
