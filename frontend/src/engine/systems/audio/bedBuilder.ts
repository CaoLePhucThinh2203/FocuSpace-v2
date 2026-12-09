/**
 * Hàng đợi dựng âm nền (PRD v6.16): mỗi lần dựng một âm ở Web Worker (bedWorker.ts), âm ưu tiên cao (phòng đang đứng) dựng trước.
 * Xin lại âm đang chờ thì dùng chung một lần dựng (và nâng ưu tiên nếu cao hơn); prune() rút các âm không còn cần khỏi hàng chờ.
 * Trình duyệt không tạo được worker (hoặc worker lỗi khi tải) thì dựng ở luồng chính, nhường luồng sau mỗi vòng lặp / biến thể.
 */
import { yieldMain } from "./bed";
import { renderBed, type BedId, type RenderedBed } from "./bedRender";
import type { BedJob, BedReply } from "./bedWorker";

/** Phần của Worker mà hàng đợi dùng (test thay bằng worker giả) */
export interface WorkerLike {
  postMessage(m: BedJob): void;
  onmessage: ((e: { data: BedReply }) => void) | null;
  onerror: ((e: unknown) => void) | null;
}
export interface BedBuilderOpts {
  makeWorker?: () => WorkerLike | null;
  /** Dựng ở luồng chính khi không có worker */
  renderMain?: (bed: BedId, SR: number) => Promise<RenderedBed>;
  onError?: (msg: string) => void;
}
/** null: âm bị rút khỏi hàng chờ trước khi dựng */
export type BedResult = RenderedBed | null;
interface Entry { bed: BedId; pri: number; seq: number; promise: Promise<BedResult>; resolve: (r: BedResult) => void; reject: (e: Error) => void }

function defaultWorker(): WorkerLike | null {
  if (typeof Worker === "undefined") return null;
  try { return new Worker(new URL("./bedWorker.ts", import.meta.url), { type: "module" }) as unknown as WorkerLike; } catch { return null; }
}

export function createBedBuilder(SR: number, opts: BedBuilderOpts = {}) {
  const renderMain = opts.renderMain ?? ((bed: BedId, sr: number) => renderBed(bed, sr, yieldMain));
  let worker: WorkerLike | null | undefined;   // undefined: chưa tạo (tạo ở lần dựng đầu)
  const queue: Entry[] = [], idleWaiters: (() => void)[] = [];
  let running: Entry | null = null, seq = 0, jobId = 0;

  function getWorker(): WorkerLike | null {
    if (worker === undefined) {
      worker = (opts.makeWorker ?? defaultWorker)();
      if (worker) worker.onerror = e => { opts.onError?.(`bed_worker: ${String((e as { message?: string })?.message ?? e)}`); worker = null; if (running) runMain(running); };
    }
    return worker;
  }
  function finish(e: Entry, r: RenderedBed | null, err?: Error): void {
    if (running !== e) return;   // worker lỗi giữa chừng, việc đã chuyển sang luồng chính
    running = null;
    if (err) { opts.onError?.(`bed_build ${e.bed}: ${err.message}`); e.reject(err); } else e.resolve(r);
    next();
  }
  function runMain(e: Entry): void { renderMain(e.bed, SR).then(r => finish(e, r), err => finish(e, null, err instanceof Error ? err : new Error(String(err)))); }
  function next(): void {
    if (running) return;
    if (!queue.length) { idleWaiters.splice(0).forEach(f => f()); return; }
    queue.sort((a, b) => b.pri - a.pri || a.seq - b.seq);
    const e = running = queue.shift()!, w = getWorker();
    if (!w) { runMain(e); return; }
    const id = ++jobId;
    w.onmessage = ({ data }) => { if (data.id !== id) return; if (data.ok) finish(e, data.r); else finish(e, null, new Error(data.err)); };
    w.postMessage({ id, bed: e.bed, SR });
  }

  /** Xin dựng một âm; pri cao dựng trước. Âm đang chờ / đang dựng thì trả lại đúng lời hứa đó. */
  function build(bed: BedId, pri = 0): Promise<BedResult> {
    if (running?.bed === bed) return running.promise;
    const q = queue.find(x => x.bed === bed);
    if (q) { q.pri = Math.max(q.pri, pri); return q.promise; }
    let resolve!: (r: BedResult) => void, reject!: (e: Error) => void;
    const promise = new Promise<BedResult>((a, b) => { resolve = a; reject = b; });
    queue.push({ bed, pri, seq: seq++, promise, resolve, reject });
    queueMicrotask(next);   // gom các lần xin trong cùng một lượt rồi mới chọn âm ưu tiên nhất
    return promise;
  }
  /** Rút khỏi hàng chờ các âm không còn cần (âm đang dựng thì để dựng xong) */
  function prune(keep: (bed: BedId) => boolean): void {
    for (let i = queue.length - 1; i >= 0; i--) if (!keep(queue[i].bed)) queue.splice(i, 1)[0].resolve(null);
    if (!running && !queue.length) next();
  }
  /** Chờ tới khi không còn âm nào đang dựng hay đang chờ */
  function idle(): Promise<void> { return running || queue.length ? new Promise(r => idleWaiters.push(r)) : Promise.resolve(); }
  const busy = (bed: BedId): boolean => running?.bed === bed || queue.some(x => x.bed === bed);

  return { build, prune, idle, busy };
}
export type BedBuilder = ReturnType<typeof createBedBuilder>;
