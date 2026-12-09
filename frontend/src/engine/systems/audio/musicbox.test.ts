import { describe, expect, it } from "vitest";
import { svf } from "./dsp";
import { profile } from "./metrics";
import { BASS, JITTER, MELODY, PHRASES, TUNE_SEC, createMusicbox, tineT60 } from "./musicbox";

/* Hộp nhạc lược thép (PRD v6.13): đối chiếu số đo bản ghi hộp nhạc gỗ thật (musicbox.ts). */
const SR = 24000;
const M = createMusicbox(SR);
/** Biên độ thành phần tần số f trong đoạn [t0, t1) giây (DFT một bin, cửa sổ Hann). */
const amp = (x: Float32Array, f: number, t0: number, t1: number) => {
  const a = Math.floor(t0 * SR), n = Math.floor((t1 - t0) * SR); let re = 0, im = 0;
  for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), v = (x[a + i] ?? 0) * w, p = 2 * Math.PI * f * i / SR; re += v * Math.cos(p); im -= v * Math.sin(p); }
  return Math.hypot(re, im) * 4 / n;
};
const db = (x: Float32Array, t0: number, t1: number) => { let e = 0; const a = Math.floor(t0 * SR), b = Math.floor(t1 * SR); for (let i = a; i < b; i++) e += x[i] * x[i]; return 10 * Math.log10(e / (b - a) + 1e-20); };
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
/** Mức (dB, so với nốt gốc) của thành phần mạnh nhất quanh r × f (±8 %). */
const partial = (x: Float32Array, f: number, r: number) => {
  let best = 0; for (let k = -16; k <= 16; k++) best = Math.max(best, amp(x, f * r * (1 + k * 0.005), 0.005, 0.105));
  return 20 * Math.log10(best / amp(x, f, 0.005, 0.105));
};

describe("hộp nhạc", () => {
  it("bài 30–40 giây dạng A – B – A': câu A là giai điệu cũ, ba câu khác nhau; bè trầm C4–A4", () => {
    expect(MELODY.slice(0, 16)).toEqual([76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 76, 72, 74, 76, 74, 72]);
    expect(MELODY.length).toBe(PHRASES * 16); expect(BASS.length).toBe(PHRASES * 4);
    expect(new Set([0, 1, 2].map(k => MELODY.slice(k * 16, k * 16 + 16).join())).size).toBe(3);
    expect(TUNE_SEC).toBeGreaterThanOrEqual(30); expect(TUNE_SEC).toBeLessThanOrEqual(40);
    expect(Math.min(...BASS)).toBe(60); expect(Math.max(...BASS)).toBeLessThanOrEqual(69);
    const notes = M.plan();
    expect(notes.filter(n => !n.bass).map(n => n.midi)).toEqual(MELODY.filter(m => m));
    expect(notes.filter(n => n.bass).map(n => n.midi)).toEqual([...BASS]);
    expect(Math.min(...notes.map(n => n.t))).toBeGreaterThan(-JITTER - 1e-9);
    expect(Math.max(...notes.map(n => n.t))).toBeLessThan(TUNE_SEC);
  });

  it("nhịp như hộp thật: mỗi nốt lệch ≤ JITTER, mỗi câu nhanh chậm khác nhau (không đều tuyệt đối)", () => {
    const notes = M.plan(), mel = notes.filter(n => !n.bass), bass = notes.filter(n => n.bass);
    // khoảng cách hai nốt giai điệu liền nhau: 1 hoặc 2 phách (có dấu nghỉ) × 0,75 giây × nhịp câu (±2 %), cộng lệch nhịp hai nốt
    mel.slice(1).forEach((n, i) => {
      const d = n.t - mel[i].t, k = Math.round(d / 0.75);
      expect([1, 2]).toContain(k);
      expect(Math.abs(d - k * 0.75)).toBeLessThanOrEqual(k * 0.75 * 0.02 + 2 * JITTER);
    });
    const len = (k: number) => bass[4 * (k + 1)].t - bass[4 * k].t;   // độ dài câu đo bằng nốt trầm đầu câu
    expect(Math.abs(len(0) - len(1))).toBeGreaterThan(0.15);
  });

  it("răng lược: nốt gốc trội, họa âm bậc 2 kém 6–16 dB, bậc 3 kém 15–30 dB, có mode uốn ~6× tắt nhanh", () => {
    for (const m of [60, 72, 81]) {
      const x = M.pluck(m, 0.2), f = hz(m);
      const h2 = partial(x, f, 2), h3 = partial(x, f, 3), bend = partial(x, f, 6);
      expect(h2).toBeLessThan(-6); expect(h2).toBeGreaterThan(-16);
      expect(h3).toBeLessThan(-15); expect(h3).toBeGreaterThan(-30);
      expect(bend).toBeLessThan(-15); expect(bend).toBeGreaterThan(-35);
      expect(amp(x, f * 6.0, 0.4, 0.5) / amp(x, f * 6.0, 0.005, 0.105)).toBeLessThan(0.05);   // mode uốn gần như hết sau 0,4 giây
    }
  });

  it("nốt 350–900 Hz ngân 3–4,5 giây, nốt cao ngắn dần (bản ghi thật: 1,4 kHz ~1,8 giây, 2 kHz ~1,1 giây)", () => {
    expect(tineT60(523)).toBeGreaterThanOrEqual(3); expect(tineT60(523)).toBeLessThanOrEqual(4.5);
    expect(tineT60(1400)).toBeGreaterThan(1.4); expect(tineT60(1400)).toBeLessThan(2.4);
    expect(tineT60(2000)).toBeGreaterThan(0.9); expect(tineT60(2000)).toBeLessThan(1.6);
    // đo trên tiếng dựng: nốt gốc C5 giảm 60 dB sau đúng T60 (±20 %)
    const x = M.pluck(72, 0.2), f = hz(72), T = tineT60(f), drop = 20 * Math.log10(amp(x, f, 0.1, 0.3) / amp(x, f, 0.1 + T / 3, 0.3 + T / 3));
    expect(drop).toBeGreaterThan(20 * 0.8); expect(drop).toBeLessThan(20 * 1.2);
  });

  it("tiếng \"tíc\" của chốt: dải trên 5 kHz lúc gảy cao hơn 60 ms sau ≥ 10 dB", () => {
    const x = M.pluck(76, 0.2), hp = svf("hp", 5000, 0.7, SR), h = x.map(v => hp(v));
    expect(db(h, 0, 0.008) - db(h, 0.06, 0.08)).toBeGreaterThan(10);
  });

  it("cả bản nhạc: mỗi nốt một tiếng nổi rõ trên 2 kHz, độ to theo khung 2 giây lệch vừa phải (bản thật: ~3 tiếng/giây, 1,3 dB)", () => {
    const len = TUNE_SEC * SR, L = new Float32Array(len), R = new Float32Array(len);
    M.fill(L, len, 0); M.fill(R, len, 1);
    const p = profile(L, R, SR), notesPerSec = M.plan().length / TUNE_SEC;
    expect(p.onsets10).toBeGreaterThan(0.8 * notesPerSec); expect(p.onsets10).toBeLessThan(2.5 * notesPerSec);
    expect(p.env2s).toBeGreaterThan(0.5); expect(p.env2s).toBeLessThan(2.5);
  });

  it("bộ giảm âm: gảy lại răng đang ngân thì tiếng cũ tắt trong 20 ms", () => {
    const cut = Math.floor(0.5 * SR), x = M.pluck(76, 0.2, cut);
    expect(x.length).toBeLessThanOrEqual(cut + Math.ceil(0.02 * SR));
    expect(Math.abs(x[x.length - 1])).toBeLessThan(1e-4);
  });
});
