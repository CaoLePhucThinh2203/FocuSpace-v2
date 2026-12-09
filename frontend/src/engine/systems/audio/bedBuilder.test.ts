import { describe, expect, it, vi } from "vitest";
import { createBedBuilder, type WorkerLike } from "./bedBuilder";
import type { BedId, RenderedBed } from "./bedRender";
import type { BedJob } from "./bedWorker";

/* Hàng đợi dựng âm nền (PRD v6.16) với worker giả: test tự trả lời từng việc. */
const R = (tag: number): RenderedBed => ({ loops: [[new Float32Array([tag])]], events: [] });
function fakeWorker() {
  const jobs: BedJob[] = [];
  const w: WorkerLike & { jobs: BedJob[]; reply(ok?: boolean): void } = {
    jobs, onmessage: null, onerror: null,
    postMessage(m) { jobs.push(m); },
    reply(ok = true) { const j = jobs[jobs.length - 1]; w.onmessage!({ data: ok ? { id: j.id, ok: true, r: R(j.id) } : { id: j.id, ok: false, err: "hỏng" } }); },
  };
  return w;
}
const tick = () => new Promise(r => setTimeout(r, 0));
const beds = (w: { jobs: BedJob[] }) => w.jobs.map(j => j.bed);

describe("bedBuilder — hàng đợi dựng âm nền", () => {
  it("dựng lần lượt, âm ưu tiên cao trước; cùng ưu tiên thì xin trước dựng trước", async () => {
    const w = fakeWorker(), b = createBedBuilder(48000, { makeWorker: () => w });
    const pa = b.build("beds.rain", 0), pb = b.build("beds.fire", 2), pc = b.build("beds.wind", 1), pd = b.build("beds.cat", 1);
    await tick(); expect(beds(w)).toEqual(["beds.fire"]); expect(w.jobs[0].SR).toBe(48000);
    w.reply(); await tick(); w.reply(); await tick(); w.reply(); await tick(); w.reply();
    expect(beds(w)).toEqual(["beds.fire", "beds.wind", "beds.cat", "beds.rain"]);
    for (const p of [pa, pb, pc, pd]) expect(await p).not.toBeNull();
  });

  it("xin lại âm đang chờ / đang dựng: dùng chung một lần dựng, ưu tiên nâng lên", async () => {
    const w = fakeWorker(), b = createBedBuilder(48000, { makeWorker: () => w });
    const p1 = b.build("beds.rain"); b.build("beds.fire"); b.build("beds.wind");
    await tick();
    expect(b.build("beds.rain")).toBe(p1);   // đang dựng
    b.build("beds.wind", 5);                   // đang chờ: nâng ưu tiên, vượt "fire"
    w.reply(); await tick();
    expect(beds(w)).toEqual(["beds.rain", "beds.wind"]);
  });

  it("prune rút âm không còn cần khỏi hàng chờ (trả null), âm đang dựng vẫn dựng xong", async () => {
    const w = fakeWorker(), b = createBedBuilder(48000, { makeWorker: () => w });
    const pr = b.build("beds.rain"), pf = b.build("beds.fire"), pw = b.build("beds.wind");
    await tick();
    b.prune(bed => bed === "beds.wind");
    expect(await pf).toBeNull();
    expect(b.busy("beds.rain")).toBe(true); expect(b.busy("beds.fire")).toBe(false);
    w.reply(); await tick(); w.reply();
    expect(await pr).not.toBeNull(); expect(await pw).not.toBeNull();
    expect(beds(w)).toEqual(["beds.rain", "beds.wind"]);
  });

  it("không có worker: dựng ở luồng chính", async () => {
    const renderMain = vi.fn(async () => R(7)), b = createBedBuilder(48000, { makeWorker: () => null, renderMain });
    expect(await b.build("scenes.beach")).toEqual(R(7));
    expect(renderMain).toHaveBeenCalledWith("scenes.beach", 48000);
  });

  it("dựng lỗi: lời hứa bị từ chối, báo lỗi, âm sau vẫn dựng", async () => {
    const w = fakeWorker(), onError = vi.fn(), b = createBedBuilder(48000, { makeWorker: () => w, onError });
    const p1 = b.build("beds.rain"), p2 = b.build("beds.fire");
    p1.catch(() => {});
    await tick(); w.reply(false); await tick();
    await expect(p1).rejects.toThrow("hỏng");
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("beds.rain"));
    w.reply(); expect(await p2).not.toBeNull();
  });

  it("worker lỗi khi tải: việc đang dựng và các việc sau chuyển sang luồng chính", async () => {
    const w = fakeWorker(), renderMain = vi.fn(async (bed: BedId) => R(bed.length)), onError = vi.fn();
    const b = createBedBuilder(48000, { makeWorker: () => w, renderMain, onError });
    const p1 = b.build("beds.rain"), p2 = b.build("beds.fire");
    await tick(); w.onerror!({ message: "không tải được" });
    expect(await p1).toEqual(R(9)); expect(await p2).toEqual(R(9));
    expect(renderMain.mock.calls.map(c => c[0])).toEqual(["beds.rain", "beds.fire"]);
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("không tải được"));
  });

  it("idle: chờ tới khi hàng đợi trống", async () => {
    const w = fakeWorker(), b = createBedBuilder(48000, { makeWorker: () => w });
    await b.idle();
    b.build("beds.rain"); let done = false; b.idle().then(() => { done = true; });
    await tick(); expect(done).toBe(false);
    w.reply(); await tick(); expect(done).toBe(true);
  });
});
