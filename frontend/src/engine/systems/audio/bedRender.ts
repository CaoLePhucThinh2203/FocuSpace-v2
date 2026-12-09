/**
 * Dựng âm nền thành mảng mẫu (PRD v6.16): hàm thuần, không đụng Web Audio, không đụng DOM — chạy được trong Web Worker (bedWorker.ts),
 * ở luồng chính khi không có worker (bedBuilder.ts) và trong unit test. graph.ts bedFrom() chép kết quả vào AudioBuffer.
 */
import { ambience, type BedKey } from "./ambience";
import type { OutScene } from "../../data/rooms/out";
import { renderLoop, renderOnce, type BedSpec, type PoolSpec, type Swell } from "./bed";
import { createSynth } from "./synth";

/** Tên một âm nền: thời tiết, đồ vật của ba phòng ("beds.rain") hoặc khung cảnh Sân vườn ("scenes.beach") */
export type BedId = `beds.${BedKey}` | `scenes.${OutScene}`;
/** Nhóm tiếng lẻ đã dựng: mỗi biến thể một bộ đệm (mỗi kênh một mảng), cùng thông tin lên lịch như PoolSpec */
export type RenderedPool = Omit<PoolSpec, "variants" | "sec" | "mono"> & { variants: Float32Array[][] };
/** Âm nền đã dựng: mỗi vòng lặp một bộ đệm (mỗi kênh một mảng) + các nhóm tiếng lẻ + cơn to/nhỏ */
export interface RenderedBed { loops: Float32Array[][]; events: RenderedPool[]; swell?: Swell }

/**
 * Bảng âm nền dựng mới cho mỗi lần gọi: một số công thức (sóng biển…) giữ bộ đệm trung gian trong closure,
 * dùng lại bảng cũ thì bộ nhớ đó không bao giờ được giải phóng.
 */
export function bedSpec(id: BedId, SR: number): BedSpec {
  const amb = ambience(createSynth(SR)), [group, key] = id.split(".") as ["beds" | "scenes", string];
  const spec = (amb[group] as Record<string, BedSpec>)[key];
  if (!spec) throw new Error(`Không có âm nền ${id}`);
  return spec;
}

/** Dựng từng vòng lặp, từng biến thể tiếng lẻ; pause (nếu có) chạy giữa hai phần để nhường luồng chính. */
export async function renderSpec(spec: BedSpec, SR: number, pause?: () => Promise<void>): Promise<RenderedBed> {
  const loops: Float32Array[][] = [];
  for (const l of spec.loops) { loops.push(renderLoop(l, SR)); if (pause) await pause(); }
  const events: RenderedPool[] = [];
  for (const p of spec.events ?? []) {
    const variants: Float32Array[][] = [];
    for (const f of p.variants) { variants.push(renderOnce(p.sec, f, SR, p.mono ? 1 : 2)); if (pause) await pause(); }
    events.push({ variants, perMin: p.perMin, gain: p.gain, regular: p.regular, delay: p.delay, marks: p.marks });
  }
  return { loops, events, swell: spec.swell };
}

export const renderBed = (id: BedId, SR: number, pause?: () => Promise<void>): Promise<RenderedBed> => renderSpec(bedSpec(id, SR), SR, pause);

/** Các vùng nhớ của kết quả, để worker chuyển quyền sở hữu sang luồng chính thay vì chép */
export function transferList(r: RenderedBed): ArrayBuffer[] {
  const chs = [...r.loops, ...r.events.flatMap(p => p.variants)].flat();
  return [...new Set(chs.map(c => c.buffer as ArrayBuffer))];
}
