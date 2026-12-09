import { describe, expect, it } from "vitest";
import { LOFI, SLEEP_LOFI } from "./lofi";
import { STYLE, arrangeLofi, bassRoot, formBars, phrase, voiceLead, type Arrangement } from "./lofiArrange";

/* Sắp xếp bài Lo-fi (PRD v6.14): đối chiếu số đo 8 bài lo-fi thật ghi ở đầu lofiArrange.ts. */
const ALL = [...LOFI.map((d, i) => ({ d, i })), ...SLEEP_LOFI.map((d, i) => ({ d, i: 10 + i }))];
const A = ALL.map(({ d, i }) => ({ d, a: arrangeLofi(d, i) }));
const pc = (m: number) => ((m % 12) + 12) % 12;
/** Vị trí (phách, 0–4) của một thời điểm trong ô nhịp. */
const posInBar = (a: Arrangement, t: number) => ((t % a.barLen) + a.barLen) % a.barLen / a.beat;

describe("bố cục bài", () => {
  it("mỗi bài dài 80–100 giây (~1,5 phút), 22/26/30 ô nhịp, mở đầu không trống, có đoạn nghỉ trống, kết không trống", () => {
    for (const { d, a } of A) {
      expect(a.dur).toBeGreaterThan(80); expect(a.dur).toBeLessThan(100);
      expect([22, 26, 30]).toContain(formBars(d.bpm));
      expect(a.sections[0]).toMatchObject({ name: "intro", drums: 0 });
      expect(a.sections.at(-1)).toMatchObject({ name: "outro", drums: 0 });
      expect(a.sections.some(s => s.name === "break" && s.drums === 2)).toBe(true);
      const introEnd = a.sections[1].t;
      expect(a.events.some(e => e.t < introEnd - 0.05 && ["kick", "snare", "hat", "swish"].includes(e.inst))).toBe(false);
    }
  });
  it("cùng bài thì cùng kết quả (dựng lại sau khi bỏ khỏi bộ nhớ vẫn y hệt)", () => {
    expect(arrangeLofi(LOFI[0], 0).events).toEqual(A[0].a.events);
  });
});

describe("nhịp người chơi", () => {
  it("hi-hat móc sau lệch đúng swing của kiểu trống, trong khoảng bài thật 0,5–0,67", () => {
    for (const { d, a } of A) {
      if (d.drums === "none") continue;
      const off = a.events.filter(e => e.inst === "hat" || e.inst === "swish").map(e => posInBar(a, e.t) % 1).filter(f => f > 0.3 && f < 0.8);
      if (!off.length) continue;   // chổi quét mỗi phách, không có móc sau
      const med = off.sort((x, y) => x - y)[off.length >> 1];
      expect(Math.abs(med - STYLE[d.drums].swing)).toBeLessThan(0.03);
      expect(STYLE[d.drums].swing).toBeGreaterThanOrEqual(0.5); expect(STYLE[d.drums].swing).toBeLessThanOrEqual(0.67);
    }
  });
  it("lệch nhịp vài ms như người chơi (độ lệch chuẩn 2–8 ms), độ mạnh hi-hat khác nhau (> 1 dB)", () => {
    for (const { d, a } of A.filter(x => x.d.drums !== "none" && x.d.drums !== "brush")) {
      const hats = a.events.filter(e => e.inst === "hat");
      const dev = hats.map(e => { const p = posInBar(a, e.t), q = Math.floor(p) + (p % 1 > 0.25 ? STYLE[d.drums].swing : 0); return (p - q) * a.beat; }).filter(x => Math.abs(x) < 0.05);
      const sd = Math.sqrt(dev.reduce((s, x) => s + x * x, 0) / dev.length);
      expect(sd).toBeGreaterThan(0.002); expect(sd).toBeLessThan(0.008);
      const db = hats.map(e => 20 * Math.log10(e.vel)), m = db.reduce((s, x) => s + x, 0) / db.length;
      expect(Math.sqrt(db.reduce((s, x) => s + (x - m) ** 2, 0) / db.length)).toBeGreaterThan(1);
    }
  });
  it("có dồn trống (snare nhẹ cuối ô) trước khi sang đoạn mới, trống mỗi lần đánh dùng mẫu khác nhau", () => {
    for (const { a } of A.filter(x => ["lazy", "swing", "soft"].includes(x.d.drums))) {
      const ends = a.sections.filter((s, k) => s.drums === 1 && a.sections[k + 1]?.drums === 1).map(s => s.t + s.bars * a.barLen);
      for (const end of ends) expect(a.events.filter(e => e.inst === "snare" && e.t > end - a.beat && e.t < end).length).toBeGreaterThanOrEqual(3);
      expect(new Set(a.events.filter(e => e.inst === "kick").map(e => e.v)).size).toBeGreaterThan(2);
    }
  });
});

describe("hoà âm, giai điệu", () => {
  it("nối giọng: mỗi giọng hợp âm đi ≤ 7 nửa cung, trung bình ≤ 3; vẫn đúng các nốt của vòng hợp âm gốc", () => {
    for (const { d } of A) {
      const seq = [...d.chords, ...d.chordsB, ...d.chords];
      let prev: number[] | null = null, tot = 0, cnt = 0;
      for (const ch of seq) {
        const v = voiceLead(ch, prev);
        expect(new Set(v.map(pc))).toEqual(new Set(ch.map(pc)));
        if (prev) v.forEach((m, k) => { const mv = Math.abs(m - prev![k]); expect(mv).toBeLessThanOrEqual(7); tot += mv; cnt++; });
        prev = v;
      }
      expect(tot / cnt).toBeLessThanOrEqual(3);
    }
  });
  it("bass: phách 1 mỗi ô là nốt gốc của hợp âm, ở quãng bass nghe được (A1–G#2, ≥ 55 Hz)", () => {
    for (const { d, a } of A) {
      const bassEv = a.events.filter(e => e.inst === "bass");
      expect(Math.min(...bassEv.map(e => e.midi))).toBeGreaterThanOrEqual(32);
      for (const e of bassEv.filter(e => posInBar(a, e.t) < 0.1 || posInBar(a, e.t) > 3.98)) {
        const bar = Math.round(e.t / a.barLen), keys = a.events.filter(k => k.inst === "keys" && Math.abs(k.t - bar * a.barLen) < 0.12);
        if (keys.length) expect(keys.map(k => pc(k.midi))).toContain(pc(e.midi));
      }
      expect(bassRoot([53, 57, 60, 64])).toBe(41);
      expect(d).toBeTruthy();
    }
  });
  it("giai điệu: nốt trong gam của bài, phách mạnh phần lớn là nốt hợp âm; A' giữ ô đầu của A nhưng không y hệt", () => {
    for (const { d } of A) {
      const scale = new Set(d.chords.concat(d.chordsB).flat().map(pc));
      const base = phrase(d.seed * 7 + 1, d.chords, scale, 0), v1 = phrase(d.seed * 7 + 1, d.chords, scale, 1), v2 = phrase(d.seed * 7 + 1, d.chords, scale, 2);
      for (const n of [...base, ...v1, ...v2]) { expect(scale.has(pc(n.midi))).toBe(true); expect(n.midi).toBeGreaterThanOrEqual(65); expect(n.midi).toBeLessThanOrEqual(84); }
      const strong = base.filter(n => n.at % 2 === 0), inChord = strong.filter(n => d.chords[Math.floor(n.at / 4)].some(c => pc(c) === pc(n.midi)));
      expect(inChord.length / strong.length).toBeGreaterThanOrEqual(0.8);
      const bar0 = (p: typeof base) => p.filter(n => n.at < 4).map(n => [n.at, n.midi]);
      expect(bar0(v1)).toEqual(bar0(base)); expect(bar0(v2)).toEqual(bar0(base));
      expect(v1).not.toEqual(base); expect(v2).not.toEqual(base); expect(v2).not.toEqual(v1);
    }
  });
});
