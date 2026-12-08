/* Âm nền trước GĐ1 (một bộ đệm mỗi âm, như sounds.ts cũ) — chỉ để trang /dev/audio nghe A/B. Xoá cùng synthBefore.ts khi đã chọn xong. */
import type { BedSpec } from "../../engine/systems/audio/bed";
import { createSynth } from "./synthBefore";

/** Cũ: mkBuf (phát lặp nguyên bộ đệm, không trộn chỗ nối) = seam "exact"; mkLoopBuf = "xfade". */
export function ambienceBefore(SR: number): Record<string, BedSpec> {
  const s = createSynth(SR), x = (sec: number, fill: BedSpec["loops"][number]["fill"], seam: "xfade" | "exact"): BedSpec => ({ loops: [{ sec, fill, seam }] });
  return {
    clear: x(8, s.birdsFill, "exact"), rain: x(6, s.rainFill(false), "exact"), storm: x(12, s.stormFill, "exact"), fire: x(6, s.fireFill, "exact"),
    tv: x(3, s.staticFill, "exact"), cat: x(7.2, s.softPurrFill, "xfade"),
    stars: x(8, s.cricketsFill, "exact"), wind: x(20, s.snowNightFill, "xfade"), roof: x(8, s.roofRainFill, "exact"), bubble: x(6, s.bubbleFill, "xfade"),
    musicbox: x(12, s.musicboxFill, "exact"), fan: x(6, s.fanFill, "xfade"), sunset: x(14, s.wavesFill, "exact"),
    city: x(30, s.cityFill, "xfade"), forest: x(16, s.forestFill, "xfade"), beach: x(16, s.beachFill, "xfade"), glacier: x(18, s.glacierFill, "xfade"), hill: x(20, s.hillFill, "xfade"),
  };
}
