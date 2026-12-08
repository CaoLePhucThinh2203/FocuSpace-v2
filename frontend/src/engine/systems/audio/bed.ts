/**
 * Âm nền nhiều lớp (PRD v6.11): hàm thuần, không đụng Web Audio — dùng chung cho engine (graph.ts), trang /dev/audio và unit test.
 * Một âm nền = vài vòng lặp có độ dài lệch nhau (ghép lại lâu mới lặp lại đúng như cũ) + các tiếng lẻ (chim hót, bọt nước…)
 * phát ngẫu nhiên lúc chạy thay vì nằm cố định trong bộ đệm, nên không còn nghe thấy cùng một tiếng chim mỗi 8 giây.
 */

/** Ghi một kênh (c = 0 trái, 1 phải) của bộ đệm dài len mẫu. */
export type Fill = (d: Float32Array, len: number, c: number) => void;

/** xfade: trộn đuôi vào đầu 0,4 giây (âm nhiễu); exact: âm đã tự tuần hoàn đúng độ dài vòng lặp (nhịp đều, giai điệu) — không trộn. */
export type Seam = "xfade" | "exact";
export interface LoopSpec { sec: number; fill: Fill; seam?: Seam }
/** Một nhóm tiếng lẻ: mỗi lần phát chọn ngẫu nhiên một biến thể, trung bình perMin lần mỗi phút, độ to nhân ngẫu nhiên trong gain. */
export interface PoolSpec { sec: number; variants: Fill[]; perMin: number; gain?: readonly [number, number] }
export interface BedSpec { loops: LoopSpec[]; events?: PoolSpec[] }

export const XFADE_SEC = 0.4;
/** Tiếng lẻ đặt lịch trước bao xa (giây). Thẻ đang phát tiếng không bị trình duyệt hãm hẹn giờ; nếu bị hãm (thẻ nền lâu, trình duyệt khác)
    thì chỉ thưa tiếng lẻ, nền vẫn chạy. Đặt trước ít để bọt nước (218 lần/phút) không giữ hàng trăm nút chờ. */
export const EVENT_LOOKAHEAD = 10;
/** Bao lâu đặt lịch thêm một lần (giây) */
export const EVENT_PUMP = 2;

/** Dựng một bộ đệm phát một lần, `ch` kênh. */
export function renderOnce(sec: number, fill: Fill, SR: number, ch = 2): Float32Array[] {
  const len = Math.floor(sec * SR);
  return Array.from({ length: ch }, (_, c) => { const d = new Float32Array(len); fill(d, len, c); return d; });
}

/** Dựng một vòng lặp liền mạch. xfade: dựng dư 0,4 giây rồi trộn phần dư vào đầu theo đường sin/cos (tổng công suất đều). */
export function renderLoop(spec: LoopSpec, SR: number, ch = 2): Float32Array[] {
  const len = Math.floor(spec.sec * SR);
  if (spec.seam === "exact") return renderOnce(spec.sec, spec.fill, SR, ch);
  const X = Math.floor(XFADE_SEC * SR);
  return Array.from({ length: ch }, (_, c) => {
    const tmp = new Float32Array(len + X); spec.fill(tmp, len + X, c);
    const out = tmp.slice(0, len);
    for (let i = 0; i < X; i++) { const w = (i / X) * Math.PI / 2; out[i] = tmp[i] * Math.sin(w) + tmp[len + i] * Math.cos(w); }
    return out;
  });
}

/** Khoảng cách ngẫu nhiên (giây) tới tiếng lẻ kế tiếp: phân bố mũ (quá trình Poisson), trung bình 60/perMin; tối thiểu 1/4 trung bình để hai tiếng không dính nhau. */
export function nextGap(rand: () => number, perMin: number): number {
  const mean = 60 / perMin;
  return mean * (0.25 + 0.75 * -Math.log(1 - rand()));
}

/** Một tiếng lẻ đã lên lịch: lúc t (giây), biến thể v, độ to gain. */
export interface PlannedEvent { t: number; v: number; gain: number }
/** Lên lịch tiếng lẻ của một nhóm từ lúc `from` (tiếng đầu tiên) tới trước `to`. Trả về lịch và thời điểm tiếng kế tiếp (để đặt tiếp). */
export function planEvents(pool: { variants: ArrayLike<unknown>; perMin: number; gain?: readonly [number, number] }, from: number, to: number, rand: () => number): { events: PlannedEvent[]; next: number } {
  const [g0, g1] = pool.gain ?? [1, 1], events: PlannedEvent[] = [];
  let t = from;
  if (!pool.variants.length) return { events, next: Infinity };
  for (; t < to; t += nextGap(rand, pool.perMin)) events.push({ t, v: Math.floor(rand() * pool.variants.length), gain: g0 + (g1 - g0) * rand() });
  return { events, next: t };
}

/** Trộn sẵn `seconds` giây của một âm nền (các vòng lặp nối nhau + tiếng lẻ) — trang /dev/audio và test dùng để nghe, đo như lúc chạy thật. */
export function mixBed(spec: BedSpec, SR: number, seconds: number, rand: () => number, ch = 2): Float32Array[] {
  const n = Math.floor(seconds * SR), out = Array.from({ length: ch }, () => new Float32Array(n));
  for (const loop of spec.loops) {
    const L = renderLoop(loop, SR, ch);
    for (let c = 0; c < ch; c++) for (let i = 0; i < n; i++) out[c][i] += L[c][i % L[c].length];
  }
  for (const pool of spec.events ?? []) {
    const vars = pool.variants.map(f => renderOnce(pool.sec, f, SR, ch));
    for (const e of planEvents(pool, nextGap(rand, pool.perMin), seconds, rand).events) {
      const s0 = Math.floor(e.t * SR), v = vars[e.v];
      for (let c = 0; c < ch; c++) for (let i = 0; i < v[c].length && s0 + i < n; i++) out[c][s0 + i] += v[c][i] * e.gain;
    }
  }
  return out;
}
