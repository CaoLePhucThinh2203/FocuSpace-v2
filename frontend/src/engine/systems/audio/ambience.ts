/**
 * Bảng âm nền của ba phòng (PRD v6.11, GĐ1 chống lặp): mỗi âm là các vòng lặp + tiếng lẻ phát ngẫu nhiên (bed.ts).
 * Hàm thuần: sounds.ts dựng thành AudioBuffer, trang /dev/audio và unit test trộn sẵn để nghe, đo.
 *
 * Độ dài các lớp chọn lệch nhau (6 / 9,7 giây…) để ghép lại rất lâu mới lặp lại y hệt; tiếng lẻ (chim, bọt, hải âu…) không lặp lại theo chu kỳ nào.
 * Mật độ tiếng lẻ (perMin) giữ đúng như bộ đệm cũ: ví dụ chim Phòng học 7 tràng / 8 giây = 52,5 tràng / phút.
 */
import type { OutScene } from "../../data/rooms/out";
import type { BedSpec, PoolSpec } from "./bed";
import type { createSynth } from "./synth";

type Synth = ReturnType<typeof createSynth>;
/** Độ to mỗi tiếng lẻ nhân ngẫu nhiên trong khoảng này (trung bình 1: độ to chung như cũ) */
const EV_GAIN = [0.8, 1.2] as const;
const pool = (sec: number, n: number, make: (k: number) => PoolSpec["variants"][number], perMin: number): PoolSpec =>
  ({ sec, variants: Array.from({ length: n }, (_, k) => make(k)), perMin, gain: EV_GAIN });

/** Âm nền theo khóa của sounds.ts (thời tiết, đồ vật, mèo…) */
export type BedKey = "clear" | "sunset" | "rain" | "storm" | "fire" | "tv" | "cat" | "stars" | "wind" | "roof" | "bubble" | "musicbox" | "fan";

export function ambience(syn: Synth): { beds: Record<BedKey, BedSpec>; scenes: Record<OutScene, BedSpec> } {
  return {
    beds: {
      // Phòng học
      clear: { loops: [{ sec: 8, fill: syn.birdsBedFill }], events: [pool(0.7, 12, syn.birdPhrase, 52.5)] },
      rain: { loops: [{ sec: 6, fill: syn.rainBedFill(false) }, { sec: 9.7, fill: syn.rainDropsFill }] },
      storm: { loops: [{ sec: 12, fill: syn.stormBedFill }, { sec: 9.7, fill: syn.heavyDropsFill }] },   // lớp đầu 12 giây: chớp sấm khớp theo lớp này
      fire: { loops: [{ sec: 6, fill: syn.fireBedFill }, { sec: 7.9, fill: syn.crackleFill(false) }, { sec: 11.3, fill: syn.crackleFill(true) }] },
      sunset: { loops: [{ sec: 14, fill: syn.wavesFill }] },   // thời tiết Hoàng hôn: sóng biển chu kỳ 7 giây
      tv: { loops: [{ sec: 3, fill: syn.staticFill }] },
      cat: { loops: [{ sec: 7.2, fill: syn.softPurrFill }] },
      // Phòng ngủ
      stars: { loops: [{ sec: 8, fill: syn.cricketsFill, seam: "exact" }] },
      wind: { loops: [{ sec: 20, fill: syn.snowNightFill }] },
      roof: { loops: [{ sec: 8, fill: syn.roofBedFill }, { sec: 10.3, fill: syn.roofDropsFill }] },
      bubble: { loops: [], events: [pool(0.4, 16, syn.bubbleBurst, 218)] },
      musicbox: { loops: [{ sec: 12, fill: syn.musicboxFill, seam: "exact" }] },   // giai điệu 12 giây, nốt cuối ngân vắt sang đầu
      fan: { loops: [{ sec: 6, fill: syn.fanFill }] },
    },
    scenes: {
      city: { loops: [{ sec: 30, fill: syn.cityFill }] },   // còi xe: sounds.ts phát riêng 30–50 giây một lần
      forest: { loops: [{ sec: 16, fill: syn.forestBedFill }], events: [pool(1, 12, syn.forestBird, 33.75), pool(1.8, 2, syn.cuckoo, 7.5), pool(0.5, 1, () => syn.woodpeckerFill, 3.75)] },
      beach: { loops: [{ sec: 16, fill: syn.beachBedFill }], events: [pool(0.7, 8, syn.gull, 18.75)] },
      glacier: { loops: [{ sec: 18, fill: syn.glacierFill }] },
      hill: { loops: [{ sec: 20, fill: syn.hillFill }] },
    },
  };
}
