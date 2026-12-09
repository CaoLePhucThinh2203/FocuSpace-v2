/**
 * Bảng âm nền của ba phòng (PRD v6.11, GĐ1 chống lặp): mỗi âm là các vòng lặp + tiếng lẻ phát ngẫu nhiên (bed.ts).
 * Hàm thuần: sounds.ts dựng thành AudioBuffer, trang /dev/audio và unit test trộn sẵn để nghe, đo.
 *
 * Độ dài các lớp chọn lệch nhau (6 / 9,7 giây…) để ghép lại rất lâu mới lặp lại y hệt; tiếng lẻ (chim, bọt, hải âu…) không lặp lại theo chu kỳ nào.
 * Mật độ tiếng lẻ (perMin) giữ đúng như bộ đệm cũ: ví dụ chim Phòng học 7 tràng / 8 giây = 52,5 tràng / phút.
 */
import type { OutScene } from "../../data/rooms/out";
import type { BedSpec, LoopSpec, PoolSpec } from "./bed";
import { TUNE_SEC } from "./musicbox";
import type { SurfaceMix } from "./rain";
import { THUNDER_SEC } from "./thunder";
import type { createSynth } from "./synth";
import type { AirOpts, GustOpts } from "./wind";

type Synth = ReturnType<typeof createSynth>;
/** Độ to mỗi tiếng lẻ nhân ngẫu nhiên trong khoảng này (trung bình 1: độ to chung như cũ) */
const EV_GAIN = [0.8, 1.2] as const;
const pool = (sec: number, n: number, make: (k: number) => PoolSpec["variants"][number], perMin: number, regular?: number): PoolSpec =>
  ({ sec, variants: Array.from({ length: n }, (_, k) => make(k)), perMin, gain: EV_GAIN, regular });

/**
 * Mưa Phòng học (GĐ2 âm thật, PRD v6.12): mưa ngoài sân nghe qua cửa sổ mở — đất 50%, lá 35%, vũng nước 15% (rain.ts).
 * Lớp xa 7 giây + giọt 4–12 m ở hai vòng lặp lệch độ dài (9,7 / 13,1 giây); giọt trong 4 m là 48 tiếng lẻ phát ngẫu nhiên 420 lần/phút;
 * mưa dày/thưa theo cơn ±1,5 dB mỗi ~2,5 giây lúc chạy.
 */
function rainSpec(R: Synth["rain"]): BedSpec {
  const MIX: SurfaceMix = { ground: 0.5, leaf: 0.35, water: 0.15 };
  return {
    loops: [
      { sec: 7, fill: R.far({ seed: 1, perSec: 1500, noise: 1, drops: 1, low: 1.5, corr: 0.5, hp: 200, lp: 3500, gain: 0.27 }) },
      { sec: 9.7, fill: R.mid({ seed: 2, perSec: 110, mix: MIX, rMin: 4, rMax: 12, lp: 7000, gain: 1.2 }) },
      { sec: 13.1, fill: R.mid({ seed: 12, perSec: 110, mix: MIX, rMin: 4, rMax: 12, lp: 7000, gain: 1.2 }) },
    ],
    events: [pool(0.15, 48, k => R.near(k, 48, MIX, 1.5, 4, 2, [0.1, 0.9]), 420)],
    swell: { db: 1.5, every: 2.5 },
  };
}

/**
 * Mưa trên mái Phòng ngủ (GĐ2 âm thật, PRD v6.12): mưa đêm trên mái ngói nghe từ trong phòng ngủ (rain.ts, bề mặt "tile").
 * Lớp rào rào (nhiễu dày, phổ phẳng 125 Hz–1 kHz rồi thoải dần như bản ghi) + tiếng "lộp" ngói 3–6 m ở hai vòng lặp lệch độ dài;
 * giọt ngay trên đầu là tiếng lẻ thưa (~1,5 giọt nổi rõ mỗi giây như bản ghi); cơn ±1,5 dB mỗi ~4 giây.
 */
function roofSpec(R: Synth["rain"]): BedSpec {
  const TILE: SurfaceMix = { tile: 1 };
  return {
    loops: [
      { sec: 7.3, fill: R.far({ seed: 201, perSec: 0, noise: 1, drops: 0, low: 1, corr: 0.5, hp: 60, lp: 4000, gain: 0.76, warm: 1.2, limit: 0.5 }) },
      { sec: 9.7, fill: R.mid({ seed: 202, perSec: 500, mix: TILE, rMin: 3, rMax: 6, lp: 8000, gain: 1, limit: 0.3 }) },
      { sec: 13.1, fill: R.mid({ seed: 222, perSec: 500, mix: TILE, rMin: 3, rMax: 6, lp: 8000, gain: 1, limit: 0.3 }) },
    ],
    events: [pool(0.1, 32, k => R.near(k + 96, 32, TILE, 1.6, 2.4, 20, [0.15, 0.85], 0.38), 130)],
    swell: { db: 1.5, every: 4 },
  };
}

/**
 * Lò sưởi Phòng học (GĐ2 âm thật, PRD v6.12): lửa củi cháy trong lò, nghe từ giữa phòng (fire.ts).
 * Tiếng "phù phù" của ngọn lửa ở hai vòng lặp lệch độ dài (8,3 / 12,7 giây), bập bùng ±1,5 dB; tí tách nhỏ ở hai vòng lặp (9,1 / 11,3 giây);
 * tiếng tách vừa ~4 lần/giây, tiếng "bốp" to ~20 lần/phút, gỗ ướt "xì" hơi ~1,5 lần/phút là tiếng lẻ phát ngẫu nhiên; lửa to/nhỏ ±1,5 dB mỗi ~3 giây.
 */
function fireSpec(F: Synth["fire"]): BedSpec {
  return {
    loops: [
      { sec: 8.3, fill: F.roar({ seed: 1, gain: 0.5, corr: 0.8, flicker: 1.5 }) },
      { sec: 12.7, fill: F.roar({ seed: 2, gain: 0.5, corr: 0.8, flicker: 1.5 }) },
      { sec: 9.1, fill: F.ticks({ seed: 3, perSec: 8, amp: [0.15, 0.5] }) },
      { sec: 11.3, fill: F.ticks({ seed: 4, perSec: 8, amp: [0.15, 0.5] }) },
    ],
    events: [
      pool(0.45, 48, k => F.crack(k, 48, [0, 0.4], [0.3, 1.5], 0.45), 240),
      pool(0.5, 16, k => F.crack(k, 16, [0.5, 1], [1, 2], 0.6), 20),
      pool(2.4, 6, F.hiss, 1.5),
    ],
    swell: { db: 1.5, every: 3 },
  };
}

/**
 * Biển (GĐ2 âm thật, PRD v6.12): sóng đổ cách bờ `dist` mét (waves.ts). Nền ì ầm ở hai vòng lặp lệch độ dài (11,3 / 14,7 giây);
 * mỗi con sóng là một tiếng lẻ (12 con khác nhau), trung bình 8 giây một con, lệch ±30% (bản ghi thật: 5,7–11 giây); `sand`: tiếng nước rút qua cát;
 * `extra`, `extraLoops`: tiếng lẻ, vòng lặp thêm (hải âu ở Bãi biển, gió trên đồi ở Đồi);
 * `mix`: độ to nền ì ầm, tiếng ầm trầm của con sóng (`low`), độ to con sóng.
 */
type SeaMix = { roar: number; low: number; wave: number };
function seaSpec(W: Synth["waves"], dist: number, sand: number, extra: PoolSpec[] = [], extraLoops: LoopSpec[] = [], mix: SeaMix = { roar: 1.2, low: 1, wave: 1.6 }): BedSpec {
  const o = { gain: mix.wave, dist, sand, corr: 0.4, low: mix.low };
  return {
    loops: [
      { sec: 11.3, fill: W.roar({ seed: 1, gain: mix.roar, lp: 350, corr: 0.4 }) },
      { sec: 14.7, fill: W.roar({ seed: 2, gain: mix.roar, lp: 350, corr: 0.4 }) },
      ...extraLoops,
    ],
    events: [pool(9, 12, k => W.wave(k, o), 7.5, 0.3), ...extra],
  };
}

/**
 * Giông Phòng học (GĐ2 âm thật, PRD v6.12): mưa to hơn, dày hơn, giật theo cơn gió (±1,5 dB mỗi ~3 giây) + sấm thật (thunder.ts).
 * Sấm: 6 tia sét cách 0,9–4,2 km, trung bình 20 giây một tiếng (bản ghi giông thật: 10–40 giây), mỗi tiếng ì ầm 4–11 giây;
 * ánh chớp lóe trước, tiếng sấm tới sau D / 343 giây (delay, marks — sounds.ts lightningOn).
 */
function stormSpec(R: Synth["rain"], T: Synth["thunder"]): BedSpec {
  const MIX: SurfaceMix = { ground: 0.55, leaf: 0.3, water: 0.15 };
  const strikes = [900, 1300, 1800, 2500, 3200, 4200].map((D, k) => T.strike(500 + k * 17, D, 1.3));
  return {
    loops: [
      { sec: 7, fill: R.far({ seed: 101, perSec: 4000, noise: 1.6, drops: 1.2, low: 3, corr: 0.5, hp: 150, lp: 3000, gain: 0.26 }) },
      { sec: 9.7, fill: R.mid({ seed: 102, perSec: 260, mix: MIX, rMin: 3, rMax: 12, lp: 6000, gain: 1.3 }) },
      { sec: 13.1, fill: R.mid({ seed: 112, perSec: 260, mix: MIX, rMin: 3, rMax: 12, lp: 6000, gain: 1.3 }) },
    ],
    events: [
      pool(0.15, 48, k => R.near(k + 48, 48, MIX, 1.2, 3, 2.4, [0.1, 0.9], 0.5), 900),
      { sec: THUNDER_SEC, variants: strikes.map(s => s.fill), perMin: 3, gain: [0.75, 1], mono: true, delay: strikes.map(s => s.delay), marks: strikes.map(s => s.flashes) },
    ],
    swell: { db: 1.5, every: 3 },
  };
}

/** Gió (wind.ts): nền gió liên tục (vòng lặp sec giây). */
function windAir(W: Synth["wind"], sec: number, o: AirOpts): LoopSpec { return { sec, fill: W.air(o) }; }
/** Cơn gió: hai vòng lặp 31,7 và 43,9 giây (mỗi vòng một nửa số cơn), lệch nhau nên gần nửa giờ mới quay lại đúng như cũ. */
function windGusts(W: Synth["wind"], o: GustOpts, perMin: number, seed: number): LoopSpec[] {
  return [31.7, 43.9].map((sec, j) => ({ sec, fill: W.gusts({ ...o, seed: seed + j * 7, perMin: perMin / 2 }) }));
}

/** Âm nền theo khóa của sounds.ts (thời tiết, đồ vật, mèo…) */
export type BedKey = "clear" | "sunset" | "rain" | "storm" | "fire" | "tv" | "cat" | "stars" | "wind" | "roof" | "bubble" | "musicbox" | "fan";

export function ambience(syn: Synth): { beds: Record<BedKey, BedSpec>; scenes: Record<OutScene, BedSpec> } {
  return {
    beds: {
      // Phòng học
      clear: {   // gió nhẹ qua vườn + chim hót ngoài cửa sổ (birds.ts): 2–3 con, mỗi con 3–7 giây một bài
        loops: [
          windAir(syn.wind, 13.7, { seed: 1, gain: 0.25, lo: 120, hi: 500, q: 0.7, corr: 0.3, step: 4, db: 6 }),
          ...windGusts(syn.wind, { gain: 0.27, lo: 150, hi: 900, q: 0.7, corr: 0.3, rustle: 0.05, leaf: [2000, 8000] }, 3, 10),
        ],
        events: [pool(2.6, 24, k => syn.birds.song(k, 0.35, 10, 40, 0), 20)],
      },
      rain: rainSpec(syn.rain),
      storm: stormSpec(syn.rain, syn.thunder),
      fire: fireSpec(syn.fire),
      // thời tiết Hoàng hôn: biển ngoài cửa sổ. Hotfix PRD v6.15: nền ì ầm dưới 350 Hz cũ to quá, át con sóng, nghe như núi lửa phun —
      // giảm nền và tiếng ầm, tăng con sóng: trọng tâm ~1,2 kHz, lên xuống ~10 dB theo con sóng (bản ghi thật: 850–1400 Hz)
      sunset: seaSpec(syn.waves, 25, 0.6, [], [], { roar: 0.8, low: 0.8, wave: 3.3 }),
      tv: { loops: [{ sec: 3, fill: syn.staticFill }] },
      cat: { loops: [{ sec: 7.2, fill: syn.softPurrFill }] },
      // Phòng ngủ
      stars: { loops: [{ sec: 8, fill: syn.cricketsFill, seam: "exact" }] },
      wind: {   // đêm tuyết, nghe từ trong phòng: gió rít qua khe cửa đục và trầm, tiếng ù thành phố, xe lội bùn tuyết ở xa
        loops: [
          { sec: 27.1, fill: syn.snowCityFill },
          windAir(syn.wind, 23.3, { seed: 2, gain: 1.2, lo: 60, hi: 350, q: 0.7, corr: 0.2, step: 4, db: 3 }),
          ...windGusts(syn.wind, { gain: 1.3, lo: 80, hi: 600, q: 0.8, corr: 0.2, rustle: 0, leaf: [0, 0], lp: 500 }, 4, 20),
        ],
        events: [pool(6, 6, syn.slushCar, 3)],
      },
      roof: roofSpec(syn.rain),
      bubble: { loops: [], events: [pool(0.4, 16, syn.bubbleBurst, 218)] },
      musicbox: { loops: [{ sec: TUNE_SEC, fill: syn.musicbox.fill, seam: "exact" }] },   // cả bài 36 giây (A – B – A'), nốt cuối ngân vắt sang đầu
      fan: { loops: [{ sec: 6, fill: syn.fanFill }] },
    },
    scenes: {
      city: { loops: [{ sec: 30, fill: syn.cityFill }] },   // còi xe: sounds.ts phát riêng 30–50 giây một lần
      forest: {   // gió xào xạc qua tán lá + chim, cu gáy, gõ kiến (birds.ts)
        loops: [
          windAir(syn.wind, 23.9, { seed: 7, gain: 0.11, lo: 150, hi: 800, q: 0.7, corr: 0.2, step: 5, db: 2, rustle: 1.3, leaf: [1500, 6000] }),
          windAir(syn.wind, 29.3, { seed: 6, gain: 0.11, lo: 150, hi: 800, q: 0.7, corr: 0.2, step: 7, db: 2, rustle: 1.3, leaf: [1500, 6000] }),
          ...windGusts(syn.wind, { gain: 0.34, lo: 200, hi: 1500, q: 0.7, corr: 0.2, rustle: 1.6, leaf: [1500, 6000] }, 6, 30),
        ],
        events: [pool(2.8, 24, k => syn.birds.song(k, 0.25, 12, 60, 0.7), 16), pool(12, 4, k => syn.birds.cuckoo(k, 0.6), 1.5), pool(1.4, 4, k => syn.birds.woodpecker(k, 0.2), 2)],
        swell: { db: 2, every: 5 },
      },
      beach: seaSpec(syn.waves, 15, 1, [pool(6, 12, k => syn.birds.gull(k, 0.13), 6)]),   // + hải âu (birds.ts)
      glacier: {   // núi tuyết: không khí lặng, gió xa trên sườn núi từng cơn kéo theo tuyết bay "sss", hợp âm Dm9 dịu
        loops: [
          { sec: 18, fill: syn.glacierFill },
          windAir(syn.wind, 15.1, { seed: 8, gain: 0.95, lo: 120, hi: 600, q: 0.7, corr: 0.2, step: 5, db: 6 }),
          windAir(syn.wind, 20.3, { seed: 9, gain: 0.95, lo: 100, hi: 500, q: 0.7, corr: 0.2, step: 6, db: 6 }),
          ...windGusts(syn.wind, { gain: 0.7, lo: 150, hi: 1200, q: 0.7, corr: 0.2, rustle: 0.04, leaf: [3000, 10000] }, 3, 40),
        ],
      },
      hill: seaSpec(syn.waves, 150, 0, [], [   // biển xa nhìn từ đồi: sóng nhỏ, đục; gió trên đồi cỏ
        windAir(syn.wind, 17.9, { seed: 5, gain: 0.7, lo: 120, hi: 600, q: 0.7, corr: 0.2, step: 5, db: 6 }),
        ...windGusts(syn.wind, { gain: 0.7, lo: 150, hi: 1200, q: 0.7, corr: 0.2, rustle: 0.08, leaf: [2500, 9000] }, 4, 50),
      ]),
    },
  };
}
