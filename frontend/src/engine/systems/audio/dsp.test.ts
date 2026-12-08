import { describe, expect, it } from "vitest";
import { rng } from "../../core/pixel";
import { addBubble, addBurst, addImpact, addMode, bubbleDamping, bubbleFreq, diskRadius, panGain, slowNoise, svf } from "./dsp";
import { profile, rmsDb } from "./metrics";

const SR = 48000;
const sine = (f: number, n = SR) => Float32Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * f * i / SR));
const filtered = (x: Float32Array, p: (v: number) => number) => x.map(v => p(v));
/** Độ lợi (dB) của bộ lọc ở tần số f, bỏ 0,2 giây đầu (bộ lọc chưa ổn định). */
const gainDb = (type: "lp" | "bp" | "hp", fc: number, q: number, f: number) => {
  const y = filtered(sine(f), svf(type, fc, q, SR)).subarray(SR / 5);
  return rmsDb(y) - rmsDb(sine(f).subarray(SR / 5));
};

describe("dsp — khối dựng âm (GĐ2, PRD v6.12)", () => {
  it("svf: thông thấp giữ tần số thấp, cắt tần số cao; thông cao ngược lại; −3 dB ở tần số cắt", () => {
    expect(gainDb("lp", 1000, 0.707, 100)).toBeCloseTo(0, 0);
    expect(gainDb("lp", 1000, 0.707, 8000)).toBeLessThan(-30);
    expect(gainDb("lp", 1000, 0.707, 1000)).toBeCloseTo(-3, 0);
    expect(gainDb("hp", 1000, 0.707, 8000)).toBeCloseTo(0, 0);
    expect(gainDb("hp", 1000, 0.707, 100)).toBeLessThan(-30);
  });
  it("svf: thông dải đạt đỉnh ở tâm, Q cao thì hẹp hơn", () => {
    expect(gainDb("bp", 2000, 4, 2000)).toBeGreaterThan(gainDb("bp", 2000, 4, 1500));
    expect(gainDb("bp", 2000, 8, 1500)).toBeLessThan(gainDb("bp", 2000, 1, 1500));
  });
  it("slowNoise: trong [−1, 1], tuần hoàn (mẫu cuối nối liền mẫu đầu), biến đổi chậm", () => {
    const x = slowNoise(rng(3), SR * 4, SR / 2);
    expect(x.reduce((m, v) => Math.max(m, v), -9)).toBeLessThanOrEqual(1);
    expect(x.reduce((m, v) => Math.min(m, v), 9)).toBeGreaterThanOrEqual(-1);
    let maxStep = 0; for (let i = 1; i < x.length; i++) maxStep = Math.max(maxStep, Math.abs(x[i] - x[i - 1]));
    expect(Math.abs(x[0] - x[x.length - 1])).toBeLessThanOrEqual(maxStep * 1.01);
    expect(maxStep).toBeLessThan(0.001);
  });
  it("panGain: tổng công suất hai tai không đổi; giữa = mỗi tai 1", () => {
    for (const p of [0, 0.2, 0.5, 0.9, 1]) expect(panGain(p, 0) ** 2 + panGain(p, 1) ** 2).toBeCloseTo(2, 6);
    expect(panGain(0.5, 0)).toBeCloseTo(1, 6);
    expect(panGain(0, 1)).toBeCloseTo(0, 6);
  });
  it("diskRadius: nằm trong vành, nửa số nguồn ở xa hơn trung bình bình phương", () => {
    expect(diskRadius(0, 2, 10)).toBe(2);
    expect(diskRadius(0.999999, 2, 10)).toBeCloseTo(10, 3);
    expect(diskRadius(0.5, 0, 10)).toBeCloseTo(Math.sqrt(50), 6);   // diện tích chia đôi
  });
  it("addImpact: xung rất ngắn (≤ 4 chu kỳ), năng lượng quanh tần số f", () => {
    const d = new Float32Array(SR); addImpact(d, 100, 3000, 1, SR);
    let last = 0; for (let i = 0; i < d.length; i++) if (d[i] !== 0) last = i;
    expect(last - 100).toBeLessThanOrEqual(Math.ceil(4 / 3000 * SR));
    const p = profile(d.subarray(0, 4096 * 2), undefined, SR);
    expect(p.bands[2000] > p.bands[250] && p.bands[4000] > p.bands[16000]).toBe(true);
  });
  it("bọt khí: bọt 1 mm kêu ~3 kHz, tắt trong vài ms; bọt to hơn trầm hơn, ngân lâu hơn", () => {
    expect(bubbleFreq(0.001)).toBeCloseTo(3000, 0);
    expect(1 / bubbleDamping(0.001)).toBeGreaterThan(0.002);
    expect(1 / bubbleDamping(0.001)).toBeLessThan(0.005);
    expect(bubbleDamping(0.003)).toBeLessThan(bubbleDamping(0.001));
    const d = new Float32Array(SR / 10); addBubble(d, 0, 0.001, 1, SR);
    let zc = 0; for (let i = 1; i < 240; i++) if (d[i - 1] < 0 && d[i] >= 0) zc++;   // 5 ms đầu
    expect(zc / 0.005).toBeGreaterThan(2700);
    expect(zc / 0.005).toBeLessThan(3600);   // cao độ trượt lên ≤ 10%
    expect(Math.abs(d[d.length - 1])).toBeLessThan(1e-3);
  });
  it("addMode: dao động tắt dần đúng hằng số thời gian", () => {
    const tau = 0.02, d = new Float32Array(SR / 2); addMode(d, 0, 1000, 1, tau, SR);
    const env = (t: number) => { let m = 0; const s = Math.floor(t * SR); for (let i = s; i < s + 48; i++) m = Math.max(m, Math.abs(d[i])); return m; };
    expect(env(tau + 0.01) / env(0.01)).toBeCloseTo(Math.exp(-1), 1);
  });
  it("addBurst: nhiễu ngắn, không vượt biên độ, hết sau dur", () => {
    const d = new Float32Array(SR / 10); addBurst(d, 10, rng(1), (x) => x, 0.5, 0.001, 0.005, 0.03, SR);
    expect(d.reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeLessThanOrEqual(0.5);
    expect(d[10 + Math.floor(0.03 * SR) + 5]).toBe(0);
  });
});
