/**
 * Âm thanh tổng hợp thủ tục (thay cho file OGG/MP3): mỗi hàm `fill` ghi một kênh của bộ đệm, cùng hạt ngẫu nhiên cho cùng âm.
 * Chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e) (âm Phòng học, Phòng ngủ, khung cảnh Sân vườn; Bước 4c). SR: tần số lấy mẫu của AudioContext.
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";

/* Tiếng rù rù (PRD v5.19, bản "L1 br vừa" rồi "N1" bớt đục, người dùng chọn sau khi nghe thử, đối chiếu một bản ghi mèo thật):
   - mỗi nhịp là một đợt rung mềm gồm 7 âm trầm 110–460 Hz (âm 460 Hz rất nhỏ để bớt đục — bản "N1"), cao độ và pha đổi ngẫu nhiên mỗi nhịp (không vùng vang cố định → không thành tiếng trống,
     không ù đều → không thành tiếng điện); không có tiếng hơi/nhiễu;
   - khoảng 24 nhịp/giây (hít vào 25,5), khoảng cách lệch ±14%, độ to lệch ±25% như mèo thật;
   - "br": mỗi đợt vào nhanh (20% đầu) rồi ra mềm, bên trong có rung con ~60 lần/giây;
   - nhịp thở 3,6 giây: hít vào 40% (nhỏ hơn), thở ra 60%, trũng nhẹ lúc đổi chiều hơi thở.
   Hai kênh dùng cùng hạt ngẫu nhiên để nhịp trùng nhau ở hai tai. Bộ đệm lặp 7,2 giây = 2 nhịp thở. */
const PURR = { rate: 24, rateIn: 25.5, jitter: 0.14, shimmer: 0.25, breath: 3.6, inFrac: 0.4, breathDepth: 0.25, dip: 0.4,
  freqs: [110, 150, 195, 245, 310, 390, 460], tilt: 0.78, spread: 0.12, burst: 1.1, rise: 0.2, trillHz: 60, trillDepth: 0.5, gain: 0.227 };

export function createSynth(SR: number) {
  function addDrop(d: Float32Array, at: number, f: number, amp: number, dur: number): void {
    const n = Math.floor(dur * SR);
    for (let i = 0; i < n && at + i < d.length; i++) {
      const t = i / SR; d[at + i] += Math.sin(2 * Math.PI * f * t * (1 - t * 4)) * amp * Math.exp(-t / (dur / 5));
    }
  }
  /* GĐ1 chống lặp (PRD v6.11): âm có tiếng lẻ tách làm nền (vòng lặp) + hạt/tiếng lẻ (lớp vòng lặp lệch độ dài, hoặc phát ngẫu nhiên lúc chạy — xem ambience.ts).
     Âm sắc giữ như cũ: cùng công thức, cùng mật độ trung bình. */
  /** Nền mưa: nhiễu lọc thấp, chưa có hạt */
  function rainBedFill(heavy: boolean): Fill {
    return (d, len, c) => {
      const r = rng(11 + c * 7 + (heavy ? 100 : 0)); let p = 0, q = 0;
      for (let i = 0; i < len; i++) { const w = r() * 2 - 1; p = 0.97 * p + 0.03 * w; q = 0.6 * q + 0.4 * w; d[i] = (p * 2.2 + q * 0.25) * (heavy ? 0.55 : 0.4); }
    };
  }
  /** Hạt rơi lộp độp: perSec hạt mỗi giây, cao độ f0…f0+fr Hz, độ to tối đa amp */
  function dropsFill(seed: number, perSec: number, f0: number, fr: number, amp: number, dur: number): Fill {
    return (d, len, c) => {
      const r = rng(seed + c * 7);
      for (let k = 0; k < perSec * len / SR; k++) addDrop(d, Math.floor(r() * len), f0 + r() * fr, amp * r(), dur);
    };
  }
  const rainDropsFill = dropsFill(13, 20, 1800, 3200, 0.08, 0.012), heavyDropsFill = dropsFill(113, 43.3, 1800, 3200, 0.12, 0.012);
  /** Nền giông: mưa to + 2 tiếng sấm lúc 3,0 và 8,6 giây (chớp sấm khớp theo lịch này, xem lightningOn) */
  const stormBedFill: Fill = (d, len, c) => {
    rainBedFill(true)(d, len, c);
    const r = rng(77 + c);
    [[3.0, 0.9, 4.5], [8.6, 0.5, 3]].forEach(([at, amp, dec]) => {
      let p = 0, p2 = 0; const s0 = Math.floor(at * SR);
      for (let i = s0; i < len; i++) {
        const t = (i - s0) / SR; const env = Math.min(1, t / 0.25) * Math.exp(-t / dec * 1.6) * (0.75 + 0.25 * Math.sin(t * 9));
        p = 0.985 * p + 0.015 * (r() * 2 - 1); p2 = 0.9 * p2 + 0.1 * p;
        d[i] += p2 * 9 * amp * env;
      }
    });
  };
  /** Nền trời quang: gió rất nhẹ, nhấp nhô chu kỳ 8 giây */
  const birdsBedFill: Fill = (d, len, c) => {
    const r = rng(5 + c); let p = 0;
    for (let i = 0; i < len; i++) { p = 0.995 * p + 0.005 * (r() * 2 - 1); d[i] = p * 0.9 * (0.7 + 0.3 * Math.sin(2 * Math.PI * i / (8 * SR))); }
  };
  /** Một tràng chim hót 2–5 tiếng (biến thể k), dài tối đa 0,7 giây */
  function birdPhrase(k: number): Fill {
    return (d, len, c) => {
      const rc = rng(42 + k * 13), notes = 2 + Math.floor(rc() * 4), base = 2800 + rc() * 1800, gR = 0.7 + rc() * 0.6, gain = (0.05 + rc() * 0.06) * (c ? gR : 1);
      for (let n = 0; n < notes; n++) {
        const s0 = Math.floor(n * 0.11 * SR), dur = 0.07 + rc() * 0.04, n0 = Math.floor(dur * SR), sw = 600 + rc() * 1400; let ph = 0;
        for (let i = 0; i < n0 && s0 + i < len; i++) {
          const t = i / n0; ph += 2 * Math.PI * (base + sw * Math.sin(Math.PI * t)) / SR;
          d[s0 + i] += Math.sin(ph) * Math.sin(Math.PI * t) * gain;
        }
      }
    };
  }
  /** Nền lò sưởi: tiếng lửa cháy ù trầm */
  const fireBedFill: Fill = (d, len, c) => {
    const r = rng(3 + c); let p = 0, q = 0;
    for (let i = 0; i < len; i++) { p = 0.996 * p + 0.004 * (r() * 2 - 1); q = 0.8 * q + 0.2 * (r() * 2 - 1); d[i] = p * 3.5 + q * 0.03; }
  };
  /** Tiếng lép bép: big = tiếng nổ to (2,6 lần/giây), không thì tiếng tí tách nhỏ (19,4 lần/giây) — tổng 22 lần/giây như cũ */
  function crackleFill(big: boolean): Fill {
    return (d, len, c) => {
      const r = rng((big ? 23 : 13) + c), n = Math.floor(len / SR * (big ? 2.64 : 19.36));
      for (let k = 0; k < n; k++) {
        const at = Math.floor(r() * len), l = Math.floor((big ? 0.012 : 0.003 + r() * 0.004) * SR), a = big ? 0.5 : 0.08 + r() * 0.2;
        for (let i = 0; i < l && at + i < len; i++) d[at + i] += (r() * 2 - 1) * a * Math.exp(-i / (l / 3));
      }
    };
  }
  const staticFill: Fill = (d, len, c) => { const r = rng(9 + c); let p = 0; for (let i = 0; i < len; i++) { p = 0.55 * p + 0.45 * (r() * 2 - 1); d[i] = p * 0.32; } };
  const meowFill: Fill = (d, len, c) => {   // tiếng "meo": cao độ vút lên rồi trượt xuống liên tục tới hết (không giữ nốt cố định ở đuôi), formant "e" → "ow"
    const r = rng(51 + c), dur = len / SR; let ph = 0, jit = 0, br = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, u = t / dur;
      const glide = u < 0.3 ? 480 + 370 * Math.sin(Math.PI / 2 * u / 0.3) : 360 + 245 * (1 + Math.cos(Math.PI * (u - 0.3) / 0.7));
      jit = 0.999 * jit + 0.001 * (r() * 2 - 1);
      const f0 = glide * (1 + 0.012 * Math.sin(2 * Math.PI * 6 * t) + jit * 0.6);   // rung nhẹ + lệch ngẫu nhiên: nghe như giọng, không như còi
      const F = 650 + 1350 * Math.sin(Math.PI * Math.pow(u, 0.7));   // formant: "m" kín → "e" mở → "ow" khép dần
      const env = Math.min(1, t / 0.05) * Math.pow(Math.min(1, (dur - t) / 0.3), 1.5);
      ph += 2 * Math.PI * f0 / SR;
      let v = 0;
      for (let k = 1; k <= 8; k++) v += Math.sin(k * ph + c * 0.3) * Math.exp(-Math.pow(k * f0 - F, 2) / (2 * 450 * 450)) / Math.sqrt(k);
      br += 0.3 * ((r() * 2 - 1) - br);   // hơi thở nhẹ
      d[i] = (v * 0.32 + br * 0.025 * (1 - u) * (1 - u)) * env;   // hơi thở tắt dần về cuối: hết tiếng rè "xì" ở đuôi tiếng meo
    }
  };
  let purrMemo: Float32Array | null = null;   // hai kênh giống hệt nhau: dựng một lần, kênh sau chép lại
  const softPurrFill: Fill = (d, len) => {
    if (purrMemo && purrMemo.length === len) { d.set(purrMemo); purrMemo = null; return; }
    const P = PURR, r = rng(31), sec = len / SR;
    const breathAt = (t: number) => {
      const u = (t % P.breath) / P.breath, inhale = u < P.inFrac, x = inhale ? u / P.inFrac : (u - P.inFrac) / (1 - P.inFrac);
      const turn = Math.min(x, 1 - x) * (inhale ? P.inFrac : 1 - P.inFrac) * P.breath;
      return { inhale, e: (1 - P.breathDepth + P.breathDepth * Math.sin(Math.PI * x)) * (inhale ? 0.8 : 1) * (1 - P.dip * Math.exp(-turn / 0.1)) };
    };
    for (let t = 0; t < sec;) {
      const { inhale, e } = breathAt(t), T = 1 / ((inhale ? P.rateIn : P.rate) * (1 + (r() * 2 - 1) * P.jitter));
      const L = Math.floor(T * P.burst * SR), s0 = Math.floor(t * SR), a = e * (1 + (r() * 2 - 1) * P.shimmer) * P.gain;
      const comp = P.freqs.map((f, k) => [2 * Math.PI * f * (1 + (r() * 2 - 1) * P.spread) / SR, r() * 2 * Math.PI, Math.pow(P.tilt, k) * (0.7 + 0.6 * r())]);
      const th = 2 * Math.PI * P.trillHz * (1 + (r() * 2 - 1) * 0.15) / SR, tp = r() * 2 * Math.PI;
      for (let k = 0; k < L && s0 + k < len; k++) {
        const x = k / L;
        const w = x < P.rise ? Math.sin(Math.PI / 2 * x / P.rise) ** 2 : Math.cos(Math.PI / 2 * (x - P.rise) / (1 - P.rise)) ** 2;
        const trill = 1 - P.trillDepth * (0.5 + 0.5 * Math.cos(th * k + tp));
        let v = 0; for (const [w0, p, g] of comp) v += g * Math.sin(w0 * k + p);
        d[s0 + k] += v * w * trill * a;
      }
      t += T;
    }
    purrMemo = Float32Array.from(d);
  };
  function softTickFill(f: number): Fill {   // tiếng "tách" trầm và êm (~1,1 kHz), ngắn, nhỏ — thay tiếng tích tắc 3,1 kHz cũ
    return (d, len, c) => {
      const r = rng(31 + c + f); let p = 0;
      for (let i = 0; i < len; i++) { const t = i / SR; p += 0.35 * ((r() * 2 - 1) - p); d[i] = (Math.sin(2 * Math.PI * f * t) * 0.16 + p * 0.05) * Math.exp(-t / 0.006); }
    };
  }
  const clickFill: Fill = (d, len) => { for (let i = 0; i < len; i++) { const t = i / SR; d[i] = Math.sin(2 * Math.PI * 1800 * t) * 0.25 * Math.exp(-t / 0.004); } };
  const bellFill: Fill = (d, len) => {
    [[0, 1], [0.9, 0.8]].forEach(([at, a]) => {
      const s0 = Math.floor(at * SR);
      for (let i = s0; i < len; i++) { const t = (i - s0) / SR; d[i] += a * Math.exp(-t / 0.9) * (0.25 * Math.sin(2 * Math.PI * 784 * t) + 0.1 * Math.sin(2 * Math.PI * 784 * 2.76 * t) * Math.exp(-t / 0.3) + 0.05 * Math.sin(2 * Math.PI * 784 * 5.4 * t) * Math.exp(-t / 0.15)); }
    });
  };

  /* ---------- Phòng ngủ ---------- */
  const cricketsFill: Fill = (d, len, c) => {   // tự tuần hoàn (seam "exact"): chu kỳ mỗi con làm tròn cho vừa khít vòng lặp, tiếng kêu vắt qua chỗ nối thì quay về đầu
    const r = rng(61 + c), L = len / SR;
    for (let k = 0; k < 6; k++) {                    // mỗi con dế kêu chùm 3 xung (cri-cri-cri)
      const f0 = 4300 + r() * 900, period = L / Math.round(L / (0.75 + r() * 0.5)), amp = 0.018 + r() * 0.02;
      for (let t0 = r() * period; t0 < L; t0 += period)
        for (let p = 0; p < 3; p++) {
          const s0 = Math.floor((t0 + p * 0.075) * SR), n = Math.floor(0.045 * SR);
          for (let i = 0; i < n; i++) d[(s0 + i) % len] += Math.sin(2 * Math.PI * f0 * i / SR) * Math.sin(Math.PI * i / n) * amp * (0.8 + 0.2 * Math.sin(2 * Math.PI * 90 * i / SR));
        }
    }
  };
  const snowNightFill: Fill = (d, len, c) => {   // đêm thành phố có tuyết, nghe từ trong phòng: tuyết hút âm cao nên mọi thứ trầm, đục, thưa
    const r = rng(71 + c), dur = len / SR;
    let b = 0, p = 0, q = 0, s1 = 0, s2 = 0, m = 0;
    const cars = [[2.5, 4.5, 0, 1], [12, 5.5, 1, 0]];   // xe lội bùn tuyết ở xa: [bắt đầu (s), dài (s), từ trái/phải, tới]
    for (let i = 0; i < len; i++) {
      const t = i / SR, n = r() * 2 - 1;
      b = 0.99 * b + 0.01 * n;                                  // 1. tiếng ù thành phố rất trầm
      const swell = 0.85 + 0.15 * Math.sin(2 * Math.PI * t / dur + c);   // gió gần như đều, không giật từng cơn
      p = 0.99 * p + 0.01 * n; q = 0.9 * q + 0.1 * p;             // 2. không khí lặng, chỉ phảng phất gió
      let v = b * 0.9 + q * 0.9 * swell;
      for (const [t0, len0, a, z] of cars) {                       // 3. tiếng "xè…" bánh xe qua bùn tuyết, chạy ngang từ bên này sang bên kia
        const u = (t - t0) / len0; if (u <= 0 || u >= 1) continue;
        const env = Math.pow(Math.sin(Math.PI * u), 2), k = 0.04 + 0.06 * env;   // xe tới gần thì tiếng sáng hơn một chút
        s1 += k * (n - s1); s2 += k * (s1 - s2);
        v += (s2 * 0.9 + (r() < 0.003 * env ? n * 0.12 : 0)) * env * (0.25 + 0.75 * (c ? a + (z - a) * u : 1 - a - (z - a) * u));   // + tiếng lép nhép lác đác của bùn
      }
      m = 0.82 * m + 0.18 * v; d[i] = m;                           // lọc qua lớp kính cửa sổ: đục hơn
    }
  };
  const roofBedFill: Fill = (d, len, c) => {   // nền mưa trên mái (hạt rơi: roofDropsFill, lớp riêng)
    const r = rng(81 + c); let p = 0, q = 0;
    for (let i = 0; i < len; i++) { p = 0.94 * p + 0.06 * (r() * 2 - 1); q = 0.9 * q + 0.1 * p; d[i] = q * 2.6; }
  };
  const roofDropsFill = dropsFill(83, 40, 700, 1100, 0.05, 0.02);
  /* Máy xông tinh dầu siêu âm: máy thật rất êm (nhà sản xuất ghi ~18–26 dB), chỉ nghe thỉnh thoảng ùng ục khẽ (không có tiếng xì hơi sương):
     đôi khi 2–3 bọt liền nhau; bọt trầm (200–600 Hz), cao độ nhích lên khi bọt vỡ. Mỗi biến thể k là một bọt hoặc một chùm, phát ngẫu nhiên lúc chạy
     (trước GĐ1: mỗi tai một chuỗi bọt riêng ~2 lần/giây; nay mỗi bọt một vị trí ngẫu nhiên giữa hai tai, 3,6 lần/giây cho cả hai tai — độ to mỗi tai như cũ). */
  function bubbleBurst(k: number): Fill {
    return (d, len, c) => {
      const r = rng(91 + k * 17), pan = ((k * 7) % 16 + 0.5) / 16, gc = Math.sqrt(c ? pan : 1 - pan);   // 16 biến thể rải đều từ trái sang phải
      const n = k % 4 ? 1 : 2 + (k >> 2) % 2;                                         // đúng 1/4 biến thể là chùm 2–3 bọt (như cũ: 25% số lần)
      for (let b = 0; b < n; b++) {
        const s0 = Math.floor(b * (0.05 + r() * 0.04) * SR), f = 200 + r() * 400, dur = 0.04 + r() * 0.05, nn = Math.floor(dur * SR), a = (0.17 + 0.24 * r()) * gc;
        for (let i = 0; i < nn && s0 + i < len; i++) { const x = i / SR; d[s0 + i] += Math.sin(2 * Math.PI * f * (1 + 0.5 * x / dur) * x) * Math.exp(-x / (dur / 3)) * a; }
      }
    };
  }
  const musicboxFill: Fill = (d, len, c) => {              // giai điệu ru ngủ tự soạn, âm chuông ngân dài
    const mel = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 76, 72, 74, 76, 74, 72], bass = [48, 53, 55, 48];
    const note = (m: number, at: number, a: number) => {
      const f = 440 * Math.pow(2, (m - 69) / 12), s0 = Math.floor(at * SR);
      for (let j = 0; j < 3.5 * SR; j++) {
        const t = j / SR;
        d[(s0 + j) % len] += (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 1.6) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.6) + 0.12 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / 0.25)) * a * (c ? 0.9 : 1);
      }
    };
    mel.forEach((m, i) => note(m, i * 0.75, 0.12));
    bass.forEach((m, i) => note(m, i * 3, 0.09));
  };
  const fanFill: Fill = (d, len, c) => {                    // gió quạt nhẹ: lọc thấp, êm, không rè
    const r = rng(101 + c); let a = 0, b = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, w = r() * 2 - 1;
      a = 0.992 * a + 0.008 * w; b = 0.93 * b + 0.07 * w;
      d[i] = (a * 6 + b * 0.22) * (0.82 + 0.18 * Math.sin(2 * Math.PI * t / 6 + c));
    }
  };
  const wavesFill: Fill = (d, len, c) => {                 // sóng biển: chu kỳ 7 giây, hai tai lệch pha
    const r = rng(111 + c); let p = 0, q = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, swell = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 7 + c * 0.9 - 1.2), 2.2), w = r() * 2 - 1;
      p = 0.9 * p + 0.1 * w; q = 0.995 * q + 0.005 * w;
      d[i] = q * 7 * (0.35 + swell * 0.9) + p * 0.35 * swell * swell;
    }
  };

  /* ---------- Khung cảnh Sân vườn ---------- */
  const pg = (pos: number, c: number) => c ? 0.25 + 0.75 * pos : 0.25 + 0.75 * (1 - pos);   // pos 0 = trái, 1 = phải
  const cityFill: Fill = (d, len, c) => {   // đường phố đông xe: chỉ còn tiếng ù trầm của dòng xe, nhấp nhô chậm (không tiếng xì, không tiếng xe lướt qua)
    const r = rng(131 + c * 5); let b = 0, b2 = 0, b3 = 0, a1 = 0, a2 = 0, lo = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, w = r() * 2 - 1, dens = 0.85 + 0.15 * Math.sin(2 * Math.PI * t / 11 + c) * Math.sin(2 * Math.PI * t / 7);
      b = 0.99 * b + 0.01 * w; b2 = 0.97 * b2 + 0.03 * b; b3 = 0.97 * b3 + 0.03 * b2;   // lọc thấp 3 lần: cắt sạch tiếng xè xè
      a1 = 0.9 * a1 + 0.1 * w; a2 = 0.9 * a2 + 0.1 * a1; lo = 0.99 * lo + 0.01 * a2;   // tiếng lốp xe lăn trên đường: dải ~80–700 Hz, đã lọc mềm để không xè
      d[i] = (b3 * 6.5 + (a2 - lo) * 1.5) * dens;
    }
  };
  const hornFill: Fill = (d, len, c) => {   // còi xe ở xa: 2 tông, 1–2 tiếng ngắn, lọc thấp cho đục
    const beeps = [[0.05, 0.28], [0.45, 0.2]]; let m = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR; let v = 0;
      for (const [t0, D] of beeps) { const u = (t - t0) / D; if (u > 0 && u < 1) { const e = Math.min(1, u * 12, (1 - u) * 8); for (let k = 1; k <= 5; k += 2) v += (Math.sin(2 * Math.PI * 405 * k * t) + Math.sin(2 * Math.PI * 510 * k * t)) / k * e; } }
      m = 0.85 * m + 0.15 * v; d[i] = m * 0.07 * (c ? 0.8 : 1);
    }
  };
  /** Nền rừng: gió xào xạc qua tán lá, chu kỳ 8 giây */
  const forestBedFill: Fill = (d, len, c) => {
    const r = rng(141 + c * 5); let p = 0, q = 0, u = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, w = r() * 2 - 1, g = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 8 + c * 0.9 - 0.6), 2);
      p = 0.55 * p + 0.45 * w; q = 0.9 * q + 0.1 * p; u = 0.99 * u + 0.01 * w;
      d[i] = ((p - q) * (0.08 + 0.4 * g) + u * 4 * (0.25 + 0.75 * g)) * 0.4;   // gió xào xạc nhỏ lại
    }
  };
  /** Một tràng chim rừng 2–6 tiếng ở một vị trí trái/phải (biến thể k), dài tối đa 1 giây */
  function forestBird(k: number): Fill {
    return (d, len, c) => {
      const rs = rng(911 + k * 13), base = 2200 + rs() * 2200, n = 2 + Math.floor(rs() * 5), gap = 0.09 + rs() * 0.08, pos = rs(), amp = 0.06 + rs() * 0.09, sw = 500 + rs() * 1400, kind = rs();
      for (let j = 0; j < n; j++) {
        const s0 = Math.floor(j * gap * SR), nn = Math.floor((0.05 + 0.03 * kind) * SR); let ph = 0;
        for (let i = 0; i < nn && s0 + i < len; i++) {
          const u2 = i / nn; ph += 2 * Math.PI * (base + sw * (kind < 0.5 ? u2 : 0.5 - u2) * Math.sin(Math.PI * u2)) / SR;
          d[s0 + i] += Math.sin(ph) * Math.sin(Math.PI * u2) * amp * pg(pos, c);
        }
      }
    };
  }
  /** Chim cu gáy kêu 2 lần "cúc cu", bên phải (k = 0) hoặc bên trái (k = 1); dài 1,8 giây */
  function cuckoo(k: number): Fill {
    const pos = k ? 0.3 : 0.7;
    return (d, len, c) => {
      [[783, 0], [622, 0.34], [783, 1.2], [622, 1.54]].forEach(([f0, off]) => {
        const s0 = Math.floor(off * SR), nn = Math.floor(0.22 * SR);
        for (let i = 0; i < nn && s0 + i < len; i++) { const u2 = i / nn; d[s0 + i] += Math.sin(2 * Math.PI * f0 * i / SR + 2 * Math.sin(2 * Math.PI * 6 * i / SR)) * Math.pow(Math.sin(Math.PI * u2), 0.7) * 0.06 * pg(pos, c); }
      });
    };
  }
  /** Chim gõ kiến gõ 9 nhát ở phía trái, dài 0,5 giây */
  const woodpeckerFill: Fill = (d, len, c) => {
    const rw = rng(940 + c);
    for (let k = 0; k < 9; k++) {
      const s0 = Math.floor(k / 18 * SR), nn = Math.floor(0.014 * SR);
      for (let i = 0; i < nn && s0 + i < len; i++) { const t = i / SR; d[s0 + i] += ((rw() * 2 - 1) * 0.5 + Math.sin(2 * Math.PI * 1400 * t)) * Math.exp(-t / 0.003) * 0.1 * pg(0.15, c); }
    }
  };
  /** Nền bãi biển: sóng vỗ chu kỳ 8 giây, hai tai lệch pha */
  const beachBedFill: Fill = (d, len, c) => {
    const r = rng(151 + c * 5); let p = 0, q = 0, h = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, w = r() * 2 - 1, ph = 2 * Math.PI * t / 8 + c * 0.9 - 1.2;
      const sw = Math.pow(0.5 + 0.5 * Math.sin(ph), 2.2), back = Math.pow(Math.max(0, Math.sin(ph - 1.1)), 2);
      p = 0.9 * p + 0.1 * w; q = 0.995 * q + 0.005 * w; h = 0.6 * h + 0.4 * w;
      d[i] = q * 7 * (0.3 + 0.9 * sw) + (p - q) * 0.3 * sw * sw + (h - p) * 0.18 * back;
    }
  };
  /** Hải âu kêu 3 tiếng ở một vị trí trái/phải (biến thể k), dài 0,7 giây */
  function gull(k: number): Fill {
    return (d, len, c) => {
      const rs = rng(921 + k * 13), pos = rs(), amp = 0.025 + rs() * 0.025;
      for (let j = 0; j < 3; j++) {
        const s0 = Math.floor(j * 0.22 * SR), nn = Math.floor(0.2 * SR); let ph = 0;
        for (let i = 0; i < nn && s0 + i < len; i++) {
          const u = i / nn; ph += 2 * Math.PI * (2300 - 900 * u + 80 * Math.sin(2 * Math.PI * 14 * u)) / SR;
          d[s0 + i] += (Math.sin(ph) * 0.7 + Math.sin(2 * ph) * 0.3) * Math.pow(Math.sin(Math.PI * u), 0.8) * amp * pg(pos, c);
        }
      }
    };
  }
  const glacierFill: Fill = (d, len, c) => {   // núi băng tuyết rơi: không khí lặng, gió xa trên sườn núi rất êm, tiếng "sss" tuyết rơi cực khẽ, hợp âm dịu kiểu lofi
    const r = rng(161 + c * 5); let a = 0, v = 0, s1 = 0, s2 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, w = r() * 2 - 1;
      a = 0.993 * a + 0.007 * w;                     // không khí lặng, trầm
      v = 0.9997 * v + 0.0003 * w;                   // gió xa trên sườn núi
      s1 = 0.6 * s1 + 0.4 * w; s2 = 0.97 * s2 + 0.03 * s1;   // tuyết rơi: dải nhiễu cao rất nhỏ (s1 - s2)
      const breeze = 0.6 + 0.4 * Math.sin(2 * Math.PI * t / 9 + c) * Math.sin(2 * Math.PI * t / 6 + 1);
      d[i] = a * 1.6 + v * 9 * breeze + (s1 - s2) * 0.012;
    }
    [146.833, 220, 261.611, 329.611].forEach((fr, j) => {   // hợp âm Dm9 dịu
      for (let i = 0; i < len; i++) { const t = i / SR; d[i] += Math.sin(2 * Math.PI * fr * t + c * 0.5) * 0.009 * (0.55 + 0.45 * Math.sin(2 * Math.PI * t / 6 + j)); }
    });
  };
  const hillFill: Fill = (d, len, c) => {   // biển xa lặng: sóng vỗ thưa và êm, gió nhẹ trên đồi cỏ
    const r = rng(171 + c * 5); let p = 0, q = 0, v = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR, w = r() * 2 - 1, sw = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * t / 10 + c * 0.8), 2);
      p = 0.95 * p + 0.05 * w; q = 0.997 * q + 0.003 * w; v = 0.9995 * v + 0.0005 * w;
      d[i] = q * 6 * (0.35 + 0.65 * sw) + p * 0.5 * (0.2 + 0.5 * sw) + v * 10 * (0.6 + 0.4 * Math.sin(2 * Math.PI * t / 10 + 1));
    }
  };

  return {
    rainBedFill, rainDropsFill, heavyDropsFill, stormBedFill, birdsBedFill, birdPhrase, fireBedFill, crackleFill,
    staticFill, meowFill, softPurrFill, softTickFill, clickFill, bellFill,
    cricketsFill, snowNightFill, roofBedFill, roofDropsFill, bubbleBurst, musicboxFill, fanFill, wavesFill,
    cityFill, hornFill, forestBedFill, forestBird, cuckoo, woodpeckerFill, beachBedFill, gull, glacierFill, hillFill,
  };
}
