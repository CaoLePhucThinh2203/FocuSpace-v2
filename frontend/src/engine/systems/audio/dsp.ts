/**
 * Khối dựng âm thủ tục (hàm thuần, không đụng Web Audio): bộ lọc, nhiễu biến đổi chậm, vị trí trái–phải, các tiếng va chạm/bọt nước
 * theo mô hình vật lý (GĐ2 âm thật, PRD v6.12). synth.ts ghép các khối này thành từng âm.
 *
 * Nguồn mô hình:
 * - Liu, Cheng, Tong — "Physically Based Statistical Simulation of Rain Sound", SIGGRAPH 2019: mỗi giọt chạm bề mặt cứng là một
 *   xung rất ngắn (sóng sin tắt sau ~2 chu kỳ, tần số 1–16 kHz); độ to tỉ lệ vận tốc rơi; chỉ giọt rơi xuống nước mới có bọt.
 * - van den Doel — "Physically-Based Models for Liquid Sounds", ACM TAP 2005: bọt khí kêu ở tần số Minnaert, tắt dần
 *   d = 0,13 f + 0,0072 f^1,5 (1/s), cao độ trượt lên f(t) = f0 (1 + σ t), σ = ξ d khi bọt nổi gần mặt nước.
 */

export type FilterType = "lp" | "bp" | "hp";

/**
 * Bộ lọc trạng thái hai cực (SVF kiểu Simper/Cytomic): ổn định khi đổi tần số, cho cả thông thấp / thông dải / thông cao.
 * q = 0,707: phẳng; q cao: cộng hưởng nhọn quanh f (thông dải: độ lợi 1 ở tâm). Trả về hàm xử lý từng mẫu (giữ trạng thái bên trong).
 */
export function svf(type: FilterType, f: number, q: number, SR: number): (x: number) => number {
  const g = Math.tan(Math.PI * Math.min(f, SR * 0.49) / SR), k = 1 / q;
  const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
  let s1 = 0, s2 = 0;
  return (x) => {
    const v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
    return type === "lp" ? v2 : type === "bp" ? k * v1 : x - k * v1 - v2;
  };
}

/**
 * Lọc cả mảng tại chỗ bằng SVF (cùng công thức với `svf`, viết thẳng trong vòng lặp: nhanh gấp ~3 lần gọi hàm từng mẫu).
 * Dùng cho lớp âm dài (nền mưa, gió…).
 */
export function filterInPlace(d: Float32Array, type: FilterType, f: number, q: number, SR: number): void {
  const g = Math.tan(Math.PI * Math.min(f, SR * 0.49) / SR), k = 1 / q;
  const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, kb = type === "bp" ? k : 0, kh = type === "hp" ? 1 : 0, kl = type === "lp" ? 1 : 0;
  let s1 = 0, s2 = 0;
  for (let i = 0; i < d.length; i++) {
    const x = d[i], v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
    d[i] = kl * v2 + kb * v1 + kh * (x - k * v1 - v2);
  }
}

/** Cộng nhiễu trắng đều trong [−amp, amp) vào d (xorshift32 viết thẳng: nhanh, cùng hạt cho cùng kết quả). */
export function addNoise(d: Float32Array, seed: number, amp: number): void {
  let x = (seed | 0) || 1;
  const s = 2 * amp / 4294967296;
  for (let i = 0; i < d.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] += (x >>> 0) * s - amp; }
}

/**
 * Nhiễu biến đổi chậm, tuần hoàn đúng `n` mẫu (nối vòng lặp không gãy): các điểm ngẫu nhiên trong [−1, 1] cách nhau ~`step` mẫu,
 * nội suy mềm (smoothstep). Dùng cho cơn mưa dày/thưa, gió giật.
 */
export function slowNoise(r: () => number, n: number, step: number): Float32Array {
  const P = Math.max(2, Math.round(n / step)), pts = Array.from({ length: P }, () => r() * 2 - 1), out = new Float32Array(n), h = n / P;
  for (let i = 0; i < n; i++) {
    const x = i / h, k = Math.floor(x) % P, t = x - Math.floor(x), w = t * t * (3 - 2 * t);   // smoothstep ≈ nội suy cosin, rẻ hơn
    out[i] = pts[k] * (1 - w) + pts[(k + 1) % P] * w;
  }
  return out;
}

/** Độ lợi kênh c (0 trái, 1 phải) cho vị trí pan ∈ [0, 1] (0 trái, 1 phải), tổng công suất không đổi. */
export const panGain = (pan: number, c: number): number => Math.sin((c ? pan : 1 - pan) * Math.PI / 2) * Math.SQRT2;

/**
 * Khoảng cách tới một nguồn rải đều trên mặt đất trong vành rMin…rMax (u ∈ [0, 1)): số nguồn ở khoảng cách r tỉ lệ r,
 * nên tiếng gần (to) ít, tiếng xa (nhỏ) nhiều — đúng phân bố độ to của mưa thật.
 */
export const diskRadius = (u: number, rMin: number, rMax: number): number => Math.sqrt(rMin * rMin + u * (rMax * rMax - rMin * rMin));

/** Cộng vào d một xung va chạm (Liu 2019): sóng sin tần số f tắt còn e^-2 sau 2 chu kỳ. Ghi tràn quá cuối thì bỏ. */
export function addImpact(d: Float32Array, at: number, f: number, amp: number, SR: number): void {
  f = Math.min(f, SR * 0.45);
  ringAdd(d, at, f, amp, f / SR, Math.ceil(4 / f * SR), 0, SR);
}

/**
 * Cộng sóng sin tần số f, biên độ amp, tắt theo e^(−k·i) (k mỗi mẫu), n mẫu, lên tuyến tính trong `att` mẫu.
 * Dao động đệ quy (quay một số phức mỗi mẫu) thay cho sin/exp từng mẫu — nhanh hơn nhiều, cùng kết quả.
 */
function ringAdd(d: Float32Array, at: number, f: number, amp: number, k: number, n: number, att: number, SR: number): void {
  const w = 2 * Math.PI * f / SR, g = Math.exp(-k), cr = g * Math.cos(w), ci = g * Math.sin(w), end = Math.min(n, d.length - at);
  let re = amp, im = 0;
  for (let i = 0; i < end; i++) {
    d[at + i] += att > 0 && i < att ? im * i / att : im;
    const t = re * cr - im * ci; im = re * ci + im * cr; re = t;
  }
}

/** Bọt khí bán kính a (mét): tần số Minnaert f ≈ 3/a (Hz) và tốc độ tắt d = 0,13/a + 0,0072 a^-1,5 (1/s) (van den Doel 2005). */
export const bubbleFreq = (a: number): number => 3 / a;
export const bubbleDamping = (a: number): number => 0.13 / a + 0.0072 * Math.pow(a, -1.5);

/**
 * Cộng vào d tiếng một bọt khí bán kính a mét (van den Doel 2005): bọt 1 mm kêu ~3 kHz, tắt trong vài ms; cao độ trượt lên theo ξ
 * (0 = không trượt; ~0,1 = bọt ngay dưới mặt nước, nghe "plíp").
 */
export function addBubble(d: Float32Array, at: number, a: number, amp: number, SR: number, xi = 0.1): void {
  const f0 = bubbleFreq(a), dmp = bubbleDamping(a), sig = xi * dmp, n = Math.ceil(6 / dmp * SR);   // e^-6: dưới −52 dB
  const g = Math.exp(-dmp / SR), end = Math.min(n, d.length - at);
  let ph = 0, e = amp;
  for (let i = 0; i < end; i++) {
    const f = f0 * (1 + sig * i / SR);
    if (f > SR * 0.45) break;
    ph += 2 * Math.PI * f / SR;
    d[at + i] += Math.sin(ph) * e * (i < 4 ? i / 4 : 1); e *= g;   // 4 mẫu vào để không có cú gãy
  }
}

/** Cộng vào d một dao động riêng (mode) của vật rắn bị gõ — kính, kim loại: sóng sin tần số f, lên trong 0,3 ms, tắt theo hằng số tau giây. */
export function addMode(d: Float32Array, at: number, f: number, amp: number, tau: number, SR: number): void {
  if (f > SR * 0.45) return;
  ringAdd(d, at, f, amp, 1 / (tau * SR), Math.ceil(6 * tau * SR), Math.max(1, 0.0003 * SR), SR);
}

/**
 * Cộng vào d một đợt nhiễu ngắn (tiếng bắn tóe, tiếng "bộp" trên lá…): nhiễu trắng qua bộ lọc `filt`, lên trong `att` giây,
 * tắt theo hằng số `tau` giây, kéo dài tối đa `dur` giây.
 */
export function addBurst(d: Float32Array, at: number, r: () => number, filt: (x: number) => number, amp: number, att: number, tau: number, dur: number, SR: number): void {
  const n = Math.min(Math.floor(dur * SR), Math.ceil(7 * tau * SR), d.length - at), A = Math.max(1, att * SR), g = Math.exp(-1 / (tau * SR));   // sau 7τ đã dưới −60 dB
  let e = amp;
  for (let i = 0; i < n; i++) { d[at + i] += filt(r() * 2 - 1) * e * (i < A ? i / A : 1); e *= g; }
}
