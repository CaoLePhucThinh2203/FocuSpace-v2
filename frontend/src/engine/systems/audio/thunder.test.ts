import { describe, expect, it } from "vitest";
import { profile } from "./metrics";
import { createThunder, THUNDER_SEC } from "./thunder";

/* Sấm theo mô hình vật lý (PRD v6.12): đối chiếu số đo bản ghi sấm thật (thunder.ts). */
const SR = 24000;
const T = createThunder(SR);
const render = (D: number, seed = 1) => { const s = T.strike(seed, D, 1), d = new Float32Array(THUNDER_SEC * SR); s.fill(d, d.length, 0); return { s, d }; };
const db = (x: Float32Array, from: number, to: number) => { let e = 0; for (let i = from; i < to; i++) e += x[i] * x[i]; return 10 * Math.log10(e / (to - from) + 1e-20); };

describe("thunder", () => {
  it("tiếng sấm tới sau ánh chớp đúng quãng đường / 343 m/s", () => {
    // tiếng tới từ phần kênh gần nhất (chân tia sét hoặc một nhánh chĩa về phía người nghe) nên không muộn hơn D / 343;
    // đầu bộ đệm là 50 ms trước tiếng đầu tiên: im lặng rồi mới kêu
    for (const D of [900, 2000, 4000]) for (let seed = 1; seed < 4; seed++) {
      const { s: st, d } = render(D, seed);
      expect(st.delay).toBeLessThanOrEqual(D / 343); expect(st.delay).toBeGreaterThan(0.25 * D / 343);
      expect(db(d, 0, 0.04 * SR)).toBeLessThan(db(d, 0.05 * SR, 0.55 * SR) - 30);
    }
  });

  it("ì ầm kéo dài 3–11 giây, độ to lên xuống thất thường (không đều như hàm sin)", () => {
    const { d } = render(1300), q = SR / 4, env = Array.from({ length: THUNDER_SEC * 4 }, (_, k) => db(d, k * q, (k + 1) * q));
    const top = Math.max(...env), loud = env.filter(v => v > top - 25).length / 4;
    expect(loud).toBeGreaterThan(3); expect(loud).toBeLessThan(11);
    let jumps = 0; for (let k = 1; k < 16; k++) if (Math.abs(env[k] - env[k - 1]) > 3) jumps++;
    expect(jumps).toBeGreaterThanOrEqual(2);
  });

  it("năng lượng dồn ở tiếng trầm; sét gần có nhiều tiếng cao hơn sét xa; đỉnh không vượt giới hạn", () => {
    const near = render(900, 3).d, far = render(4000, 3).d, pn = profile(near.subarray(0, 8 * SR), undefined, SR), pf = profile(far.subarray(0, 8 * SR), undefined, SR);
    expect(pn.centroid).toBeLessThan(400);
    expect(pn.bands[2000] - pn.bands[125]).toBeGreaterThan(pf.bands[2000] - pf.bands[125]);
    expect(near.reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeLessThanOrEqual(0.601);
  });

  it("ánh chớp: 1–4 lần lóe trong giây đầu, theo thứ tự", () => {
    for (let seed = 1; seed < 8; seed++) {
      const f = T.strike(seed, 1500, 1).flashes;
      expect(f.length).toBeGreaterThanOrEqual(1); expect(f.length).toBeLessThanOrEqual(4);
      f.forEach(([a, b], i) => { expect(b).toBeGreaterThan(a); if (i) expect(a).toBeGreaterThan(f[i - 1][1]); });
      expect(f[f.length - 1][1]).toBeLessThan(1);
    }
  });
});
