/**
 * Hộp nhạc lược thép (GĐ3 âm thật, PRD v6.13) — thay bản cũ (bội âm ×2,76 / ×5,4 của thanh kim loại treo tự do, mọi nốt ngân như nhau,
 * nhịp đều tuyệt đối, bài 12 giây lặp y hệt).
 *
 * Đối chiếu bản ghi hộp nhạc gỗ thật trên Wikimedia Commons ("Wooden Christmas Music Box", Mark Robotham, 2021 — chỉ đo, không chép vào repo):
 * - mỗi nốt là một răng lược bị chốt trên trống quay gảy: nốt gốc trội, họa âm bậc 2 chỉ kém 3–14 dB (giữa ~10 dB), bậc 3 kém 15–25 dB,
 *   thêm một mode uốn của răng (thanh kẹp một đầu, ~6× nốt gốc vì răng đã mài chỉnh) kém 15–30 dB, tắt rất nhanh;
 * - nốt 350–900 Hz ngân 3–4,5 giây (T60), cao hơn thì ngắn dần: 1,4 kHz ~1,8 giây, 2 kHz ~1,1 giây, 3 kHz ~0,8 giây;
 * - lúc chốt nhả răng có tiếng "tíc" kim loại: dải trên 5 kHz vọt cao hơn 10–15 dB so với 60 ms sau;
 * - nhịp do lò xo và quạt gió điều tốc nên không đều tuyệt đối: mỗi nốt lệch ~±10 ms, tốc độ trống quay thay đổi 1–2 %;
 * - trọng tâm phổ 1,57–1,65 kHz, độ to theo khung 2 giây lệch ~1,3 dB.
 * Răng đang ngân mà bị gảy lại thì bộ giảm âm chặn tiếng cũ trước (không chồng hai tiếng cùng một răng).
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addBurst, addMode, svf } from "./dsp";

/**
 * Giai điệu ru ngủ 36 giây, dạng A – B – A' (mỗi câu 12 giây = 16 nốt × 0,75 giây; 0 = nghỉ). Câu A là giai điệu của bản cũ (giữ nguyên);
 * B tương phản (lên cao, kết lửng ở Sol); A' biến tấu A, kết về Đô. Cả bài dài 36 giây mới lặp lại (bản cũ: 12 giây).
 */
export const MELODY = [
  76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 76, 72, 74, 76, 74, 72,   // A
  81, 84, 83, 81, 79, 77, 76, 74, 76, 77, 79, 84, 83, 81, 79, 0,    // B
  76, 79, 81, 84, 83, 79, 76, 74, 72, 74, 76, 79, 74, 71, 72, 0,    // A'
] as const;
/** Bè trầm mỗi 3 giây (4 nốt giai điệu), C4–A4: bản cũ C3–G3 thấp hơn quãng lược hộp nhạc 18 nốt. Hợp âm: C F G C · Am G C G · C G Am C. */
export const BASS = [60, 65, 67, 60, 69, 67, 60, 67, 60, 67, 69, 60] as const;
/** Số câu, độ dài một câu (giây) và cả bài = bộ đệm lặp. */
export const PHRASES = 3, PHRASE_SEC = 12, TUNE_SEC = PHRASES * PHRASE_SEC;
/** Nhịp mỗi câu so với chuẩn — lò xo, quạt điều tốc không đều (tổng = PHRASES để cả bài vẫn dài đúng TUNE_SEC). */
const TEMPO = [1.01, 0.985, 1.005];
/** Lệch nhịp tối đa mỗi nốt (giây). */
export const JITTER = 0.012;

/** Một nốt: lúc gảy (giây), cao độ, độ mạnh, thuộc bè trầm hay giai điệu. */
export interface Note { t: number; midi: number; amp: number; bass: boolean }

/** T60 (giây) của răng lược tần số f: ~3,6 giây tới 900 Hz, cao hơn thì ngắn dần theo f^-1,2. */
export const tineT60 = (f: number): number => (f <= 900 ? 3.6 : 3.6 * Math.pow(900 / f, 1.2));

export function createMusicbox(SR: number) {
  /** Các nốt cả bài: lệch nhịp, mỗi câu nhanh chậm khác nhau, độ mạnh mỗi nốt ±1,5 dB. */
  function plan(): Note[] {
    const r = rng(141), out: Note[] = [], jit = () => (r() * 2 - 1) * JITTER, vel = () => Math.pow(10, (r() * 2 - 1) * 1.5 / 20);
    let t0 = 0;
    for (let k = 0; k < PHRASES; k++) {
      const s = TEMPO[k];
      MELODY.slice(k * 16, k * 16 + 16).forEach((m, i) => { if (m) out.push({ t: t0 + i * 0.75 * s + jit(), midi: m, amp: 0.19 * vel(), bass: false }); });
      BASS.slice(k * 4, k * 4 + 4).forEach((m, i) => out.push({ t: t0 + i * 3 * s + jit(), midi: m, amp: 0.16 * vel(), bass: true }));
      t0 += PHRASE_SEC * s;
    }
    return out.sort((a, b) => a.t - b.t);
  }

  /**
   * Một tiếng răng lược (đơn kênh) dài n mẫu: nốt gốc, họa âm 2–3, mode uốn ~6×, tiếng "tíc" của chốt.
   * `cut` (mẫu): bộ giảm âm chặn tiếng từ đó, tắt mềm trong 20 ms.
   */
  function pluck(midi: number, amp: number, cut = Infinity): Float32Array {
    const q = rng(midi * 7 + 3), f = 440 * Math.pow(2, (midi - 69 + (q() * 2 - 1) * 0.04) / 12);   // mỗi răng lệch chuẩn ±4 cent
    const tau = tineT60(f) / 6.91, fade = Math.floor(0.02 * SR), n = Math.min(Math.ceil(6 * tau * SR), cut + fade), x = new Float32Array(n);
    addMode(x, 0, f, amp, tau, SR);
    addMode(x, 0, 2 * f, amp * 0.32, tau * 0.55, SR);
    addMode(x, 0, 3 * f, amp * 0.1, tau * 0.35, SR);
    addMode(x, 0, f * (5.85 + 0.3 * q()), amp * 0.08, 0.06, SR);
    addBurst(x, 0, q, svf("hp", 5000, 0.7, SR), amp * 0.9, 0.0002, 0.0025, 0.02, SR);
    for (let i = Math.max(0, cut); i < n; i++) x[i] *= Math.cos(Math.PI / 2 * Math.min(1, (i - cut) / fade)) ** 2;
    return x;
  }

  let memo: Float32Array | null = null;
  /** Cả bài, tự tuần hoàn (seam "exact"): tiếng ngân vắt qua cuối bộ đệm quay về đầu. Hai tai như nhau (đồ vật một điểm). */
  const fill: Fill = (d, len, c) => {
    if (!memo || memo.length !== len) {
      const m = new Float32Array(len), notes = plan();
      notes.forEach((nt, i) => {
        const next = notes.slice(i + 1).find(o => o.midi === nt.midi) ?? notes.find(o => o.midi === nt.midi)!;   // lần gảy kế tiếp của răng này (hết bài thì tính lần lặp sau)
        const gap = ((next.t - nt.t) % (len / SR) + len / SR) % (len / SR) || len / SR;
        const x = pluck(nt.midi, nt.amp, Math.floor(gap * SR)), at = Math.round(nt.t * SR);
        for (let j = 0; j < x.length; j++) m[((at + j) % len + len) % len] += x[j];
      });
      // cộng hưởng hộp gỗ: thêm nhẹ dải ~320 Hz (chạy bộ lọc hai lượt để trạng thái ở đầu bộ đệm khớp với cuối — nối vòng không gãy)
      const body = svf("bp", 320, 1.2, SR);
      for (let i = 0; i < len; i++) body(m[i]);
      for (let i = 0; i < len; i++) m[i] += 0.3 * body(m[i]);
      memo = m;
    }
    const g = c ? 0.9 : 1;
    for (let i = 0; i < len; i++) d[i] += memo[i] * g;
  };

  return { plan, pluck, fill };
}
