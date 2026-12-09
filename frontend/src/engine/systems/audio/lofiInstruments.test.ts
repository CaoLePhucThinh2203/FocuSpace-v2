import { describe, expect, it } from "vitest";
import { BAR_RATIOS, HISS_SEC, VINYL_LOOPS, bass, brush, flute, glock, hat, hissLoop, kick, mtof, rhodes, roomReverb, satCurve, snare, vinylLoop, wowCurve } from "./lofiInstruments";
import { peak, rmsDb } from "./metrics";

/* Mẫu âm nhạc cụ Lo-fi (PRD v6.14): đối chiếu số đo bản ghi thật ghi ở đầu lofiInstruments.ts. */
const SR = 24000;
/** Biên độ thành phần tần số f của x trong [t0, t1) giây (DFT một bin, cửa sổ Hann). */
const amp = (x: Float32Array, f: number, t0: number, t1: number) => {
  const a = Math.floor(t0 * SR), n = Math.floor((t1 - t0) * SR); let re = 0, im = 0;
  for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), v = x[a + i] * w, p = 2 * Math.PI * f * i / SR; re += v * Math.cos(p); im -= v * Math.sin(p); }
  return Math.hypot(re, im) * 4 / n;
};
const db = (a: number, b: number) => 20 * Math.log10(a / b);
/** Năng lượng trong dải [lo, hi) Hz so với tổng (dB), tính bằng DFT bước 10 Hz trên toàn mẫu. */
const bandShare = (x: Float32Array, lo: number, hi: number, t1 = x.length / SR) => {
  let tot = 0, band = 0;
  for (let f = 20; f < SR / 2 - 100; f += f < 1000 ? 10 : 50) { const e = amp(x, f, 0, t1) ** 2 * (f < 1000 ? 10 : 50); tot += e; if (f >= lo && f < hi) band += e; }
  return 10 * Math.log10(band / tot);
};
/** Thời điểm (giây) đường bao độ to (khung 5 ms) xuống dưới đỉnh `dB`. */
const decayTo = (x: Float32Array, dB: number) => {
  const F = Math.round(0.005 * SR), e: number[] = [];
  for (let o = 0; o + F <= x.length; o += F) { let s = 0; for (let i = 0; i < F; i++) s += x[o + i] ** 2; e.push(10 * Math.log10(s / F + 1e-20)); }
  const k = e.indexOf(Math.max(...e)), j = e.findIndex((v, i) => i > k && v < e[k] + dB);
  return (j < 0 ? e.length : j) * 0.005;
};

describe("phím điện Rhodes", () => {
  it("họa âm 2, 3 mạnh dần theo độ mạnh khi đánh (tiếng gằn), họa âm tắt nhanh hơn nốt gốc", () => {
    const f = mtof(60), soft = rhodes(60, 0.2, SR), hard = rhodes(60, 0.9, SR);
    const h2s = db(amp(soft, 2 * f, 0.02, 0.22), amp(soft, f, 0.02, 0.22)), h2h = db(amp(hard, 2 * f, 0.02, 0.22), amp(hard, f, 0.02, 0.22));
    expect(h2s).toBeGreaterThan(-18); expect(h2s).toBeLessThan(-8);
    expect(h2h).toBeGreaterThan(-10); expect(h2h).toBeLessThan(-3);
    const h3h = db(amp(hard, 3 * f, 0.02, 0.22), amp(hard, f, 0.02, 0.22));
    expect(h3h).toBeGreaterThan(-20); expect(h3h).toBeLessThan(-8);
    const drop = (k: number) => db(amp(hard, k * f, 0.02, 0.22), amp(hard, k * f, 1, 1.2));
    expect(drop(2)).toBeGreaterThan(drop(1) + 3);
  });
  it("nốt trầm ngân lâu hơn nốt cao; có tiếng \"ting\" ~6,27 lần lúc gõ rồi tắt trong ~0,1 giây", () => {
    const lo = rhodes(48, 0.6, SR), hi = rhodes(76, 0.6, SR);
    expect(decayTo(lo, -20)).toBeGreaterThan(decayTo(hi, -20));
    const x = rhodes(60, 0.9, SR), ft = 6.27 * mtof(60);
    expect(db(amp(x, ft, 0, 0.04), amp(x, ft, 0.15, 0.19))).toBeGreaterThan(20);
  });
});

describe("bass, sáo, chuông nhỏ", () => {
  it("bass: nốt gốc trội, họa âm 2 kém 6–12 dB", () => {
    const x = bass(40, SR), f = mtof(40);
    const h2 = db(amp(x, 2 * f, 0.02, 0.3), amp(x, f, 0.02, 0.3));
    expect(h2).toBeGreaterThan(-12); expect(h2).toBeLessThan(-6);
  });
  it("sáo: âm giữ đều, rung ±5–20 cent khoảng 5 lần/giây sau khi vào nốt", () => {
    const x = flute(72, SR), f = mtof(72);
    expect(Math.abs(db(amp(x, f, 0.5, 1), amp(x, f, 2, 2.5)))).toBeLessThan(1.5);   // không tắt dần
    // cao độ từng khung 40 ms qua pha DFT: đo bằng tìm đỉnh quanh f
    const pitch = (t: number) => { let best = 0, bf = f; for (let c = -30; c <= 30; c += 1) { const ff = f * Math.pow(2, c / 1200), a = amp(x, ff, t, t + 0.08); if (a > best) { best = a; bf = ff; } } return 1200 * Math.log2(bf / f); };
    const cs: number[] = []; for (let t = 1; t < 2; t += 0.02) cs.push(pitch(t));
    const range = Math.max(...cs) - Math.min(...cs);
    expect(range).toBeGreaterThan(5); expect(range).toBeLessThan(40);
  });
  it("chuông nhỏ: mode thanh kim loại 1 : 2,756 : 5,404, mode cao tắt nhanh hơn", () => {
    const x = glock(84, SR), f = mtof(84);
    for (const r of BAR_RATIOS) expect(amp(x, r * f, 0.01, 0.2)).toBeGreaterThan(5 * amp(x, (r + 0.3) * f, 0.01, 0.2));
    const drop = (r: number) => db(amp(x, r * f, 0.01, 0.2), amp(x, r * f, 0.5, 0.7));
    expect(drop(BAR_RATIOS[1])).toBeGreaterThan(drop(1) + 3);
  });
});

describe("trống", () => {
  it("kick: lúc đánh 70–130 Hz, sau 80 ms 40–80 Hz; nhỏ đi 20 dB sau 0,1–0,3 giây (bài lo-fi thật)", () => {
    for (let v = 0; v < 4; v++) {
      const x = kick(v, SR), peakF = (t0: number, t1: number) => { let best = 0, bf = 0; for (let f = 30; f <= 160; f += 2) { const a = amp(x, f, t0, t1); if (a > best) { best = a; bf = f; } } return bf; };
      const early = peakF(0, 0.03), late = peakF(0.08, 0.2);
      expect(early).toBeGreaterThan(70); expect(early).toBeLessThan(130);
      expect(late).toBeGreaterThan(40); expect(late).toBeLessThan(80);
      const d = decayTo(x, -20); expect(d).toBeGreaterThan(0.1); expect(d).toBeLessThan(0.3);
    }
  });
  it("snare tối: phần lớn năng lượng dưới 3 kHz, dải 4–8 kHz kém ≥ 12 dB", () => {
    const x = snare(0, SR);
    expect(bandShare(x, 100, 3000)).toBeGreaterThan(-2);
    expect(bandShare(x, 4000, 8000)).toBeLessThan(-12);
    const d = decayTo(x, -20); expect(d).toBeGreaterThan(0.08); expect(d).toBeLessThan(0.35);
  });
  it("hi-hat: năng lượng trên 5 kHz; đóng tắt nhanh (< 60 ms), mở ngân lâu hơn (> 120 ms)", () => {
    const c = hat(false, 0, SR), o = hat(true, 0, SR);
    expect(bandShare(c, 5000, 12000)).toBeGreaterThan(-3);
    expect(decayTo(c, -20)).toBeLessThan(0.06);
    expect(decayTo(o, -20)).toBeGreaterThan(0.12);
  });
  it("mỗi lần đánh hơi khác nhau (không nghe như máy)", () => {
    const a = kick(0, SR), b = kick(1, SR); let d = 0; for (let i = 0; i < a.length; i++) d += (a[i] - b[i]) ** 2;
    expect(10 * Math.log10(d / a.length)).toBeGreaterThan(rmsDb(a) - 20);
  });
});

describe("mẫu âm sạch", () => {
  it("không vượt biên độ, bắt đầu và kết thúc ở 0 (không tiếng tách)", () => {
    const all = [rhodes(60, 1, SR), bass(36, SR), flute(79, SR), glock(88, SR), kick(0, SR), snare(0, SR), hat(true, 0, SR), hat(false, 0, SR), brush(true, 0, SR), brush(false, 0, SR), ...vinylLoop(2, SR, 1, true)];
    for (const x of all) {
      expect(peak(x)).toBeLessThan(2);
      expect(Math.abs(x[0])).toBeLessThan(0.01);
      expect(Math.abs(x[x.length - 1])).toBeLessThan(1e-3);
    }
  });
});

describe("tiếng vang phòng", () => {
  it("đuôi vang tắt 60 dB sau ~rt60 (±30 %), tối dần, hai tai khác nhau", () => {
    const n = 3 * SR, send = new Float32Array(n), L = new Float32Array(n), R = new Float32Array(n); send[0] = 1;
    roomReverb(send, L, R, SR, 1.2, 1);
    const e = (x: Float32Array, t0: number, t1: number) => { let s = 0; for (let i = Math.floor(t0 * SR); i < t1 * SR; i++) s += x[i] * x[i]; return 10 * Math.log10(s / ((t1 - t0) * SR) + 1e-30); };
    const slope = (e(L, 0.1, 0.2) - e(L, 0.5, 0.6)) / 0.4, t60 = 60 / slope;
    expect(t60).toBeGreaterThan(0.84); expect(t60).toBeLessThan(1.56);
    let s = 0, sl = 0, sr = 0; for (let i = 0; i < n; i++) { s += L[i] * R[i]; sl += L[i] ** 2; sr += R[i] ** 2; }
    expect(Math.abs(s / Math.sqrt(sl * sr))).toBeLessThan(0.5);
    expect(db(amp(L, 3000, 0.05, 0.25), amp(L, 3000, 0.45, 0.65))).toBeGreaterThan(db(amp(L, 300, 0.05, 0.25), amp(L, 300, 0.45, 0.65)));
  });
});

describe("băng từ, đĩa than", () => {
  it("băng chao: cao độ lệch 2–6 cent (độ lệch chuẩn), không quá 15 cent (bài lo-fi thật ~5 cent)", () => {
    const CR = 1000, w = wowCurve(60, CR, 3), c: number[] = [];
    for (let i = 1; i < w.length; i++) c.push(-1731 * (w[i] - w[i - 1]) * CR);
    const sd = Math.sqrt(c.reduce((a, v) => a + v * v, 0) / c.length);
    expect(sd).toBeGreaterThan(2); expect(sd).toBeLessThan(6);
    expect(Math.max(...c.map(Math.abs))).toBeLessThan(15);
    expect(Math.min(...w)).toBeGreaterThan(-0.005);   // DelayNode cần độ trễ gốc ≥ 5 ms
  });
  it("bão hoà: đối xứng, đơn điệu, tín hiệu nhỏ đi qua gần như nguyên vẹn", () => {
    const c = satCurve(1.5), n = c.length;
    for (let i = 1; i < n; i++) expect(c[i]).toBeGreaterThan(c[i - 1]);
    expect(Math.abs(c[0] + c[n - 1])).toBeLessThan(1e-6);
    const slope = (c[n / 2 + 10] - c[n / 2 - 11]) / (21 * 2 / (n - 1)); expect(slope).toBeGreaterThan(0.95); expect(slope).toBeLessThan(1.05);
  });
  it("đĩa than: tiếng lách tách nổi rõ 2–10 lần/giây (bài lo-fi thật 0,4–8), nền nhỏ; tai nghe/radio chỉ có xì băng rất nhỏ", () => {
    // ghép như lofi.ts: vòng xì băng lặp lại + từng tiếng lách tách
    const bed = (vinyl: boolean) => { const [h] = hissLoop(SR, 1, vinyl), x = new Float32Array(20 * SR); for (let i = 0; i < x.length; i++) x[i] = h[i % h.length]; return x; };
    const v = bed(true), t = bed(false);
    VINYL_LOOPS.forEach((sec, k) => { const [c] = vinylLoop(sec, SR, 1 + k, k === 0); for (let i = 0; i < v.length; i++) v[i] += c[i % c.length]; });
    expect(rmsDb(t)).toBeLessThan(-55);
    expect(rmsDb(v)).toBeLessThan(-40);
    const hp = new Float32Array(v.length); for (let i = 2; i < v.length; i++) hp[i] = v[i] - 2 * v[i - 1] + v[i - 2];
    const s = rmsDb(hp), th = Math.pow(10, s / 20) * 6; let cnt = 0, last = -1e9;
    for (let i = 0; i < hp.length; i++) if (Math.abs(hp[i]) > th && i - last > 0.01 * SR) { cnt++; last = i; }
    expect(cnt / 20).toBeGreaterThan(2); expect(cnt / 20).toBeLessThan(10);
    // vòng xì băng nối liền: bước nhảy ở chỗ nối không lớn hơn bước nhảy thường gặp
    for (const vinyl of [true, false]) for (const h of hissLoop(SR, 2, vinyl)) {
      expect(h.length).toBe(HISS_SEC * SR);
      let s = 0; for (let i = 1; i < h.length; i++) s += Math.abs(h[i] - h[i - 1]);
      expect(Math.abs(h[0] - h[h.length - 1]) / (s / h.length)).toBeLessThan(4);
    }
  });
});
