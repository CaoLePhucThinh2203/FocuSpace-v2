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
/**
 * Một nhóm tiếng lẻ: mỗi lần phát chọn ngẫu nhiên một biến thể, trung bình perMin lần mỗi phút, độ to nhân ngẫu nhiên trong gain.
 * regular (0…1): tiếng đều đặn (giọt nước nhỏ từ mái hiên…) — khoảng cách = trung bình × (1 ± regular) thay cho ngẫu nhiên kiểu Poisson.
 * mono: biến thể dựng một kênh (hai tai nghe như nhau, tốn nửa bộ nhớ — tiếng sấm). delay[v]: giây từ lúc đặt lịch tới lúc biến thể v bắt đầu kêu;
 * marks[v]: các khoảng [bắt đầu, kết thúc] (giây, tính từ lúc đặt lịch) báo ra ngoài để hình khớp với tiếng (ánh chớp trước tiếng sấm).
 */
export interface PoolSpec {
  sec: number; variants: Fill[]; perMin: number; gain?: readonly [number, number]; regular?: number;
  mono?: boolean; delay?: readonly number[]; marks?: readonly (readonly [number, number])[][];
}
/** Cơn to/nhỏ lúc chạy: độ to cả âm trôi ngẫu nhiên trong ±db dB, đổi hướng trung bình mỗi `every` giây (gió giật, mưa dày/thưa) — không lặp lại theo vòng lặp. */
export interface Swell { db: number; every: number }
export interface BedSpec { loops: LoopSpec[]; events?: PoolSpec[]; swell?: Swell }

export const XFADE_SEC = 0.4;
/** Tiếng lẻ đặt lịch trước bao xa (giây). Thẻ đang phát tiếng không bị trình duyệt hãm hẹn giờ; nếu bị hãm (thẻ nền lâu, trình duyệt khác)
    thì chỉ thưa tiếng lẻ, nền vẫn chạy. Đặt trước ít để bọt nước (218 lần/phút) không giữ hàng trăm nút chờ. */
export const EVENT_LOOKAHEAD = 10;
/** Bao lâu đặt lịch thêm một lần (giây) */
export const EVENT_PUMP = 2;

/** Nhường luồng một nhịp (MessageChannel: không bị trình duyệt hãm như setTimeout) — dựng âm dài ở luồng chính chia thành nhiều phần */
export const yieldMain = () => new Promise<void>(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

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
export function nextGap(rand: () => number, perMin: number, regular?: number): number {
  const mean = 60 / perMin;
  return regular === undefined ? mean * (0.25 + 0.75 * -Math.log(1 - rand())) : mean * (1 + regular * (rand() * 2 - 1));
}

/** Một tiếng lẻ đã lên lịch: lúc t (giây), biến thể v, độ to gain. */
export interface PlannedEvent { t: number; v: number; gain: number }
/** Lên lịch tiếng lẻ của một nhóm từ lúc `from` (tiếng đầu tiên) tới trước `to`. Trả về lịch và thời điểm tiếng kế tiếp (để đặt tiếp). */
export function planEvents(pool: { variants: ArrayLike<unknown>; perMin: number; gain?: readonly [number, number]; regular?: number }, from: number, to: number, rand: () => number): { events: PlannedEvent[]; next: number } {
  const [g0, g1] = pool.gain ?? [1, 1], events: PlannedEvent[] = [];
  let t = from;
  if (!pool.variants.length) return { events, next: Infinity };
  for (; t < to; t += nextGap(rand, pool.perMin, pool.regular)) events.push({ t, v: Math.floor(rand() * pool.variants.length), gain: g0 + (g1 - g0) * rand() });
  return { events, next: t };
}

/** Một điểm cơn: lúc t (giây) độ to cả âm đạt g (đi thẳng từ điểm trước tới). */
export interface SwellPoint { t: number; g: number }
/** Lên lịch cơn từ lúc `from` (điểm đầu) tới hết `to`: mỗi điểm cách nhau every × 0,6–1,4, độ to ngẫu nhiên trong ±db dB. */
export function planSwell(s: Swell, from: number, to: number, rand: () => number): { points: SwellPoint[]; next: number } {
  const points: SwellPoint[] = [];
  let t = from;
  for (; t < to; t += s.every * (0.6 + 0.8 * rand())) points.push({ t, g: Math.pow(10, s.db * (rand() * 2 - 1) / 20) });
  return { points, next: t };
}

/** Trộn sẵn `seconds` giây của một âm nền (các vòng lặp nối nhau + tiếng lẻ) — trang /dev/audio và test dùng để nghe, đo như lúc chạy thật. */
export function mixBed(spec: BedSpec, SR: number, seconds: number, rand: () => number, ch = 2): Float32Array[] {
  const n = Math.floor(seconds * SR), out = Array.from({ length: ch }, () => new Float32Array(n));
  for (const loop of spec.loops) {
    const L = renderLoop(loop, SR, ch);
    for (let c = 0; c < ch; c++) for (let i = 0; i < n; i++) out[c][i] += L[c][i % L[c].length];
  }
  for (const pool of spec.events ?? []) {
    const vars = pool.variants.map(f => renderOnce(pool.sec, f, SR, pool.mono ? 1 : ch));
    for (const e of planEvents(pool, nextGap(rand, pool.perMin, pool.regular), seconds, rand).events) {
      const s0 = Math.floor((e.t + (pool.delay?.[e.v] ?? 0)) * SR), v = vars[e.v];
      for (let c = 0; c < ch; c++) { const x = v[Math.min(c, v.length - 1)]; for (let i = 0; i < x.length && s0 + i < n; i++) out[c][s0 + i] += x[i] * e.gain; }
    }
  }
  if (spec.swell) {   // như Emitter: bắt đầu ở 1, đi thẳng tới từng điểm
    const pts = [{ t: 0, g: 1 }, ...planSwell(spec.swell, spec.swell.every, seconds + spec.swell.every * 2, rand).points];
    for (let k = 0; k + 1 < pts.length; k++) {
      const a = pts[k], b = pts[k + 1], s0 = Math.floor(a.t * SR), s1 = Math.min(n, Math.floor(b.t * SR));
      for (let i = s0; i < s1; i++) { const g = a.g + (b.g - a.g) * (i - s0) / (s1 - s0); for (let c = 0; c < ch; c++) out[c][i] *= g; }
    }
  }
  return out;
}
