/**
 * Chuông xoay nhỏ (singing bowl) báo hết giai đoạn Pomodoro (GĐ3 âm thật, PRD v6.13) — thay tiếng chuông cũ (Sol5 784 Hz, hai bội âm
 * ×2,76 / ×5,4 tắt đều, không rung rinh, không tiếng gõ).
 *
 * Đối chiếu ba bản ghi chuông xoay Tây Tạng thật trên Wikimedia Commons ("Tibetan Singing Bowl hit 4.5inch", "Small tibetan singing
 * bowl", "Tibetan Singing Bowl hit 11inch" — chỉ đo, không chép vào repo):
 * - chuông 4–5 inch kêu ~350–360 Hz; các mode (2,0), (3,0)… cao gấp 1 : 2,77–2,83 : 5,17–5,33 : 8,0–8,4 : 11,3–11,8 : 15,0–15,6;
 * - mode càng cao tắt càng nhanh: T60 ~25–55 / 13–41 / 6–24 / 5–18 / 5–11 giây;
 * - mỗi mode là một cặp tần số lệch nhau 1–3 Hz (chuông không tròn tuyệt đối) nên độ to "rung rinh" 1–3 lần/giây, sâu 0,2–6 dB;
 * - tiếng gõ lên đỉnh trong < 2 ms; ngay lúc gõ trọng tâm phổ ~3,6 kHz, 0,3 giây sau ~2 kHz, 2 giây sau còn ~0,8 kHz (tiếng cao tắt trước).
 * Ở đây là chuông 4–5 inch cao Sol4 (392 Hz, cùng tên nốt với chuông cũ, thấp một quãng tám), dùi bọc da nên mode cao nhỏ hơn
 * bản ghi gõ dùi gỗ (êm hơn). Đánh hai tiếng như cũ, để ngân rồi chặn nhẹ ở cuối bộ đệm.
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addBurst, addMode, svf } from "./dsp";

/** Nốt gốc (Hz). */
export const BOWL_F = 392;
/** Mỗi mode: tỉ lệ tần số so với nốt gốc, độ to lúc gõ, T60 (giây), độ lệch cặp tần số (Hz) = tốc độ rung rinh. */
export const BOWL_MODES: readonly { ratio: number; amp: number; t60: number; beat: number }[] = [
  { ratio: 1, amp: 1, t60: 30, beat: 1.1 },
  { ratio: 2.8, amp: 0.7, t60: 16, beat: 1.0 },
  { ratio: 5.25, amp: 0.4, t60: 8, beat: 2.8 },
  { ratio: 8.2, amp: 0.18, t60: 6, beat: 1.7 },
  { ratio: 11.6, amp: 0.1, t60: 5, beat: 2.5 },
  { ratio: 15.3, amp: 0.05, t60: 4, beat: 3 },
];
/** Hai tiếng gõ: [giây, độ mạnh]. */
export const STRIKES = [[0, 1], [0.9, 0.8]] as const;
/** Độ dài bộ đệm (giây) và đoạn chặn chuông tắt dần ở cuối. */
export const BELL_SEC = 7, BELL_FADE = 2;

export function createBell(SR: number) {
  /** Hai tiếng chuông xoay (đơn kênh). */
  const fill: Fill = (d, len) => {
    const r = rng(151);
    for (const [at, a] of STRIKES) {
      const s0 = Math.floor(at * SR), A = 0.132 * a;
      for (const m of BOWL_MODES) {
        const f = BOWL_F * m.ratio, tau = m.t60 / 6.91;
        // cặp tần số lệch `beat` Hz, một bên nhỏ hơn (0,3): độ to lên xuống ~5 dB theo nhịp phách
        addMode(d, s0, f - m.beat / 2, A * m.amp, tau, SR);
        addMode(d, s0, f + m.beat / 2, A * m.amp * 0.3, tau, SR);
      }
      addBurst(d, s0, r, svf("bp", 3500, 0.8, SR), A * 0.5, 0.0003, 0.004, 0.03, SR);   // tiếng dùi chạm vành
    }
    const n0 = len - Math.floor(BELL_FADE * SR);
    for (let i = Math.max(0, n0); i < len; i++) d[i] *= Math.cos(Math.PI / 2 * (i - n0) / (len - n0)) ** 2;
  };
  return { fill };
}
