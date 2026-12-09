import { describe, expect, it } from "vitest";
import { ambience } from "./ambience";
import { renderLoop, renderOnce } from "./bed";
import { bedSpec, renderBed, transferList, type BedId } from "./bedRender";
import { createSynth } from "./synth";

/* Dựng âm nền ngoài Web Audio (PRD v6.16). Tần số lấy mẫu thấp cho nhanh: công thức không đổi theo tần số lấy mẫu. */
const SR = 8000;
const same = (a: Float32Array[], b: Float32Array[]) => a.length === b.length && a.every((x, c) => x.length === b[c].length && x.every((v, i) => v === b[c][i]));

describe("bedRender — dựng âm nền thành mảng mẫu", () => {
  it.each(["beds.rain", "beds.storm", "scenes.beach"] as BedId[])("%s: trùng từng mẫu với cách dựng cũ (renderLoop / renderOnce)", async id => {
    const r = await renderBed(id, SR), [g, k] = id.split(".");
    const spec = (ambience(createSynth(SR)) as unknown as Record<string, Record<string, ReturnType<typeof bedSpec>>>)[g][k];
    expect(r.loops.length).toBe(spec.loops.length);
    spec.loops.forEach((l, i) => expect(same(r.loops[i], renderLoop(l, SR))).toBe(true));
    expect(r.events.length).toBe(spec.events?.length ?? 0);
    (spec.events ?? []).forEach((p, j) => {
      const q = r.events[j];
      expect(q.variants.length).toBe(p.variants.length);
      expect(same(q.variants[0], renderOnce(p.sec, p.variants[0], SR, p.mono ? 1 : 2))).toBe(true);
      expect([q.perMin, q.gain, q.regular, q.delay, q.marks]).toEqual([p.perMin, p.gain, p.regular, p.delay, p.marks]);
    });
    expect(r.swell).toEqual(spec.swell);
  });

  it("sấm một kênh, giữ lịch chớp (marks) và độ trễ tiếng sấm", async () => {
    const thunder = (await renderBed("beds.storm", SR)).events.find(p => p.marks)!;
    expect(thunder.variants.every(v => v.length === 1)).toBe(true);
    expect(thunder.delay!.length).toBe(thunder.variants.length);
  });

  it("nhường luồng giữa từng vòng lặp, từng biến thể", async () => {
    let n = 0;
    const spec = bedSpec("beds.fire", SR), r = await renderBed("beds.fire", SR, async () => { n++; });
    expect(n).toBe(spec.loops.length + (spec.events ?? []).reduce((s, p) => s + p.variants.length, 0));
    expect(r.loops.length).toBe(spec.loops.length);
  });

  it("transferList: mỗi mảng một vùng nhớ riêng, không bỏ sót", async () => {
    const r = await renderBed("beds.storm", SR), chs = [...r.loops, ...r.events.flatMap(p => p.variants)].flat();
    expect(transferList(r).length).toBe(chs.length);
  });

  it("tên âm không có thì báo lỗi", () => {
    expect(() => bedSpec("beds.khong-co" as BedId, SR)).toThrow();
  });
});
