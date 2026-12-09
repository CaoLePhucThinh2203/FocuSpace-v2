/**
 * Sắp xếp một bài Lo-fi (GĐ4, PRD v6.14) — hàm thuần: từ LofiDef ra danh sách nốt/tiếng trống có thời điểm, độ mạnh, độ dài.
 * lofi.ts phát danh sách này bằng mẫu âm của lofiInstruments.ts.
 *
 * Đo 8 bài lo-fi thật (Purrple Cat, Wikimedia Commons, CC BY 4.0):
 * - Nhịp 73–90 BPM; hi-hat móc đôi đều (swing 0,5) tới swing nặng (~0,67: móc sau rơi vào 2/3 phách); 2,5–4,8 tiếng hi-hat mỗi giây.
 * - Bài dài 2,5–3,5 phút; ở đây ~1,5 phút (đã chốt) theo bố cục mở đầu – A – B – A' – nghỉ trống – B' – A'' – kết.
 * Người chơi thật: lệch nhịp vài ms, mạnh nhẹ khác nhau, snare hơi trễ ("lười"), có nốt lót và đoạn dồn trống trước khi sang đoạn mới.
 */
import { rng } from "../../core/pixel";
import type { LofiDef } from "./lofi";

export type Inst = "keys" | "bass" | "lead" | "kick" | "snare" | "hat" | "ohat" | "brush" | "swish";
/** Một nốt/tiếng: t, len giây; vel 0–1; v: biến thể mẫu (trống mỗi lần đánh hơi khác). */
export interface Ev { t: number; inst: Inst; midi: number; vel: number; len: number; v: number }
export interface Section { name: string; t: number; bars: number; drums: 0 | 1 | 2 }
export interface Arrangement { beat: number; barLen: number; dur: number; swing: number; sections: Section[]; events: Ev[] }

/** Theo kiểu trống: swing (vị trí móc sau trong phách) và độ trễ của snare (giây). */
export const STYLE: Record<string, { swing: number; layback: number }> = {
  lazy: { swing: 0.6, layback: 0.012 }, swing: { swing: 0.66, layback: 0.008 }, soft: { swing: 0.56, layback: 0.006 },
  brush: { swing: 0.62, layback: 0 }, none: { swing: 0.58, layback: 0 },
};

/* Các đoạn: prog = vòng hợp âm; drums 0 không trống, 1 đủ, 2 nhẹ (chỉ hi-hat/chổi); mel = chủ đề giai điệu, vari = biến tấu thứ mấy. */
interface Part { name: string; bars: number; prog: "A" | "B"; drums: 0 | 1 | 2; mel: "" | "a" | "b"; vari: number; level: number }
const PART: Record<string, Part> = {
  intro: { name: "intro", bars: 2, prog: "A", drums: 0, mel: "", vari: 0, level: 0.8 },
  A:  { name: "A",  bars: 4, prog: "A", drums: 1, mel: "a", vari: 0, level: 1 },
  B:  { name: "B",  bars: 4, prog: "B", drums: 1, mel: "b", vari: 0, level: 1 },
  A2: { name: "A2", bars: 4, prog: "A", drums: 1, mel: "a", vari: 1, level: 1 },
  brk: { name: "break", bars: 2, prog: "A", drums: 2, mel: "", vari: 0, level: 0.85 },
  B2: { name: "B2", bars: 4, prog: "B", drums: 1, mel: "b", vari: 1, level: 1 },
  A3: { name: "A3", bars: 4, prog: "A", drums: 1, mel: "a", vari: 2, level: 1 },
  B3: { name: "B3", bars: 4, prog: "B", drums: 1, mel: "b", vari: 2, level: 1 },
  outro: { name: "outro", bars: 2, prog: "A", drums: 0, mel: "", vari: 0, level: 0.7 },
};
const FORMS: Record<number, string[]> = {
  22: ["intro", "A", "B", "A2", "brk", "B2", "outro"],
  26: ["intro", "A", "B", "A2", "brk", "B2", "A3", "outro"],
  30: ["intro", "A", "B", "A2", "brk", "B2", "A3", "B3", "outro"],
};
/** Độ dài mong muốn (giây): chọn bố cục 22/26/30 ô nhịp cho gần nhất. */
export const TARGET_SEC = 90;
export function formBars(bpm: number): number {
  return [22, 26, 30].reduce((a, b) => (Math.abs(b * 240 / bpm - TARGET_SEC) < Math.abs(a * 240 / bpm - TARGET_SEC) ? b : a));
}

/** Nối giọng hợp âm: chọn thế đảo (cùng các nốt, đổi quãng tám) gần thế trước nhất — các giọng đi ngắn, êm như người đàn. */
export function voiceLead(ch: number[], prev: number[] | null, lo = 50, hi = 74): number[] {
  const pcs = ch.map(m => ((m % 12) + 12) % 12), cands: number[][] = [];
  for (let inv = 0; inv < pcs.length; inv++) {
    for (let base = lo; base < lo + 12; base++) {
      if (base % 12 !== pcs[inv]) continue;
      const v = [base];
      for (let k = 1; k < pcs.length; k++) { const pc = pcs[(inv + k) % pcs.length], p = v[k - 1]; v.push(p + (((pc - p) % 12 + 12) % 12 || 12)); }
      if (v[v.length - 1] <= hi) cands.push(v);
    }
  }
  const cost = (v: number[]) => (prev ? v.reduce((s, m, k) => s + Math.abs(m - prev[k]), 0) : Math.abs(v.reduce((a, b) => a + b, 0) / v.length - 60));
  return cands.reduce((a, b) => (cost(b) < cost(a) ? b : a), cands[0] ?? ch);
}

/** Nốt gốc hợp âm (nốt đầu trong định nghĩa) đặt vào quãng bass A1–G#2. */
export const bassRoot = (ch: number[]): number => 33 + ((((ch[0] - 33) % 12) + 12) % 12);

/* Mẫu tiết tấu (phách bắt đầu, độ dài theo phách). */
const KEYS_PAT: [number, number][][] = [[[0, 3.9]], [[0, 2.4], [2.5, 1.4]], [[0, 1.4], [1.5, 2.4]], [[0, 3], [3.5, 0.45]]];
const BASS_PAT: [number, number, "R" | "5" | "8" | "A"][][] = [
  [[0, 1.5, "R"], [2, 1.5, "R"]], [[0, 2.4, "R"], [2.5, 0.5, "5"], [3, 0.9, "R"]],
  [[0, 1.4, "R"], [1.5, 0.5, "8"], [2, 1.4, "R"], [3.5, 0.45, "A"]], [[0, 3.4, "R"], [3.5, 0.45, "A"]],
];
const MEL_PAT: [number, number][][] = [
  [[0, 1.5], [1.5, 0.5], [2, 2]], [[0.5, 0.5], [1, 1], [2.5, 1.5]], [[0, 0.75], [0.75, 0.75], [1.5, 2.5]],
  [[0, 2], [2.5, 0.5], [3, 1]], [[1, 0.5], [1.5, 0.5], [2, 1], [3, 1]],
];
const MEL_END: [number, number][][] = [[[0, 3.5]], [[0, 1], [1, 3]], [[0.5, 0.5], [1, 3]]];

/** Nhiễu chuẩn (Box–Muller). */
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/**
 * Giai điệu một đoạn 4 ô nhịp. Chủ đề (motif) cố định theo `seed`; biến tấu `vari` giữ ô nhịp đầu, viết lại ô nhịp cuối (vari 1)
 * hoặc ô 2 và 4 (vari 2) — nghe ra cùng một chủ đề nhưng không lặp y hệt. Phách mạnh rơi vào nốt trong hợp âm; còn lại đi bậc trong gam.
 */
export function phrase(seed: number, chords: number[][], scale: Set<number>, vari: number): { at: number; midi: number; len: number; vel: number }[] {
  const LO = 65, HI = 84, notes: number[] = [];
  for (let m = 55; m <= 96; m++) if (scale.has(m % 12)) notes.push(m);
  const changed = vari === 1 ? [3] : vari === 2 ? [1, 3] : [];
  const out: { at: number; midi: number; len: number; vel: number }[] = [];
  let cur = 0;
  for (let b = 0; b < 4; b++) {
    const r = rng(seed * 100 + b + (changed.includes(b) ? 1000 * vari : 0)), ch = chords[b % chords.length];
    const tones: number[] = []; for (let m = LO; m <= HI; m++) if (ch.some(c => (c - m) % 12 === 0)) tones.push(m);
    const nearestTone = (x: number) => tones.reduce((a, t) => (Math.abs(t - x) < Math.abs(a - x) ? t : a), tones[0]);
    if (!cur) cur = nearestTone(74);
    const pat = b === 3 ? MEL_END[Math.floor(r() * MEL_END.length)] : MEL_PAT[Math.floor(r() * MEL_PAT.length)];
    pat.forEach(([at, len], k) => {
      const last = b === 3 && k === pat.length - 1;
      if (last) cur = nearestTone(cur);   // kết câu trên nốt hợp âm
      else if (at % 2 === 0) cur = nearestTone(cur + Math.round((r() - 0.5) * 6));
      else {
        const i = notes.indexOf(cur) >= 0 ? notes.indexOf(cur) : notes.findIndex(m => m >= cur);
        const step = r() < 0.12 ? 0 : (r() < 0.5 ? -1 : 1) * (r() < 0.75 ? 1 : 2);
        let j = i + step; if (notes[j] > HI || notes[j] < LO) j = i - step;
        cur = notes[Math.max(0, Math.min(notes.length - 1, j))];
      }
      out.push({ at: b * 4 + at, midi: cur, len, vel: 0.6 + (k === 0 ? 0.08 : 0) + (r() - 0.5) * 0.12 });
    });
  }
  return out;
}

/** Tiếng trống một ô nhịp: [phách, nhạc cụ, độ mạnh]. light: đoạn nghỉ trống (chỉ hi-hat/chổi); fill: dồn trống trước đoạn mới. */
function drumBar(style: string, r: () => number, bar: number, light: boolean, fill: boolean): [number, Inst, number][] {
  const h: [number, Inst, number][] = [], hats = (a: number, b: number) => { for (let p = 0; p < 4; p += 0.5) h.push([p, "hat", (p % 1 ? b : a) + (r() - 0.5) * 0.12]); };
  if (style === "none") return h;
  if (style === "brush") {
    for (let p = 0; p < 4; p++) h.push([p, "swish", 0.5 + (r() - 0.5) * 0.15]);
    if (!light) { h.push([0, "kick", 0.4], [1, "brush", 0.45], [3, "brush", 0.45]); if (r() < 0.3) h.push([2.5, "brush", 0.25]); }
    return h;
  }
  if (style === "lazy") {
    hats(0.5, 0.32); if (light) return h;
    const k = r(); h.push([0, "kick", 0.9], ...(k < 0.5 ? [[2.5, "kick", 0.75]] : k < 0.8 ? [[2, "kick", 0.8]] : [[1.5, "kick", 0.6], [2.5, "kick", 0.7]]) as [number, Inst, number][]);
    h.push([1, "snare", 0.75], [3, "snare", 0.75]); if (r() < 0.25) h.push([r() < 0.5 ? 1.75 : 3.75, "snare", 0.22]);
  } else if (style === "swing") {
    hats(0.5, 0.35); if (bar % 2 === 1) { h.splice(h.findIndex(x => x[0] === 3.5), 1); h.push([3.5, "ohat", 0.4]); }
    if (light) return h;
    h.push([0, "kick", 0.85], [2, "kick", 0.8], [1, "snare", 0.72], [3, "snare", 0.72]); if (r() < 0.3) h.push([3.5, "kick", 0.55]);
  } else {   // soft: nửa nhịp, snare (gõ vành) ở phách 3
    hats(0.3, 0.2); if (light) return h;
    h.push([0, "kick", 0.7], [2, "snare", 0.55]); if (r() < 0.4) h.push([2.5, "kick", 0.4]);
  }
  if (fill) [3.25, 3.5, 3.75].forEach((p, i) => h.push([p, "snare", 0.25 + 0.1 * i]));
  return h;
}

/** Sắp xếp cả bài. idx: số thứ tự bài (hạt ngẫu nhiên riêng). */
export function arrangeLofi(def: LofiDef, idx: number): Arrangement {
  const beat = 60 / def.bpm, barLen = 4 * beat, st = STYLE[def.drums] ?? STYLE.none, swing = st.swing;
  const parts = FORMS[formBars(def.bpm)].map(k => PART[k]), r = rng(700 + idx * 31 + def.seed);
  const scale = new Set(def.chords.concat(def.chordsB).flat().map(m => m % 12));
  const sw = (p: number) => { const b = Math.floor(p), f = p - b; return b + (Math.abs(f - 0.5) < 1e-9 ? swing : f); };   // móc sau lệch theo swing
  const events: Ev[] = [], sections: Section[] = [];
  const add = (t: number, inst: Inst, midi: number, vel: number, len: number, v = 0) => events.push({ t: Math.max(0, t), inst, midi, vel: Math.max(0.05, Math.min(1, vel)), len, v });
  let bar = 0, prevVoicing: number[] | null = null, dv = 0;
  parts.forEach((p, pi) => {
    const t0 = bar * barLen, prog = p.prog === "B" ? def.chordsB : def.chords, next = parts[pi + 1];
    sections.push({ name: p.name, t: t0, bars: p.bars, drums: p.drums });
    const chordAt = (i: number) => (p.name === "outro" ? prog[i ? 0 : 2] : prog[i % 4]);
    if (p.mel) {
      const mel = phrase(def.seed * 7 + (p.mel === "a" ? 1 : 2), [0, 1, 2, 3].map(chordAt), scale, p.vari);
      mel.forEach(n => add(t0 + sw(n.at) * beat + gauss(r) * 0.008, "lead", n.midi, n.vel * p.level, n.len * beat * 0.95));
    }
    for (let i = 0; i < p.bars; i++, bar++) {
      const tb = bar * barLen, ch = chordAt(i), nextCh = i + 1 < p.bars ? chordAt(i + 1) : next ? (next.prog === "B" ? def.chordsB : def.chords)[0] : def.chords[0];
      const lastBar = p.name === "outro" && i === p.bars - 1;
      // phím điện: hợp âm rải nhẹ từ dưới lên (10–25 ms mỗi nốt), nốt trên cùng rõ hơn
      const voicing = voiceLead(ch, prevVoicing); prevVoicing = voicing;
      const kp = p.name === "intro" || p.name === "outro" ? KEYS_PAT[0] : KEYS_PAT[Math.floor(r() * KEYS_PAT.length)];
      kp.forEach(([at, len], j) => {
        const strum = 0.01 + 0.015 * r(), base = (j ? 0.45 : 0.55) + (r() - 0.5) * 0.1, t = tb + sw(at) * beat + gauss(r) * 0.006;
        voicing.forEach((m, k) => add(t + k * strum, "keys", m, (base + (k === voicing.length - 1 ? 0.06 : 0)) * p.level, (lastBar ? 6 : len) * beat));
      });
      // bass: nốt gốc ở phách 1; nốt 5, quãng tám, nốt dẫn sang hợp âm sau
      if (p.name !== "intro") {
        const R = bassRoot(ch), fifth = ch.map(m => ((m - ch[0]) % 12 + 12) % 12).find(x => x >= 6 && x <= 8) ?? 7, nr = bassRoot(nextCh);
        const bp = p.name === "outro" || p.drums === 2 ? [[0, lastBar ? 6 : 3.9, "R"]] as typeof BASS_PAT[0] : BASS_PAT[Math.floor(r() * BASS_PAT.length)];
        bp.forEach(([at, len, k]) => add(tb + sw(at) * beat + gauss(r) * 0.005, "bass", k === "R" ? R : k === "5" ? R + fifth : k === "8" ? R + 12 : nr + (r() < 0.5 ? -1 : 1),
          (0.75 + (r() - 0.5) * 0.1) * p.level, len * beat));
      }
      // trống
      if (p.drums) {
        const fill = i === p.bars - 1 && !!next && next.drums === 1 && p.drums === 1;
        drumBar(def.drums, r, bar, p.drums === 2, fill).forEach(([at, inst, vel]) =>
          add(tb + sw(at) * beat + gauss(r) * 0.004 + (inst === "snare" && vel > 0.4 ? st.layback : 0), inst, 0, vel * p.level, 0, dv++ % 4));
      }
    }
  });
  events.sort((a, b) => a.t - b.t);
  return { beat, barLen, dur: bar * barLen, swing, sections, events };
}
