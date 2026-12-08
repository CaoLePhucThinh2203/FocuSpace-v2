/**
 * Gió theo từng cơn như ngoài đời (GĐ2 âm thật, PRD v6.12) — thay nhiễu lọc thấp nhấp nhô theo hình sin chu kỳ đều của bản cũ.
 *
 * Đối chiếu bản ghi gió thật (Wikimedia Commons: "Wind in forest (Gravity Sound)", "20221229 - Abisko Turiststation at night - Wind and snow";
 * chỉ đo, không chép vào repo):
 * - gió đến từng cơn: lên 3–6 giây, giữ chốc lát, tắt 5–10 giây (bản này: lên 2,5–4,5, giữ 0,3–1,3, tắt 3,5–6,5 giây — cơn nối cơn nên nghe dài hơn); cơn sau cách cơn trước 10–20 giây, mạnh yếu khác nhau; độ to lên xuống ~10 dB;
 * - cơn mạnh thì tiếng sáng hơn (dải 1,5–5 kHz lên nhiều hơn dải trầm): gió càng nhanh tiếng càng rít cao;
 * - trong rừng: tiếng lá xào xạc 1,5–8 kHz trội (trọng tâm ~3,4 kHz), to nhỏ theo cơn gió, lấm tấm vì hàng nghìn chiếc lá va nhau;
 *   cơn gió đi qua tán cây nên tiếng lá trôi từ bên này sang bên kia;
 * - nơi trống trải (đồi, núi tuyết): chủ yếu tiếng ù 60–1500 Hz, tương quan hai tai thấp (~0,2).
 * Gồm: nền gió liên tục (vòng lặp, `air`) + từng cơn gió (`gusts`: vòng lặp dài 30–45 giây, nhiều cơn đặt ngẫu nhiên — rẻ bộ nhớ hơn
 * tiếng lẻ mà ít lặp hơn: 6 biến thể cơn gió phát lại y hệt nghe ra ngay).
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addNoise, filterInPlace, slowNoise } from "./dsp";

/** Tiếng lá (cỏ) xào xạc theo gió: độ to rustle (so với tiếng ù), dải leaf Hz. */
export interface LeafOpts { rustle: number; leaf: readonly [number, number] }
/** Nền gió: dải thông lo…hi Hz (tâm chạy theo độ mạnh), độ to lên xuống ±db/2 dB, đổi hướng mỗi ~step giây; có thể kèm tiếng lá. */
export interface AirOpts extends Partial<LeafOpts> { seed: number; gain: number; lo: number; hi: number; q: number; corr: number; step: number; db: number }
/** Một cơn gió: tiếng ù lo…hi Hz (cơn mạnh lên cao), tiếng lá (rustle 0 = nơi không cây); lp: lọc qua kính cửa sổ. */
export interface GustOpts extends LeafOpts { gain: number; lo: number; hi: number; q: number; corr: number; lp?: number }

export function createWind(SR: number) {
  const NS = Math.sqrt(SR / 48000);   // nhiễu trắng: cùng độ to ở mọi tần số lấy mẫu

  /** Nhiễu một kênh, tương quan hai tai corr (phần chung hạt seed, phần riêng hạt seed + 1 + c). */
  function noise(len: number, seed: number, c: number, corr: number): Float32Array {
    const t = new Float32Array(len);
    addNoise(t, seed, Math.sqrt(corr) * NS); addNoise(t, seed + 1 + c, Math.sqrt(1 - corr) * NS);
    return t;
  }

  /* Độ mạnh, độ to, vị trí đổi chậm (≥ 30 ms) nên tính ở nhịp điều khiển: mỗi K mẫu một giá trị (mảng dài ctl(len)), giữ nguyên trong K mẫu đó —
     nhanh gấp nhiều lần tính từng mẫu, tai không nghe ra (0,7 ms ở 48 kHz). */
  const K = 32, ctl = (len: number) => Math.ceil(len / K) + 1, CR = SR / K;

  /**
   * Lọc dải thông tại chỗ (2 tầng nối nhau: sườn dốc 12 dB/octave như gió thật — tắt nhanh trên 2 kHz), tâm lo·(hi/lo)^g chạy theo g (0…1, nhịp điều khiển).
   * Độ lợi đỉnh 1 nên tâm lên cao thì tiếng to hơn (dải rộng hơn) như gió thật.
   */
  function sweepBp(x: Float32Array, g: ArrayLike<number>, lo: number, hi: number, q: number): void {
    const k = 1 / q; let s1 = 0, s2 = 0, u1 = 0, u2 = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < x.length; i++) {
      if (i % K === 0) { const t = Math.tan(Math.PI * Math.min(lo * Math.pow(hi / lo, g[i / K]), SR * 0.45) / SR); a1 = 1 / (1 + t * (t + k)); a2 = t * a1; a3 = t * a2; }
      let v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      const y = k * v1;
      v3 = y - u2; v1 = a1 * u1 + a2 * v3; v2 = u2 + a2 * u1 + a3 * v3;
      u1 = 2 * v1 - u1; u2 = 2 * v2 - u2; x[i] = k * v1;
    }
  }

  /**
   * Cộng tiếng lá vào x (kênh ch): nhiễu dải leaf, to theo e^1,5 (gió mạnh lá mới va nhau nhiều), vị trí pan (0 trái, 1 phải) — e, pan ở nhịp điều khiển;
   * flutter 0…1: độ lấm tấm (độ to đổi mỗi ~30 ms — nhẹ: tán lá ở xa nghe thành tiếng xào xạc liền, không lộp độp).
   */
  function addLeaves(x: Float32Array, e: ArrayLike<number>, o: LeafOpts, seed: number, ch: number, pan: ArrayLike<number>, flutter: number): void {
    const len = x.length, nc = ctl(len), leaf = noise(len, seed, ch, 0.2), flut = slowNoise(rng(seed), nc, 0.03 * CR), G = new Float32Array(nc);
    filterInPlace(leaf, "hp", o.leaf[0], 0.6, SR); filterInPlace(leaf, "lp", Math.min(o.leaf[1], SR * 0.45), 0.6, SR);
    for (let j = 0; j < nc; j++) {
      const f = flut[j], p = ch ? pan[j] : 1 - pan[j];
      G[j] = o.rustle * e[j] * Math.sqrt(e[j]) * (1 - flutter * (0.4 - 0.8 * f * f)) * Math.sin(p * Math.PI / 2) * Math.SQRT2;
    }
    for (let i = 0; i < len; i++) x[i] += leaf[i] * G[(i / K) | 0];
  }

  /** Nền gió liên tục (vòng lặp): độ mạnh trôi chậm, hai tai cùng độ mạnh nhưng nhiễu khác nhau. */
  function air(o: AirOpts): Fill {
    return (d, len, c) => {
      const nc = ctl(len), m = slowNoise(rng(o.seed), nc, o.step * CR), g = new Float32Array(nc), amp = new Float32Array(nc);
      for (let j = 0; j < nc; j++) { g[j] = 0.5 + 0.5 * m[j]; amp[j] = Math.pow(10, o.db * (g[j] - 0.5) / 20); }
      const x = noise(len, 8000 + o.seed * 13, c, o.corr);
      sweepBp(x, g, o.lo, o.hi, o.q);
      for (let i = 0; i < len; i++) x[i] *= amp[(i / K) | 0];
      if (o.rustle && o.leaf) addLeaves(x, g.map(v => 0.75 + 0.25 * v), { rustle: o.rustle, leaf: o.leaf }, 8100 + o.seed * 13, c, new Float32Array(nc).fill(0.5), 0);   // nền: lá lúc nào cũng xào xạc đều, chỉ to nhỏ vừa phải
      for (let i = 0; i < len; i++) d[i] += x[i] * o.gain;
    };
  }

  /**
   * Từng cơn gió (vòng lặp dài, độ dài lệch với nền): trung bình perMin cơn mỗi phút đặt ngẫu nhiên theo hạt seed, mỗi cơn lên 2,5–4,5 giây,
   * giữ 0,3–1,3, tắt 3,5–6,5 giây, mạnh 55–100%, bên trong còn từng đợt nhỏ ±4 dB; cơn chồng nhau thì cộng dồn (tối đa mạnh 100%).
   * Tiếng lá trôi chậm giữa hai tai (cơn gió đi qua tán cây). Cơn sát cuối vòng tràn sang đầu vòng nên chỗ nối vẫn liền.
   */
  function gusts(o: GustOpts & { seed: number; perMin: number }): Fill {
    return (d, len, c) => {
      const nc = ctl(len), r = rng(o.seed), n = Math.max(1, Math.round(len / SR / 60 * o.perMin)), e = new Float32Array(nc);
      for (let j = 0; j < n; j++) {   // rải đều có xê dịch: không hai cơn dính nhau, không khoảng lặng quá dài
        const s0 = Math.floor((j + 0.8 * r()) * nc / n), att = 2.5 + 2 * r(), hold = 0.3 + r(), rel = 3.5 + 3 * r(), power = 0.55 + 0.45 * r();
        const D = Math.floor((att + hold + rel) * CR);
        for (let i = 0; i < D; i++) {
          const t = i / CR, u = t < att ? Math.pow(Math.sin(Math.PI / 2 * t / att), 2) : t < att + hold ? 1 : Math.pow(Math.cos(Math.PI / 2 * (t - att - hold) / rel), 2);
          e[(s0 + i) % nc] += u * power;
        }
      }
      const puff = slowNoise(rng(o.seed + 1), nc, 0.6 * CR), pm = slowNoise(rng(o.seed + 2), nc, 4 * CR), pan = new Float32Array(nc);
      for (let j = 0; j < nc; j++) { e[j] = Math.min(1, e[j] * Math.pow(10, 4 * puff[j] / 20)); pan[j] = 0.5 + 0.35 * pm[j]; }
      const x = noise(len, 9000 + o.seed * 101, c, o.corr);
      sweepBp(x, e, o.lo, o.hi, o.q);
      for (let i = 0; i < len; i++) x[i] *= e[(i / K) | 0];
      if (o.rustle > 0) addLeaves(x, e, o, 9010 + o.seed * 101, c, pan, 1);
      if (o.lp) filterInPlace(x, "lp", o.lp, 0.6, SR);
      for (let i = 0; i < len; i++) d[i] += x[i] * o.gain;
    };
  }

  return { air, gusts };
}
