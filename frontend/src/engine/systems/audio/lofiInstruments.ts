/**
 * Mẫu âm nhạc cụ cho nhạc Lo-fi (GĐ4, PRD v6.14) — hàm thuần, trả về Float32Array mono; lofi.ts phát chúng trong OfflineAudioContext.
 * Mỗi mẫu là một nốt/một tiếng gõ để ngân tự nhiên; độ dài nốt (nhả phím, chặn dây) do lofi.ts cắt bằng đường bao.
 *
 * Số đo bản ghi thật (Wikimedia Commons, CC): 8 bài lo-fi của Purrple Cat, Rhodes Mark I thu qua ampli đèn.
 * - Kick lo-fi: lúc đánh 60–130 Hz, sau 80 ms còn 35–80 Hz; nhỏ đi 20 dB sau 0,1–0,3 giây.
 * - Snare tối: phần lớn năng lượng 125 Hz–2 kHz, dải 4–8 kHz kém 17–30 dB.
 * - Rhodes: họa âm 2, 3 mạnh (pickup từ tính không đối xứng), tiếng "ting" kim loại lúc búa gõ rồi tắt nhanh.
 */
import { addBurst, addMode, filterInPlace, svf } from "./dsp";
import { rng } from "../../core/pixel";

export const mtof = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

/** Đường bao lên trong `att` giây (tránh tiếng tách ở đầu mẫu). */
function fadeIn(d: Float32Array, att: number, SR: number): void {
  const n = Math.min(d.length, Math.max(1, Math.round(att * SR)));
  for (let i = 0; i < n; i++) d[i] *= i / n;
}
/** Tắt dần cos² trong `sec` giây cuối mẫu: mẫu luôn kết thúc ở 0. */
function fadeOut(d: Float32Array, sec: number, SR: number): void {
  const n = Math.min(d.length, Math.round(sec * SR));
  for (let i = 0; i < n; i++) d[d.length - 1 - i] *= Math.sin(Math.PI / 2 * i / n) ** 2;
}

/**
 * Phím điện kiểu Rhodes: âm thoa (tine) gõ bằng búa nỉ, pickup từ tính sinh họa âm chẵn mạnh; đánh mạnh thì họa âm 2, 3 và tiếng "ting"
 * (mode thứ hai của thanh dầm công-xôn, ~6,27 lần) to hơn — tiếng "gằn" đặc trưng. Nốt trầm ngân lâu hơn nốt cao.
 * vel 0–1.
 */
export function rhodes(midi: number, vel: number, SR: number, sec = 4): Float32Array {
  const d = new Float32Array(Math.round(sec * SR)), f = mtof(midi), r = rng(midi * 31 + Math.round(vel * 10));
  const t60 = Math.min(10, Math.max(1.5, 7 * Math.pow(262 / f, 0.6))), tau = t60 / 6.91;
  addMode(d, 0, f, 1, tau, SR);
  addMode(d, 0, 2 * f, 0.2 + 0.3 * vel, tau * 0.45, SR);    // họa âm 2: −14 dB (nhẹ) … −6 dB (mạnh)
  addMode(d, 0, 3 * f, 0.05 + 0.15 * vel, tau * 0.3, SR);   // họa âm 3: −26 … −12 dB
  addMode(d, 0, 4 * f, 0.03 * vel, tau * 0.2, SR);
  addMode(d, 0, 6.27 * f, 0.1 * (0.4 + vel), 0.025, SR);   // tiếng "ting" của âm thoa lúc búa gõ
  addBurst(d, 0, r, svf("lp", 1200, 0.7, SR), 0.05 * vel, 0.0005, 0.004, 0.03, SR);   // tiếng búa nỉ
  fadeIn(d, 0.002, SR); fadeOut(d, 0.05, SR);
  return d;
}

/** Bass điện gảy ngón: nốt gốc trội, họa âm cao tắt nhanh hơn; tiếng ngón gảy trầm, ngắn. */
export function bass(midi: number, SR: number, sec = 3): Float32Array {
  const d = new Float32Array(Math.round(sec * SR)), f = mtof(midi), r = rng(midi * 17 + 5);
  addMode(d, 0, f, 1, 0.45, SR);
  addMode(d, 0, 2 * f, 0.35, 0.25, SR);
  addMode(d, 0, 3 * f, 0.12, 0.15, SR);
  addMode(d, 0, 4 * f, 0.05, 0.08, SR);
  addBurst(d, 0, r, svf("lp", 700, 0.7, SR), 0.08, 0.001, 0.005, 0.03, SR);
  fadeIn(d, 0.004, SR); fadeOut(d, 0.05, SR);
  return d;
}

/**
 * Sáo: âm giữ (không tắt dần) để lofi.ts cắt theo độ dài nốt; họa âm lẻ/chẵn yếu dần, tiếng hơi thổi (nhiễu dải 1–3 kHz) và tiếng
 * "chiff" lúc bắt đầu thổi; rung (vibrato) ~5 lần/giây ±12 cent, vào dần sau ~0,25 giây như người thổi thật.
 */
export function flute(midi: number, SR: number, sec = 3): Float32Array {
  const n = Math.round(sec * SR), d = new Float32Array(n), f = mtof(midi), r = rng(midi * 13 + 7);
  const H = [1, 0.25, 0.08, 0.03], N = 2048, tab = new Float32Array(N + 1);   // bảng một chu kỳ sóng (nhanh hơn cộng 4 hàm sin mỗi mẫu)
  for (let k = 0; k <= N; k++) for (let h = 0; h < H.length; h++) if ((h + 1) * f < SR * 0.45) tab[k] += H[h] * Math.sin(2 * Math.PI * (h + 1) * k / N);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, vib = 0.007 * Math.min(1, Math.max(0, (t - 0.25) / 0.4)) * Math.sin(2 * Math.PI * 5.1 * t);
    ph += f * (1 + vib) / SR; ph -= Math.floor(ph);
    const x = ph * N, k = Math.floor(x);
    d[i] = (tab[k] + (tab[k + 1] - tab[k]) * (x - k)) * (t < 0.07 ? t / 0.07 : 1);
  }
  const br = new Float32Array(n); for (let i = 0; i < n; i++) br[i] = r() * 2 - 1;
  filterInPlace(br, "bp", Math.min(2000, 4 * f), 0.8, SR);
  for (let i = 0; i < n; i++) { const t = i / SR; d[i] += br[i] * (0.04 + 0.12 * Math.exp(-t / 0.05)) * Math.min(1, t / 0.01); }
  fadeOut(d, 0.05, SR);
  return d;
}

/**
 * Chuông nhỏ kiểu celesta/glockenspiel: thanh kim loại hai đầu tự do, mode 1 : 2,756 : 5,404 (dầm Euler–Bernoulli);
 * mode cao tắt nhanh; tiếng dùi gõ ngắn, sáng.
 */
export const BAR_RATIOS = [1, 2.756, 5.404] as const;
export function glock(midi: number, SR: number, sec = 3): Float32Array {
  const d = new Float32Array(Math.round(sec * SR)), f = mtof(midi), r = rng(midi * 19 + 3), tau = Math.min(2.5, 2.5 * Math.pow(1000 / f, 0.5)) / 6.91;
  addMode(d, 0, f, 1, tau, SR);
  addMode(d, 0, BAR_RATIOS[1] * f, 0.25, tau * 0.3, SR);
  addMode(d, 0, BAR_RATIOS[2] * f, 0.06, tau * 0.15, SR);
  addBurst(d, 0, r, svf("bp", 4000, 0.8, SR), 0.1, 0.0003, 0.002, 0.02, SR);
  fadeOut(d, 0.05, SR);
  return d;
}

/**
 * Kick: màng trống bị dùi đánh căng lên rồi chùng lại — cao độ trượt từ ~110 Hz xuống ~48 Hz (τ 35 ms), nhỏ đi 20 dB sau ~0,2 giây;
 * tiếng dùi "cộp" ngắn. variant: mỗi lần đánh hơi khác (cao độ, độ ngân) để không nghe như máy.
 */
export function kick(variant: number, SR: number): Float32Array {
  const n = Math.round(0.5 * SR), d = new Float32Array(n), r = rng(900 + variant);
  const f0 = 105 + r() * 15, f1 = 46 + r() * 6, tf = 0.035 * (0.9 + 0.2 * r()), ta = 0.09 * (0.9 + 0.2 * r());
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / tf)) / SR;
    d[i] = Math.sin(ph) * Math.exp(-t / ta) * Math.min(1, t / 0.001);
  }
  addBurst(d, 0, r, svf("lp", 3000, 0.7, SR), 0.25, 0.0002, 0.0015, 0.01, SR);
  fadeOut(d, 0.02, SR);
  return d;
}

/** Snare tối kiểu lo-fi: thân trống (mode ~185, ~330 Hz) + dây lò xo (nhiễu quanh 1,8 kHz), tắt trong ~0,25 giây. */
export function snare(variant: number, SR: number): Float32Array {
  const d = new Float32Array(Math.round(0.4 * SR)), r = rng(950 + variant), k = 0.95 + 0.1 * r();
  addMode(d, 0, 185 * k, 0.5, 0.05, SR);
  addMode(d, 0, 330 * k, 0.25, 0.03, SR);
  const bp = svf("bp", 1800 * k, 0.7, SR), lp = svf("lp", 3500, 0.7, SR);   // lo-fi: dây lò xo nghe tối, gần như không có gì trên 4 kHz
  addBurst(d, 0, r, x => lp(bp(x)), 1.2, 0.0005, 0.07 * (0.9 + 0.2 * r()), 0.4, SR);
  fadeOut(d, 0.02, SR);
  return d;
}

/**
 * Hi-hat: hai lá chũm chọe kim loại — nhiễu trên 7 kHz cùng vài mode kim loại không hài hoà; đóng tắt trong ~20 ms, mở ngân ~0,2 giây.
 */
export function hat(open: boolean, variant: number, SR: number): Float32Array {
  const d = new Float32Array(Math.round((open ? 0.7 : 0.15) * SR)), r = rng(1000 + variant + (open ? 50 : 0)), tau = open ? 0.18 : 0.018;
  const hp = svf("hp", 7000, 0.7, SR), bp = svf("bp", 9000, 0.6, SR);
  addBurst(d, 0, r, x => bp(hp(x)), 1, 0.0003, tau, open ? 0.7 : 0.15, SR);
  [3400, 5100, 6900, 8300].forEach(f => addMode(d, 0, f * (0.97 + 0.06 * r()), 0.04, tau * 0.6, SR));
  fadeOut(d, 0.01, SR);
  return d;
}

/**
 * Chổi quét (brush) trên mặt trống: tiếng "xoẹt" nhiễu quanh 3 kHz phồng lên rồi xẹp (~0,35 giây) — `tap`: chổi gõ (ngắn, rõ hơn).
 */
export function brush(tap: boolean, variant: number, SR: number): Float32Array {
  const len = tap ? 0.2 : 0.4, n = Math.round(len * SR), d = new Float32Array(n), r = rng(1100 + variant + (tap ? 50 : 0));
  for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
  filterInPlace(d, "bp", tap ? 2500 : 3000 + 600 * r(), tap ? 0.9 : 0.5, SR);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    d[i] *= tap ? Math.min(1, i / (0.001 * SR)) * Math.exp(-i / (0.03 * SR)) : Math.sin(Math.PI * Math.pow(t, 0.6)) ** 2;
  }
  return d;
}

/**
 * Tiếng vang phòng nhỏ (Schroeder–Moorer, kiểu Freeverb): 4 bộ lọc lược song song có lọc tối trong vòng phản hồi (tường hút tiếng cao,
 * đuôi vang càng về sau càng tối) rồi 2 bộ all-pass làm dày; độ dài vòng lặp mỗi kênh khác nhau nên đuôi vang trải rộng hai tai.
 * Cộng vào L, R tiếng vang của `send` (mono), thời gian vang rt60 giây. Rẻ hơn ConvolverNode nhiều lần.
 */
export function createRoomReverb(SR: number, rt60 = 1.2, gain = 0.7): (send: Float32Array, L: Float32Array, R: Float32Array, from: number, to: number) => void {
  const COMB = [0.0297, 0.0371, 0.0411, 0.0437], AP = [0.005, 0.0017], SPREAD = 0.0011, pre = Math.round(0.012 * SR), damp = Math.exp(-2 * Math.PI * 2500 / SR), g = gain / 4;
  const ch = [0, 1].map(c => {
    const cl = COMB.map(d => Math.round((d + c * SPREAD) * SR));
    return { cb: cl.map(l => new Float32Array(l)), cg: cl.map(l => Math.pow(10, -3 * l / SR / rt60)), ci: [0, 0, 0, 0], lp: [0, 0, 0, 0],
      ab: AP.map(d => new Float32Array(Math.round((d + c * SPREAD * 0.3) * SR))), ai: [0, 0] };
  });
  return (send, L, R, from, to) => {
    ch.forEach((st, c) => {
      const out = c ? R : L, [b0, b1, b2, b3] = st.cb, [g0, g1, g2, g3] = st.cg, [a0, a1] = st.ab;
      let [i0, i1, i2, i3] = st.ci, [l0, l1, l2, l3] = st.lp, [j0, j1] = st.ai;
      for (let j = Math.max(from, pre); j < to; j++) {   // viết thẳng 4 bộ lược + 2 all-pass: nhanh gấp nhiều lần vòng lặp qua đối tượng
        const x = send[j - pre];
        let o = b0[i0]; l0 = o + damp * (l0 - o); b0[i0] = x + g0 * l0; if (++i0 === b0.length) i0 = 0; let y = o;
        o = b1[i1]; l1 = o + damp * (l1 - o); b1[i1] = x + g1 * l1; if (++i1 === b1.length) i1 = 0; y += o;
        o = b2[i2]; l2 = o + damp * (l2 - o); b2[i2] = x + g2 * l2; if (++i2 === b2.length) i2 = 0; y += o;
        o = b3[i3]; l3 = o + damp * (l3 - o); b3[i3] = x + g3 * l3; if (++i3 === b3.length) i3 = 0; y += o;
        o = a0[j0]; let v = y + 0.5 * o; a0[j0] = v; y = o - 0.5 * v; if (++j0 === a0.length) j0 = 0;
        o = a1[j1]; v = y + 0.5 * o; a1[j1] = v; y = o - 0.5 * v; if (++j1 === a1.length) j1 = 0;
        out[j] += y * g;
      }
      st.ci = [i0, i1, i2, i3]; st.lp = [l0, l1, l2, l3]; st.ai = [j0, j1];
    });
  };
}
/** Như createRoomReverb nhưng xử lý cả mảng một lần. */
export function roomReverb(send: Float32Array, L: Float32Array, R: Float32Array, SR: number, rt60 = 1.2, gain = 0.7): void {
  createRoomReverb(SR, rt60, gain)(send, L, R, 0, send.length);
}

/* ---------- Băng từ, đĩa than ---------- */

/**
 * Băng chạy không đều (wow): độ trễ (giây) thay đổi chậm, ngẫu nhiên, cho DelayNode — cao độ chao theo −dτ/dt.
 * Bài lo-fi thật: cao độ nốt ngân lệch ~5 cent (độ lệch chuẩn), không đều, 1,5–2,6 lần/giây. Mảng ở tần số `CR` mẫu/giây.
 */
export function wowCurve(sec: number, CR: number, seed: number, cents = 4): Float32Array {
  const n = Math.round(sec * CR), r = rng(seed), out = new Float32Array(n), h = 0.35, P = Math.max(2, Math.round(sec / h));
  const A = cents / 1731 * h / 0.894;   // 1731 cent = 1 (ln): độ lệch chuẩn của đạo hàm nhiễu smoothstep ≈ 0,894 · biên độ / bước
  const pts = Array.from({ length: P + 1 }, () => r() * 2 - 1);
  for (let i = 0; i < n; i++) {
    const x = i / CR / h, k = Math.min(P - 1, Math.floor(x)), t = x - k, w = t * t * (3 - 2 * t);
    out[i] = A * (pts[k] * (1 - w) + pts[k + 1] * w);
  }
  return out;
}

/** Đường cong bão hoà nhẹ kiểu băng từ/đèn (WaveShaperNode): tanh, giữ độ lợi ~1 ở tín hiệu nhỏ, đối xứng. */
export function satCurve(drive = 1.5, n = 2048): Float32Array<ArrayBuffer> {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(drive * x) / drive; }
  return c;
}

/** Độ dài vòng lặp tiếng xì băng / ù mô-tơ (giây): nhiễu đều, lặp 3 giây không nghe ra. */
export const HISS_SEC = 3;
/**
 * Tiếng xì băng từ (rất nhỏ, 2–9 kHz) dạng vòng lặp nối liền; `vinyl` to hơn và thêm tiếng ù trầm của mô-tơ đĩa than (< 40 Hz).
 * Trả về [trái, phải].
 */
export function hissLoop(SR: number, seed: number, vinyl: boolean): Float32Array[] {
  const L = Math.round(HISS_SEC * SR), X = Math.round(0.2 * SR), W = Math.round(0.1 * SR), n = W + L + X;
  const hum = new Float32Array(n);
  if (vinyl) { const r = rng(seed); for (let i = 0; i < n; i++) hum[i] = (r() * 2 - 1) * 0.02; filterInPlace(hum, "lp", 40, 0.7, SR); }
  return [0, 1].map(c => {
    const r = rng(seed * 7 + c), y = new Float32Array(n), out = new Float32Array(L);
    for (let i = 0; i < n; i++) y[i] = (r() * 2 - 1) * (vinyl ? 0.004 : 0.0025);
    filterInPlace(y, "hp", 2000, 0.7, SR); filterInPlace(y, "lp", 9000, 0.7, SR);
    for (let i = 0; i < n; i++) y[i] += hum[i];
    for (let i = 0; i < L; i++) { const a = y[W + i]; if (i < X) { const w = i / X; out[i] = a * Math.sqrt(w) + y[W + L + i] * Math.sqrt(1 - w); } else out[i] = a; }   // nối vòng: đuôi hoà vào đầu
    return out;
  });
}

/** Hai vòng tiếng rè đĩa than (giây): vòng 1 đúng 4 vòng quay đĩa 33⅓ vòng/phút (vết bụi lặp mỗi 1,8 giây như thật), vòng 2 lệch
 * độ dài — ghép hai vòng thì ~13 phút mới lặp lại y hệt, rẻ hơn nhiều so với rải từng tiếng lên cả bài. */
export const VINYL_LOOPS = [7.2, 11.3] as const;
/**
 * Một vòng tiếng rè đĩa than [trái, phải]: ~3 tiếng lách tách mỗi giây to nhỏ ngẫu nhiên (nhỏ nhiều, to hiếm; bụi lệch một bên rãnh
 * nên hai kênh không đều); `dust`: hai vết bụi kêu lại đúng mỗi vòng quay (1,8 giây); không có dust thì thêm tiếng "lụp" to, hiếm.
 * Hai vòng VINYL_LOOPS cộng lại: ~6 tiếng mỗi giây như bản cũ.
 */
export function vinylLoop(sec: number, SR: number, seed: number, dust: boolean): Float32Array[] {
  const n = Math.round(sec * SR), r = rng(seed), chs = [new Float32Array(n), new Float32Array(n)], rot = 1.8;
  const click = (t: number, amp: number, f: number) => {
    const at = Math.floor(t * SR), side = 0.7 + 0.3 * r(), left = r() < 0.5;
    if (at >= n - 0.006 * SR) return;
    chs.forEach((d, c) => addBurst(d, at, r, svf("bp", f, 0.5, SR), amp * ((c === 0) === left ? 1 : side), 0, 0.0004, 0.004, SR));
  };
  for (let t = r() * 0.3; t < sec; t += -Math.log(1 - r()) / 3) click(t, 0.06 * Math.pow(10, -r() * 1.3), 2500 + 3500 * r());
  if (dust) [r() * rot, r() * rot].forEach((ph, k) => { for (let t = ph; t < sec; t += rot) click(t, 0.04 + 0.02 * k, 3000 + 1500 * k); });
  else for (let t = r() * 3; t < sec; t += -Math.log(1 - r()) / 0.3) click(t, 0.15, 1200 + 800 * r());
  return chs;
}
