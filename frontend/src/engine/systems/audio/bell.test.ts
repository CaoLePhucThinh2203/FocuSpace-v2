import { describe, expect, it } from "vitest";
import { renderOnce } from "./bed";
import { BELL_SEC, BOWL_F, BOWL_MODES, STRIKES, createBell } from "./bell";
import { peak, rmsDb, spectralCentroid } from "./metrics";

/* Chuông xoay báo hết giai đoạn Pomodoro (PRD v6.13): đối chiếu số đo bản ghi chuông xoay thật (bell.ts). */
const SR = 24000;
const [X] = renderOnce(BELL_SEC, createBell(SR).fill, SR, 1);
/** Biên độ thành phần tần số f trong đoạn [t0, t1) giây (DFT một bin, cửa sổ Hann). */
const amp = (f: number, t0: number, t1: number) => {
  const a = Math.floor(t0 * SR), n = Math.floor((t1 - t0) * SR); let re = 0, im = 0;
  for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), v = X[a + i] * w, p = 2 * Math.PI * f * i / SR; re += v * Math.cos(p); im -= v * Math.sin(p); }
  return Math.hypot(re, im) * 4 / n;
};
/** Chuông cũ: độ to 1,5 giây đầu (dB) — đo một lần trước khi thay. Chuông mới không được to/nhỏ hơn quá 1,5 dB. */
const OLD_DB_1S5 = -19.6;

describe("chuông xoay", () => {
  it("tỉ lệ các mode nằm trong khoảng đo được trên chuông xoay thật", () => {
    const real: [number, number][] = [[1, 1], [2.74, 2.86], [5.1, 5.4], [7.9, 8.5], [11.2, 11.9], [14.9, 15.7]];
    BOWL_MODES.forEach((m, k) => { expect(m.ratio).toBeGreaterThanOrEqual(real[k][0]); expect(m.ratio).toBeLessThanOrEqual(real[k][1]); });
    expect(BOWL_F).toBeGreaterThan(300); expect(BOWL_F).toBeLessThan(700);   // chuông nhỏ 4–5 inch
    // trên tiếng dựng: năng lượng đúng ở các mode, không ở giữa hai mode
    for (const m of BOWL_MODES.slice(0, 4)) expect(amp(BOWL_F * m.ratio, 0.05, 0.85)).toBeGreaterThan(20 * amp(BOWL_F * (m.ratio + 0.4), 0.05, 0.85));
  });

  it("mode càng cao tắt càng nhanh: tiếng cao giảm nhanh hơn tiếng gốc", () => {
    // cửa sổ 2 giây đủ dài để tách hai tần số của cặp (lệch ≥ 1 Hz): đo thành phần chính f − beat/2
    const drop = (f: number) => 20 * Math.log10(amp(f, 0.9, 2.9) / amp(f, 2.9, 4.9));
    const d = BOWL_MODES.slice(0, 4).map(m => drop(BOWL_F * m.ratio - m.beat / 2));
    for (let k = 1; k < d.length; k++) expect(d[k]).toBeGreaterThan(d[k - 1]);
    expect(d[0]).toBeLessThan(6);   // nốt gốc ngân rất lâu: 2 giây giảm < 6 dB (T60 > 20 giây)
  });

  it("rung rinh: độ to nốt gốc lên xuống 2–8 dB, khoảng 1 lần/giây (cặp tần số lệch nhau)", () => {
    const H = 0.05, e: number[] = []; for (let t = 1.5; t < 4.5; t += H) e.push(20 * Math.log10(amp(BOWL_F, t, t + 0.3)));
    const n = e.length, slope = (e[n - 1] - e[0]) / (n - 1), d = e.map((v, i) => v - slope * i), mean = d.reduce((a, b) => a + b, 0) / n, res = d.map(v => v - mean);
    const depth = Math.max(...res) - Math.min(...res);
    expect(depth).toBeGreaterThan(2); expect(depth).toBeLessThan(8);
    let cross = 0; for (let i = 1; i < n; i++) if (res[i] > 0 !== res[i - 1] > 0) cross++;
    const hzBeat = cross / 2 / (n * H);
    expect(hzBeat).toBeGreaterThan(0.6); expect(hzBeat).toBeLessThan(2);
  });

  it("tiếng gõ: lên đỉnh trong < 3 ms; lúc gõ sáng, vài giây sau chỉ còn tiếng ấm (trọng tâm phổ giảm)", () => {
    let pk = 0, at = 0; for (let i = 0; i < 0.05 * SR; i++) if (Math.abs(X[i]) > pk) { pk = Math.abs(X[i]); at = i; }
    let first = 0; while (Math.abs(X[first]) < 0.7 * pk) first++;
    expect(first / SR).toBeLessThan(0.003); expect(at / SR).toBeLessThan(0.02);
    const early = spectralCentroid(X.slice(0, Math.floor(0.2 * SR)), SR), late = spectralCentroid(X.slice(Math.floor(2.5 * SR), Math.floor(3.5 * SR)), SR);
    expect(early).toBeGreaterThan(1.3 * late);
  });

  it("hai tiếng gõ; độ to như chuông cũ (±1,5 dB); không vượt biên; cuối bộ đệm tắt hẳn", () => {
    expect(STRIKES.length).toBe(2);
    expect(Math.abs(rmsDb(X.slice(0, Math.floor(1.5 * SR))) - OLD_DB_1S5)).toBeLessThan(1.5);
    expect(peak(X)).toBeLessThan(1);
    expect(Math.abs(X[X.length - 1])).toBeLessThan(1e-4);
  });
});
