/**
 * Chim theo đặc điểm đo từ bản ghi thật (GĐ2 âm thật, PRD v6.12) — thay các tiếng "bíp" sin quét đều của bản cũ.
 *
 * Đối chiếu bản ghi xeno-canto trên Wikimedia Commons (chỉ đo, không chép vào repo) và tài liệu tập tính chim:
 * - chim hót (sáo đen, oanh châu Âu): mỗi bài 1–2,2 giây gồm 4–13 âm tiết, 3–7 giây một bài; âm tiết 20–170 ms (giữa ~50 ms),
 *   cao 1,2–4,2 kHz (oanh tới 7 kHz), quét lên/xuống tới 1,6 kHz, cách nhau 10–50 ms; mỗi loài một bộ âm tiết riêng và hay lặp lại mô-típ;
 *   tiếng gần như một sóng sin (họa âm bậc 2 kém 20–35 dB), chim sẻ thì "chíp" khàn hơn;
 * - cu cu (Cuculus canorus, 2 cá thể): tiếng "cúc" 0,1 giây vút 560 → 820 Hz, nhỏ hơn 6 dB; tiếng "cu" bắt đầu sau 0,3 giây,
 *   dài 0,2–0,25 giây, đứng ~520–540 Hz, rất trong (họa âm kém 35 dB); lặp mỗi ~1,55 giây; mỗi con một cao độ (470–610 Hz);
 * - gõ kiến lớn (Dendrocopos major, tài liệu): một hồi 10–16 nhát trong 0,4–0,8 giây, ~20 nhát/giây, nhanh dần, nhỏ dần ở cuối;
 *   tiếng "cốc" là cành cây khô rung vài mode 0,6–2 kHz; vài chục giây mới gõ một hồi;
 * - hải âu (Larus argentatus): nốt gốc 1,15–1,6 kHz, họa âm bậc 2–3 chỉ kém 5–15 dB (tiếng khàn, "the thé"), cao độ lên rồi xuống,
 *   nốt 0,1–0,5 giây; một tràng 3–8 tiếng, mấy tiếng đầu ngắn.
 * Chim ở xa nghe nhỏ hơn (1/khoảng cách) và đục hơn (không khí, lá cây hút tiếng cao); trong rừng có tiếng vọng từ thân cây.
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addBurst, addMode, filterInPlace, panGain, svf } from "./dsp";

type Shape = "up" | "down" | "arch" | "dip" | "flat" | "buzz";
/** Một âm tiết: dài dur giây, cao độ f0 → f1 theo shape, họa âm bậc 2 tỉ lệ h2. */
interface Syl { dur: number; f0: number; f1: number; shape: Shape; h2: number }

export function createBirds(SR: number) {
  const logU = (r: () => number, a: number, b: number) => a * Math.pow(b / a, r());

  /** Cao độ tại x ∈ [0, 1] của âm tiết. */
  function pitch(s: Syl, x: number): number {
    switch (s.shape) {
      case "up": case "down": return s.f0 + (s.f1 - s.f0) * x;
      case "arch": return s.f0 + (s.f1 - s.f0) * Math.sin(Math.PI * x);
      case "dip": return s.f1 + (s.f0 - s.f1) * Math.abs(2 * x - 1);
      case "buzz": return s.f0 + (s.f1 - s.f0) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 110 * x * s.dur));
      default: return s.f0 * (1 + 0.02 * x);
    }
  }

  /** Ghi một âm tiết vào d từ mẫu at, độ to amp: lên nhanh (~20% thời gian), tắt mềm. */
  function addSyl(d: Float32Array, at: number, s: Syl, amp: number): void {
    const n = Math.min(Math.floor(s.dur * SR), d.length - at);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n, e = x < 0.2 ? Math.sin(Math.PI / 2 * x / 0.2) : Math.cos(Math.PI / 2 * (x - 0.2) / 0.8);
      ph += 2 * Math.PI * pitch(s, x) / SR;
      d[at + i] += (Math.sin(ph) + s.h2 * Math.sin(2 * ph)) * e * e * amp;
    }
  }

  /** Bộ âm tiết của một loài (5 kiểu chim hót chung chung, không theo loài cụ thể), mỗi cá thể lệch cao độ một chút. */
  function repertoire(species: number, r: () => number): { syls: Syl[]; song: (r: () => number) => number[]; gap: [number, number] } {
    const syl = (dur: [number, number], f: [number, number], sweep: [number, number], shapes: Shape[], h2: number): Syl => {
      const f0 = logU(r, f[0], f[1]), sw = logU(r, sweep[0], sweep[1]), shape = shapes[Math.floor(r() * shapes.length)];
      return { dur: dur[0] + r() * (dur[1] - dur[0]), f0, f1: shape === "down" ? f0 - sw : f0 + sw, shape, h2 };
    };
    switch (species) {
      case 0: {   // chim hót cao, nhanh, đổi âm liên tục (kiểu oanh): 3–7 kHz, 20–80 ms
        const syls = Array.from({ length: 8 }, () => syl([0.02, 0.08], [3000, 6500], [200, 1600], ["up", "down", "arch", "dip", "flat"], 0.03));
        return { syls, gap: [0.01, 0.04], song: rr => Array.from({ length: 8 + Math.floor(rr() * 7) }, () => Math.floor(rr() * 8)) };
      }
      case 1: {   // chim hót trầm, ngân như sáo (kiểu sáo đen): 3–5 âm tiết 1,5–3 kHz dài, rồi tràng líu lo cao ngắn
        const low = Array.from({ length: 5 }, () => syl([0.08, 0.22], [1500, 3000], [150, 700], ["arch", "down", "dip"], 0.05));
        const high = Array.from({ length: 4 }, () => syl([0.02, 0.05], [3500, 6000], [300, 1200], ["up", "down"], 0.03));
        return { syls: [...low, ...high], gap: [0.02, 0.06], song: rr => [...Array.from({ length: 3 + Math.floor(rr() * 3) }, () => Math.floor(rr() * 5)), ...Array.from({ length: 2 + Math.floor(rr() * 4) }, () => 5 + Math.floor(rr() * 4))] };
      }
      case 2: {   // hai nốt lặp lại 3–6 lần (kiểu bạc má "ti-chu ti-chu"): 4–6 kHz rồi 2,8–3,5 kHz
        const a = syl([0.05, 0.09], [4000, 6000], [100, 400], ["down", "flat"], 0.04), b = syl([0.06, 0.1], [2800, 3500], [50, 300], ["flat", "arch"], 0.04);
        return { syls: [a, b], gap: [0.03, 0.06], song: rr => Array.from({ length: 3 + Math.floor(rr() * 4) }, () => [0, 1]).flat() };
      }
      case 3: {   // tràng láy: 10–25 nốt giống nhau ~18 nốt/giây, thấp dần, kết bằng một nốt khác (kiểu chim sẻ đồng, chích chòe)
        const t = syl([0.025, 0.04], [3500, 5500], [400, 1200], ["down"], 0.03), end = syl([0.08, 0.15], [2500, 4000], [500, 1500], ["arch", "up"], 0.03);
        return { syls: [t, end], gap: [0.02, 0.03], song: rr => [...Array.from({ length: 10 + Math.floor(rr() * 16) }, () => 0), 1] };
      }
      default: {  // tiếng "chíp" khàn, ngắn (kiểu chim sẻ nhà): 1–4 tiếng 2,5–5 kHz, họa âm bậc 2 rõ
        const syls = Array.from({ length: 3 }, () => syl([0.04, 0.08], [2500, 4500], [300, 1200], ["arch", "dip", "down"], 0.3));
        return { syls, gap: [0.08, 0.2], song: rr => Array.from({ length: 1 + Math.floor(rr() * 4) }, () => Math.floor(rr() * 3)) };
      }
    }
  }

  /**
   * Tiếng vọng trong rừng: các bản trễ 20–400 ms, nhỏ dần (tắt ~0,6 s), đục dần, mỗi tai một khác.
   * `amount` 0 = không vọng (ngoài trời trống, ngoài cửa sổ), 1 = rừng rậm. Chỉ xử lý tới mẫu `end` (+ đuôi vọng).
   */
  function echo(d: Float32Array, src: Float32Array, amount: number, c: number, seed: number, end: number): void {
    const r = rng(seed * 31 + c * 7);
    for (let k = 0; k < 10; k++) {
      const dl = Math.floor(logU(r, 0.02, 0.4) * SR), g = amount * 0.35 * Math.exp(-dl / SR / 0.15) * (r() < 0.5 ? -1 : 1);
      for (let i = dl, e = Math.min(d.length, end + dl); i < e; i++) d[i] += src[i - dl] * g;
    }
  }

  /** Lọc đục theo khoảng cách r mét (không khí + lá cây hút tiếng cao). */
  const distanceLp = (rM: number) => Math.min(SR * 0.45, 14000 * Math.pow(10 / rM, 0.6));

  /**
   * Đặt tiếng chim (dựng khô một lần bằng `build`, trả về mẫu cuối có tiếng) ở khoảng cách dist mét, vị trí pan, độ vọng forest;
   * hai tai dùng chung tiếng khô, chỉ khác độ lợi và tiếng vọng.
   */
  function place(build: (t: Float32Array) => number, dist: number, pan: number, forest: number, seed: number): Fill {
    let dry: Float32Array | null = null, wet: Float32Array | null = null, end = 0;
    return (d, len, c) => {
      if (!dry || dry.length !== len) {
        dry = new Float32Array(len); end = Math.min(len, build(dry) + Math.floor(0.01 * SR));
        filterInPlace(dry, "lp", distanceLp(dist), 0.6, SR);
        if (forest > 0) { wet = Float32Array.from(dry); filterInPlace(wet, "lp", 3000, 0.6, SR); }
      }
      const g = panGain(pan, c), t = wet ? Float32Array.from(dry) : dry;
      if (wet) echo(t, wet, forest, c, seed, end);
      for (let i = 0; i < len; i++) d[i] += t[i] * g;
    };
  }

  /**
   * Tiếng lẻ: một bài hót của chim thứ k (loài k % 5), ở khoảng cách rMin…rMax mét, vị trí trái–phải ngẫu nhiên;
   * `forest` 0…1: độ vọng của rừng. Độ to đã gồm 1/khoảng cách (chim 10 m có amp = gain).
   */
  function song(k: number, gain: number, rMin: number, rMax: number, forest: number): Fill {
    const r = rng(1201 + k * 37), rep = repertoire(k % 5, r), seq = rep.song(r), dist = rMin + (rMax - rMin) * r(), pan = 0.1 + 0.8 * r();
    return place(t => {
      let at = Math.floor(0.01 * SR), end = 0;
      for (const i of seq) {
        const s = rep.syls[i]; if (at >= t.length) break;
        addSyl(t, at, s, (0.75 + 0.25 * r()) * gain * 10 / dist);
        end = at + Math.floor(s.dur * SR);
        at += Math.floor((s.dur + rep.gap[0] + r() * (rep.gap[1] - rep.gap[0])) * SR);
      }
      return end;
    }, dist, pan, forest, k);
  }

  /** Tiếng lẻ: một tràng 3–7 lần "cúc cu" của chim cu thứ k (cao độ riêng mỗi con), ở xa 60–120 m trong rừng. */
  function cuckoo(k: number, gain: number): Fill {
    const r = rng(1501 + k * 53), m = 0.9 + 0.25 * r(), calls = 3 + Math.floor(r() * 5), period = 1.45 + 0.2 * r(), dist = 60 + 60 * r(), pan = 0.15 + 0.7 * r();
    return place(t => {
      let end = 0;
      for (let j = 0; j < calls; j++) {
        const at = Math.floor((0.02 + j * period) * SR), dur = 0.21 + 0.04 * r(); if (at >= t.length) break;
        addSyl(t, at, { dur: 0.1, f0: 560 * m, f1: 820 * m, shape: "up", h2: 0.02 }, 0.5 * gain * 10 / dist);
        addSyl(t, at + Math.floor(0.3 * SR), { dur, f0: 525 * m, f1: 540 * m, shape: "up", h2: 0.02 }, gain * 10 / dist);
        end = at + Math.floor((0.3 + dur) * SR);
      }
      return end;
    }, dist, pan, 1, 500 + k);
  }

  /** Tiếng lẻ: một hồi gõ của chim gõ kiến thứ k: 10–16 nhát, ~20 nhát/giây nhanh dần, nhỏ dần ở cuối; cành khô rung 2–3 mode riêng mỗi cây. */
  function woodpecker(k: number, gain: number): Fill {
    const r = rng(1701 + k * 29), n = 10 + Math.floor(r() * 7), modes = [logU(r, 600, 1000), logU(r, 1100, 1600), logU(r, 1700, 2400)], dist = 25 + 35 * r(), pan = 0.1 + 0.8 * r();
    return place(t => {
      let at = 0.01;
      for (let j = 0; j < n; j++) {
        const x = j / (n - 1), a = gain * 10 / dist * Math.min(1, 0.5 + j * 0.25) * (x > 0.6 ? 1 - (x - 0.6) * 1.5 : 1) * (0.85 + 0.15 * r());
        const s = Math.floor(at * SR);
        addBurst(t, s, r, svf("bp", 2500, 0.7, SR), a * 0.6, 0.0001, 0.0006, 0.004, SR);    // mỏ chạm gỗ: "tách" ngắn
        modes.forEach((f, m) => addMode(t, s, f * (1 + 0.01 * (r() - 0.5)), a * [0.5, 0.3, 0.2][m], 0.012 - m * 0.003, SR));
        at += 0.055 - 0.018 * x;   // 55 ms → 37 ms giữa hai nhát
      }
      return Math.floor((at + 0.08) * SR);
    }, dist, pan, 1, 700 + k);
  }

  /** Tiếng lẻ: một tràng 3–8 tiếng kêu của hải âu thứ k, ở xa 30–120 m trên bãi biển (không vọng). */
  function gull(k: number, gain: number): Fill {
    const r = rng(1901 + k * 41), F = 1150 + 450 * r(), n = 3 + Math.floor(r() * 6), dist = 30 + 90 * r(), pan = 0.1 + 0.8 * r(), H = [1, 0.4, 0.3, 0.08, 0.03];
    return place(t => {
      let at = 0.01, end = 0;
      for (let j = 0; j < n; j++) {
        const short = j < 1 + Math.floor(r() * 2), dur = short ? 0.08 + 0.06 * r() : 0.22 + 0.22 * r(), s = Math.floor(at * SR), N = Math.min(Math.floor(dur * SR), t.length - s);
        const amp = gain * 10 / dist * (short ? 0.6 : 1) * (0.8 + 0.2 * r()), fpk = F * (1.1 + 0.1 * r());
        let ph = 0, rough = 0;
        for (let i = 0; i < N; i++) {
          const x = i / N, f = x < 0.25 ? F * 0.85 + (fpk - F * 0.85) * x / 0.25 : fpk + (F * 0.9 - fpk) * (x - 0.25) / 0.75;
          const e = Math.min(1, x / 0.06) * Math.min(1, (1 - x) / 0.2);
          ph += 2 * Math.PI * f / SR; rough = 0.9 * rough + 0.1 * (r() * 2 - 1);   // giọng khàn: biên độ rung nhanh, ngẫu nhiên
          const s1 = Math.sin(ph), c2 = 2 * Math.cos(ph);                         // họa âm sin((h+1)·ph) theo truy hồi Chebyshev
          let a = 0, b = s1, v = 0;
          for (let h = 0; h < H.length; h++) { v += H[h] * b; const nb = c2 * b - a; a = b; b = nb; }
          t[s + i] += v * e * (1 + 2.5 * rough) * amp;
        }
        end = s + N; at += dur + (short ? 0.12 : 0.15) + 0.15 * r();
      }
      return end;
    }, dist, pan, 0, 900 + k);
  }

  return { song, cuckoo, woodpecker, gull };
}
