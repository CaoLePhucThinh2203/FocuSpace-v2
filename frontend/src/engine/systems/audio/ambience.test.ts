import { describe, expect, it } from "vitest";
import { rng } from "../../core/pixel";
import { ambience } from "./ambience";
import { mixBed, nextGap, planEvents, planSwell, renderLoop, type BedSpec } from "./bed";
import { peak, profile, repetition, rmsDb, seamJump, type Profile } from "./metrics";
import { createSynth } from "./synth";

/* Âm nền GĐ1 chống lặp (PRD v6.11). Đo ở 24 kHz cho nhanh; các công thức không đổi theo tần số lấy mẫu nên số đo gần như ở 48 kHz. */
const SR = 24000;
const A = ambience(createSynth(SR));
const ALL: Record<string, BedSpec> = { ...A.beds, ...A.scenes };
/** Độ to (dB, trung bình hai kênh, 60 giây) của bộ đệm cũ trước GĐ1 — đo một lần bằng trang /dev/audio. GĐ1 không được làm to/nhỏ đi. */
const BEFORE_DB: Record<string, number> = {
  clear: -31.5, rain: -21.9, storm: -16.4, fire: -20.7, tv: -20.0, cat: -19.7, stars: -39.0, wind: -22.3, roof: -13.5, bubble: -29.8,
  musicbox: -20.4, fan: -14.2, sunset: -15.8, city: -14.3, forest: -25.4, beach: -16.2, glacier: -21.8, hill: -17.0,
};
const avgDb = (chs: Float32Array[]) => 10 * Math.log10(chs.reduce((s, x) => s + Math.pow(10, rmsDb(x) / 10), 0) / chs.length);

describe("ambience — âm nền nhiều lớp (PRD v6.11)", () => {
  it("có đủ âm nền của ba phòng như trước", () => {
    expect(Object.keys(ALL).sort()).toEqual(Object.keys(BEFORE_DB).sort());
  });

  it.each(Object.keys(BEFORE_DB))("%s: độ to lệch không quá 1,5 dB so với trước, không có đỉnh vượt 1,2", k => {
    const x = mixBed(ALL[k], SR, 60, rng(1));
    expect(Math.abs(avgDb(x) - BEFORE_DB[k])).toBeLessThan(1.5);
    expect(Math.max(...x.map(peak))).toBeLessThan(1.2);
  });

  it.each(Object.keys(BEFORE_DB))("%s: mọi vòng lặp nối liền, không tiếng \"tách\" ở chỗ nối", k => {
    for (const loop of ALL[k].loops) for (const ch of renderLoop(loop, SR)) expect(seamJump(ch)).toBeLessThan(3);
  });

  it.each(["clear", "bubble", "forest", "beach"])("%s: tiếng lẻ (chim, bọt, hải âu…) không lặp lại theo chu kỳ", k => {
    const eventsOnly: BedSpec = { loops: [], events: ALL[k].events };
    expect(ALL[k].events?.length).toBeGreaterThan(0);
    expect(repetition(mixBed(eventsOnly, SR, 60, rng(3))[0], SR).score).toBeLessThan(0.5);
  });

  it("cùng âm dựng hai lần cho cùng kết quả (hạt ngẫu nhiên cố định)", () => {
    const a = renderLoop(A.beds.rain.loops[1], SR), b = renderLoop(A.beds.rain.loops[1], SR);
    expect(a[0]).toEqual(b[0]); expect(a[1]).toEqual(b[1]);
    expect(a[0]).not.toEqual(a[1]);   // hai tai khác nhau (âm rộng, không dồn giữa đầu)
  });

  it("giông: sấm phát ngẫu nhiên, ánh chớp lóe trước tiếng sấm (PRD v6.12)", () => {
    const thunder = A.beds.storm.events!.find(p => p.mono)!;
    expect(thunder.variants.length).toBeGreaterThanOrEqual(4);
    thunder.variants.forEach((_, v) => {
      const delay = thunder.delay![v], marks = thunder.marks![v];
      expect(delay).toBeGreaterThan(2); expect(delay).toBeLessThan(13);   // tia sét cách 0,9–4,2 km: tiếng tới sau 2,5–12 giây
      expect(marks.length).toBeGreaterThanOrEqual(1);
      marks.forEach(([a, b]) => { expect(a).toBeGreaterThanOrEqual(0); expect(b).toBeGreaterThan(a); expect(b).toBeLessThan(delay); });
    });
  });
});

/* GĐ2 âm thật (PRD v6.12): số đo của âm nằm trong khoảng đo được trên bản ghi thật (Wikimedia Commons). */
type Range = Partial<Record<"centroid" | "onsets6" | "onsets10" | "env2s" | "corrLR", [number, number]>>;
const REAL: Record<string, Range> = {
  rain: { centroid: [1500, 3000], onsets6: [1, 20], onsets10: [0.3, 10], env2s: [0.4, 2], corrLR: [0.1, 0.97] },
  storm: { centroid: [600, 2200], onsets6: [1, 20], env2s: [0.5, 4], corrLR: [0.1, 0.97] },
  roof: { centroid: [1300, 2200], onsets6: [0.4, 5], env2s: [0.3, 2], corrLR: [0.2, 0.8] },   // mưa trên mái ngói thu từ gác: trọng tâm ~1,7 kHz, tương quan 0,47
  fire: { centroid: [900, 4500], onsets6: [8, 25], onsets10: [2, 10], env2s: [0.3, 2.5], corrLR: [0.5, 1] },   // lửa trại, lò sưởi thật: 15–20 / 3,6–7,5 tiếng tách mỗi giây
  sunset: { centroid: [850, 1400], env2s: [1, 5], corrLR: [0.1, 0.8] },   // sóng biển thật: trọng tâm 850–1400 Hz, lên xuống theo con sóng, tương quan 0,1–0,6
  beach: { centroid: [500, 1800], env2s: [1, 5], corrLR: [0.1, 0.8] },
  forest: { centroid: [2500, 4500], onsets6: [0, 3], env2s: [1.5, 4] },   // gió qua rừng thật: tiếng lá trội, trọng tâm ~3,4 kHz, lên xuống theo cơn (env2s 2,6), gần như không tiếng gõ
  glacier: { centroid: [300, 900], env2s: [0.8, 4], corrLR: [0, 0.5] },   // gió nơi trống trải (Abisko): trọng tâm ~460 Hz, tương quan hai tai ~0,2
};
describe("âm thật — số đo khớp bản ghi thật (PRD v6.12)", () => {
  it.each(Object.keys(REAL))("%s", k => {
    const [L, R] = mixBed(ALL[k], SR, 40, rng(2)), p: Profile = profile(L, R, SR);
    for (const [m, [lo, hi]] of Object.entries(REAL[k]) as [keyof Range, [number, number]][]) {
      expect(p[m], m).toBeGreaterThanOrEqual(lo); expect(p[m], m).toBeLessThanOrEqual(hi);
    }
    // nền (mưa, gió…) không lặp lộ; tiếng sấm (mono, vài giây mỗi tiếng) không tính
    const bed: BedSpec = { ...ALL[k], events: ALL[k].events?.filter(p => !p.mono) };
    expect(repetition(mixBed(bed, SR, 40, rng(2))[0], SR).score).toBeLessThan(0.5);
  });
});

/** Độ lên xuống theo con sóng (dB): mức to (90 %) trừ mức nhỏ (10 %) của độ to theo khung 0,5 giây. */
function waveSwing(x: Float32Array, SR: number): number {
  const f = SR / 2, lv: number[] = [];
  for (let i = 0; i + f <= x.length; i += f) { let s = 0; for (let j = i; j < i + f; j++) s += x[j] * x[j]; lv.push(10 * Math.log10(s / f + 1e-12)); }
  lv.sort((a, b) => a - b);
  return lv[Math.floor(lv.length * 0.9)] - lv[Math.floor(lv.length * 0.1)];
}
describe("Hoàng hôn — biển ngoài cửa sổ (hotfix PRD v6.15)", () => {
  it("nghe rõ từng con sóng: lên xuống 7–14 dB như sóng thật, nền ì ầm không lấp mất", () => {
    for (const seed of [1, 2]) {
      const swing = waveSwing(mixBed(ALL.sunset, SR, 60, rng(seed))[0], SR);
      expect(swing).toBeGreaterThanOrEqual(7); expect(swing).toBeLessThanOrEqual(14);
    }
  });
});

describe("bed — vòng lặp và tiếng lẻ", () => {
  it("tiếng lẻ trung bình đúng perMin lần mỗi phút, không hai tiếng nào sát nhau dưới 1/4 khoảng trung bình", () => {
    const pool = { variants: [0, 1, 2], perMin: 30 }, { events } = planEvents(pool, 0, 3600, rng(5));
    expect(events.length).toBeGreaterThan(30 * 60 * 0.95);
    expect(events.length).toBeLessThan(30 * 60 * 1.05);
    for (let i = 1; i < events.length; i++) expect(events[i].t - events[i - 1].t).toBeGreaterThanOrEqual(0.5 - 1e-9);
    expect(new Set(events.map(e => e.v))).toEqual(new Set([0, 1, 2]));
  });

  it("độ to tiếng lẻ nằm trong khoảng gain; nhóm rỗng không lên lịch gì", () => {
    const { events } = planEvents({ variants: [0], perMin: 60, gain: [0.8, 1.2] }, 0, 600, rng(6));
    expect(events.every(e => e.gain >= 0.8 && e.gain <= 1.2)).toBe(true);
    expect(planEvents({ variants: [], perMin: 60 }, 0, 600, rng(6))).toEqual({ events: [], next: Infinity });
  });

  it("khoảng cách giữa hai tiếng lẻ ngẫu nhiên, không đều", () => {
    const r = rng(9), g = Array.from({ length: 200 }, () => nextGap(r, 60));
    expect(Math.max(...g) / Math.min(...g)).toBeGreaterThan(4);
  });

  it("tiếng lẻ đều đặn (regular, PRD v6.12): khoảng cách = trung bình × (1 ± regular), trung bình đúng perMin", () => {
    const r = rng(11), g = Array.from({ length: 2000 }, () => nextGap(r, 60, 0.2));
    expect(Math.min(...g)).toBeGreaterThanOrEqual(0.8);
    expect(Math.max(...g)).toBeLessThanOrEqual(1.2);
    expect(g.reduce((a, b) => a + b, 0) / g.length).toBeCloseTo(1, 1);
    const { events } = planEvents({ variants: [0], perMin: 60, regular: 0.1 }, 0, 600, rng(12));
    expect(events.length).toBeGreaterThan(590); expect(events.length).toBeLessThan(610);
  });

  it("cơn to/nhỏ lúc chạy (swell, PRD v6.12): điểm cách nhau every × 0,6–1,4, độ to trong ±db dB; mixBed nhân đúng đường cơn", () => {
    const { points, next } = planSwell({ db: 2, every: 2 }, 5, 600, rng(13));
    expect(points[0].t).toBe(5); expect(next).toBeGreaterThanOrEqual(600);
    points.forEach((p, i) => { if (i) { expect(p.t - points[i - 1].t).toBeGreaterThanOrEqual(1.2); expect(p.t - points[i - 1].t).toBeLessThanOrEqual(2.8); } });
    const db = points.map(p => 20 * Math.log10(p.g));
    expect(Math.max(...db)).toBeLessThanOrEqual(2); expect(Math.min(...db)).toBeGreaterThanOrEqual(-2);
    expect(Math.max(...db) - Math.min(...db)).toBeGreaterThan(3);   // thật sự lên xuống
    const flat: BedSpec = { loops: [{ sec: 1, fill: (d, len) => d.fill(1, 0, len), seam: "exact" }] };
    const x = mixBed({ ...flat, swell: { db: 2, every: 2 } }, 1000, 60, rng(14), 1)[0];
    expect(x[0]).toBeCloseTo(1, 6);   // bắt đầu ở 1
    expect(Math.max(...x)).toBeLessThanOrEqual(Math.pow(10, 2 / 20) + 1e-6);
    expect(Math.min(...x)).toBeGreaterThanOrEqual(Math.pow(10, -2 / 20) - 1e-6);
    let maxStep = 0; for (let i = 1; i < x.length; i++) maxStep = Math.max(maxStep, Math.abs(x[i] - x[i - 1]));
    expect(maxStep).toBeLessThan(0.001);   // đi thẳng, không nhảy bậc
  });

  it("seam exact giữ nguyên bộ đệm; xfade trộn đuôi vào đầu", () => {
    const fill = (d: Float32Array, len: number) => { for (let i = 0; i < len; i++) d[i] = i / len; };   // dốc 0 → 1: chỗ nối nhảy từ 1 về 0
    const exact = renderLoop({ sec: 1, fill, seam: "exact" }, 1000, 1)[0], xf = renderLoop({ sec: 1, fill }, 1000, 1)[0];
    expect(exact.length).toBe(1000); expect(xf.length).toBe(1000);
    expect(seamJump(exact)).toBeGreaterThan(100);
    expect(seamJump(xf)).toBeLessThan(3);
  });
});

describe("metrics", () => {
  it("rmsDb: sóng sin biên độ 1 ≈ -3 dB; peak; seamJump của sóng sin trọn chu kỳ nhỏ", () => {
    const x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(2 * Math.PI * 100 * i / 48000));
    expect(rmsDb(x)).toBeCloseTo(-3.01, 1);
    expect(peak(x)).toBeCloseTo(1, 3);
    expect(seamJump(x)).toBeCloseTo(Math.PI / 2, 2);   // bước nhảy ở chỗ nối = bước lớn nhất của sóng sin, gấp π/2 bước trung bình
  });

  it("repetition: nhiễu lặp lại 4 giây cho ~1 ở độ trễ 4 giây; tiếng lẻ ngẫu nhiên cho số nhỏ", () => {
    const r = rng(2), seg = Float32Array.from({ length: 4 * SR }, () => (r() * 2 - 1) * (r() < 0.002 ? 1 : 0.05));
    const tiled = Float32Array.from({ length: 20 * SR }, (_, i) => seg[i % seg.length]), rnd = Float32Array.from({ length: 20 * SR }, () => (r() * 2 - 1) * (r() < 0.002 ? 1 : 0.05));
    const t = repetition(tiled, SR);
    expect(t.score).toBeGreaterThan(0.95); expect(t.lagSec).toBeCloseTo(4, 1);
    expect(repetition(rnd, SR).score).toBeLessThan(0.3);
  });
});
