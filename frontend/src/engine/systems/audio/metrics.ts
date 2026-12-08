/**
 * Đo âm thanh tổng hợp (hàm thuần): dùng cho unit test và trang /dev/audio. Không thay được tai nghe — chỉ bắt lỗi rõ ràng
 * (to/nhỏ lệch, vượt ngưỡng, lệch DC, cú nhảy ở chỗ nối vòng lặp, lặp lại lộ) và so sánh trước/sau.
 */

/** Độ to trung bình, dB so với toàn thang (0 dBFS = biên độ 1). */
export function rmsDb(x: Float32Array): number {
  let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  return 10 * Math.log10(s / Math.max(1, x.length) + 1e-12);
}
export function peak(x: Float32Array): number {
  let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  return m;
}
export function dcOffset(x: Float32Array): number {
  let s = 0; for (let i = 0; i < x.length; i++) s += x[i];
  return s / Math.max(1, x.length);
}

/** Cú nhảy ở chỗ nối khi phát lặp (mẫu cuối → mẫu đầu), chia cho bước nhảy trung bình giữa hai mẫu liền nhau. ≲ 4: không nghe tiếng "tách". */
export function seamJump(x: Float32Array): number {
  let s = 0; for (let i = 1; i < x.length; i++) s += Math.abs(x[i] - x[i - 1]);
  return Math.abs(x[0] - x[x.length - 1]) / (s / Math.max(1, x.length - 1) + 1e-12);
}

/** Đường bao độ to theo khung `frame` giây. */
function envelope(x: Float32Array, SR: number, frame: number): Float64Array {
  const F = Math.max(1, Math.floor(frame * SR)), n = Math.floor(x.length / F), e = new Float64Array(n);
  for (let k = 0; k < n; k++) { let s = 0; for (let i = k * F; i < (k + 1) * F; i++) s += x[i] * x[i]; e[k] = Math.sqrt(s / F); }
  return e;
}

/**
 * Mức lặp lộ: tương quan lớn nhất của đường bao độ to (khung 20 ms) với chính nó dời đi 1,5–30 giây.
 * Gần 1 = cùng một chuỗi tiếng (chim hót, bọt nước…) quay lại y hệt; âm nhiễu đều hoặc tiếng lẻ ngẫu nhiên cho số nhỏ.
 * Bỏ phần lên xuống chậm hơn 1 giây (trừ trung bình trượt 1 giây) trước khi so: cơn gió, con sóng kéo dài vài giây làm đường bao
 * giống chính nó dời 1,5 giây dù không lặp gì (bản ghi gió rừng thật cho 0,78 nếu không bỏ, 0,24 khi bỏ); chi tiết lặp y hệt vẫn cho ~1.
 */
export function repetition(x: Float32Array, SR: number): { score: number; lagSec: number } {
  const FR = 0.02, raw = envelope(x, SR, FR), n = raw.length, W = Math.round(1 / FR), e = new Float64Array(n);
  const cum = new Float64Array(n + 1); for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + raw[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - (W >> 1)), b = Math.min(n, i + (W >> 1)); e[i] = raw[i] - (cum[b] - cum[a]) / Math.max(1, b - a); }
  const lo = Math.round(1.5 / FR), hi = Math.min(Math.round(30 / FR), Math.floor(n / 2));
  let best = 0, lag = 0;
  for (let L = lo; L <= hi; L++) {
    let sxy = 0, sxx = 0, syy = 0;
    for (let i = 0; i + L < n; i++) { sxy += e[i] * e[i + L]; sxx += e[i] * e[i]; syy += e[i + L] * e[i + L]; }
    const r = sxy / Math.sqrt(sxx * syy + 1e-24);
    if (r > best) { best = r; lag = L * FR; }
  }
  return { score: best, lagSec: lag };
}

/** FFT phức tại chỗ, độ dài lũy thừa của 2. */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        [cr, ci] = [cr * wr - ci * wi, cr * wi + ci * wr];
      }
    }
  }
}

/** Phổ công suất trung bình (Welch, khung 4096, Hann, chồng 50%). Trả về công suất theo bin, bước `SR/4096` Hz. */
function psd(x: Float32Array): Float64Array {
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N), p = new Float64Array(N / 2);
  let frames = 0;
  for (let o = 0; o + N <= x.length; o += N / 2) {
    for (let i = 0; i < N; i++) { re[i] = x[o + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; }
    fft(re, im);
    for (let k = 0; k < N / 2; k++) p[k] += re[k] * re[k] + im[k] * im[k];
    frames++;
  }
  for (let k = 0; k < N / 2; k++) p[k] /= Math.max(1, frames);
  return p;
}

/** Tâm các dải octave dùng trong `profile`. */
export const OCT = [125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

/** Hồ sơ âm (so với bản ghi thật): xem `profile`. */
export interface Profile {
  /** Mức từng dải octave so với tổng năng lượng 50 Hz–16 kHz (dB, ≤ 0). */
  bands: Record<(typeof OCT)[number], number>;
  /** Trọng tâm phổ theo công suất, 50 Hz–16 kHz (Hz). */
  centroid: number;
  /** Độ phẳng phổ 200 Hz–16 kHz: 1 = nhiễu trắng, gần 0 = có đỉnh/vùng rỗng rõ. */
  flatness: number;
  /** Độ lệch chuẩn (dB) của độ to theo khung 20 ms và 2 s: độ "lấm tấm" và độ dao động chậm. */
  env20ms: number; env2s: number;
  /** Số tiếng lẻ mỗi giây ở dải trên 2 kHz vượt trung vị 0,5 s quanh đó ≥ 6 dB và ≥ 10 dB. */
  onsets6: number; onsets10: number;
  /** Tương quan trái–phải (1 = mono). */
  corrLR: number;
}

/** Độ lệch chuẩn (dB) của mức năng lượng theo khung `frame` giây. */
function envStd(x: Float32Array, SR: number, frame: number): number {
  const F = Math.max(1, Math.floor(frame * SR)), v: number[] = [];
  for (let o = 0; o + F <= x.length; o += F) { let s = 0; for (let i = 0; i < F; i++) s += x[o + i] * x[o + i]; v.push(10 * Math.log10(s / F + 1e-20)); }
  const a = v.reduce((p, q) => p + q, 0) / Math.max(1, v.length);
  return Math.sqrt(v.reduce((p, q) => p + (q - a) ** 2, 0) / Math.max(1, v.length));
}

/** Số tiếng lẻ mỗi giây trên 2 kHz (khung 2 ms) vượt trung vị cục bộ ≥ `th` dB, cách nhau ≥ 10 ms. */
function onsetRates(x: Float32Array, SR: number, ths: number[]): number[] {
  const n = x.length, h = new Float32Array(n), a = Math.exp(-2 * Math.PI * 2000 / SR);
  for (let pass = 0; pass < 2; pass++) {
    let x1 = 0, y = 0; const src = pass ? h : x;
    for (let i = 0; i < n; i++) { const v = src[i]; y = a * (y + v - x1); x1 = v; h[i] = y; }
  }
  const F = Math.max(1, Math.floor(0.002 * SR)), e: number[] = [];
  for (let o = 0; o + F <= n; o += F) { let s = 0; for (let i = 0; i < F; i++) s += h[o + i] * h[o + i]; e.push(10 * Math.log10(s / F + 1e-20)); }
  const W = 250, med: number[] = [];
  for (let i = 0; i < e.length; i += W) { const s = e.slice(i, i + W).sort((p, q) => p - q); med.push(s[s.length >> 1]); }
  return ths.map((th) => {
    let c = 0, last = -99;
    for (let i = 1; i < e.length; i++) { const m = med[Math.floor(i / W)] + th; if (e[i] > m && e[i - 1] <= m && i - last > 5) { c++; last = i; } }
    return c / (n / SR);
  });
}

/** Đo hồ sơ âm của một đoạn stereo (hoặc mono khi `R` bỏ trống) để so với số đo bản ghi mưa, lửa… thật. */
export function profile(L: Float32Array, R: Float32Array | undefined, SR: number): Profile {
  const n = L.length, m = new Float32Array(n), Rc = R ?? L;
  for (let i = 0; i < n; i++) m[i] = (L[i] + Rc[i]) / 2;
  const p = psd(m), df = SR / 4096, hi = Math.min(p.length - 1, Math.floor(16000 / df));
  let tot = 0, cen = 0; for (let k = Math.ceil(50 / df); k <= hi; k++) { tot += p[k]; cen += p[k] * k * df; }
  let lg = 0, ar = 0, c = 0; for (let k = Math.ceil(200 / df); k <= hi; k++) { lg += Math.log(p[k] + 1e-30); ar += p[k]; c++; }
  const bands = {} as Profile["bands"];
  for (const fc of OCT) {
    let e = 0; for (let k = Math.ceil(fc / Math.SQRT2 / df); k <= Math.min(p.length - 1, Math.floor(fc * Math.SQRT2 / df)); k++) e += p[k];
    bands[fc] = 10 * Math.log10(e / (tot + 1e-30) + 1e-12);
  }
  let sl = 0, sr = 0, slr = 0; for (let i = 0; i < n; i++) { sl += L[i] * L[i]; sr += Rc[i] * Rc[i]; slr += L[i] * Rc[i]; }
  const [onsets6, onsets10] = onsetRates(m, SR, [6, 10]);
  return {
    bands, centroid: tot ? cen / tot : 0, flatness: c ? Math.exp(lg / c) / (ar / c + 1e-30) : 0,
    env20ms: envStd(m, SR, 0.02), env2s: envStd(m, SR, 2), onsets6, onsets10, corrLR: slr / Math.sqrt(sl * sr + 1e-30),
  };
}

/** Trọng tâm phổ (Hz), trung bình trên các khung 4096 mẫu: số càng cao âm càng sáng/chói. */
export function spectralCentroid(x: Float32Array, SR: number): number {
  const N = 4096, re = new Float64Array(N), im = new Float64Array(N);
  let num = 0, den = 0;
  for (let s = 0; s + N <= x.length; s += N) {
    for (let i = 0; i < N; i++) { re[i] = x[s + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1))); im[i] = 0; }
    fft(re, im);
    for (let k = 1; k < N / 2; k++) { const m = Math.hypot(re[k], im[k]); num += m * k * SR / N; den += m; }
  }
  return den ? num / den : 0;
}
