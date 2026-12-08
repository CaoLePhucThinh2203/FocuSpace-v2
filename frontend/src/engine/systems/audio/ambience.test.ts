import { describe, expect, it } from "vitest";
import { rng } from "../../core/pixel";
import { ambience } from "./ambience";
import { mixBed, nextGap, planEvents, renderLoop, type BedSpec } from "./bed";
import { peak, repetition, rmsDb, seamJump } from "./metrics";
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

  it("lớp nền giông dài 12 giây (chớp sấm khớp theo lớp này)", () => {
    expect(A.beds.storm.loops[0].sec).toBe(12);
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
