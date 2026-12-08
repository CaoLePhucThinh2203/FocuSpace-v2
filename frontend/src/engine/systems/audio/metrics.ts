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
 */
export function repetition(x: Float32Array, SR: number): { score: number; lagSec: number } {
  const FR = 0.02, e = envelope(x, SR, FR), n = e.length;
  let mean = 0; for (let i = 0; i < n; i++) mean += e[i]; mean /= Math.max(1, n);
  for (let i = 0; i < n; i++) e[i] -= mean;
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
