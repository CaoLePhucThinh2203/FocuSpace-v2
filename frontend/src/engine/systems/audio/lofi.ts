/**
 * Nhạc Lo-fi sinh thủ tục: mỗi bài là một bản hoàn chỉnh khoảng 1 phút (mở đầu – A – B – A – kết), dựng bằng OfflineAudioContext.
 * Chép nguyên từ engine cũ (roomEngine.js, đã xoá ở Bước 4e) (Bước 4c).
 */
import { rng } from "../../core/pixel";

/** chords: vòng hợp âm đoạn A; chordsB: vòng hợp âm đoạn B; lead: tiếng giai điệu; drums: kiểu trống; seed: giai điệu riêng của bài. */
export interface LofiDef { name: string; bpm: number; seed: number; lead: string; drums: string; chords: number[][]; chordsB: number[][] }

export const LOFI: LofiDef[] = [
  { name: "Chiều mưa",     bpm: 72, seed: 1, lead: "keys",  drums: "lazy",
    chords: [[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]], chordsB: [[50,53,57,60],[55,59,62,65],[52,55,59,62],[57,60,64,67]] },
  { name: "Cà phê sáng",   bpm: 80, seed: 2, lead: "flute", drums: "swing",
    chords: [[57,60,64,67],[50,54,57,60],[55,59,62,66],[48,52,55,59]], chordsB: [[52,55,59,62],[57,60,64,67],[50,53,57,60],[55,59,62,66]] },
  { name: "Đêm thư viện",  bpm: 66, seed: 3, lead: "bell",  drums: "soft",
    chords: [[50,53,57,60],[55,59,62,65],[48,52,55,59],[57,61,64,67]], chordsB: [[53,57,60,64],[52,55,59,62],[50,53,57,60],[57,61,64,67]] },
];
/** Nhạc Lofi Sleep (đĩa than): nhịp chậm, hợp âm trầm, trống rất nhẹ */
export const SLEEP_LOFI: LofiDef[] = [
  { name: "Ru đêm",   bpm: 58, seed: 11, lead: "bell",  drums: "brush",
    chords: [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 55]], chordsB: [[41, 45, 48, 52], [43, 47, 50, 55], [40, 43, 47, 50], [45, 48, 52, 55]] },
  { name: "Trăng non", bpm: 62, seed: 12, lead: "keys",  drums: "brush",
    chords: [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 59], [45, 48, 52, 55]], chordsB: [[46, 50, 53, 57], [48, 52, 55, 59], [43, 46, 50, 53], [45, 49, 52, 55]] },
  { name: "Gió khẽ",  bpm: 54, seed: 13, lead: "flute", drums: "none",
    chords: [[45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 53], [40, 44, 47, 52]], chordsB: [[41, 45, 48, 52], [43, 47, 50, 53], [45, 48, 52, 55], [40, 44, 47, 52]] },
];
/* Bố cục bài (số ô nhịp): mở đầu không trống → A → B → A → kết dịu dần */
const LOFI_FORM: { bars: number; prog: "A" | "B"; drums: number; mel: "" | "a" | "b"; intro?: boolean; outro?: boolean }[] = [
  { bars: 2, prog: "A", drums: 0, mel: "",  intro: true },
  { bars: 4, prog: "A", drums: 1, mel: "a" },
  { bars: 4, prog: "B", drums: 1, mel: "b" },
  { bars: 4, prog: "A", drums: 1, mel: "a" },
  { bars: 2, prog: "A", drums: 0, mel: "",  outro: true },
];
type Tone = (f: number, t: number, len: number) => void;

/** Dựng một bài; crackle: tiếng rè rãnh đĩa (chỉ đĩa than). Trình duyệt không có OfflineAudioContext thì trả null. */
export async function renderLofi(def: LofiDef, idx: number, crackle: boolean, SR: number): Promise<AudioBuffer | null> {
  const OAC: typeof OfflineAudioContext | undefined = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!OAC) return null;
  const beat = 60 / def.bpm, barLen = beat * 4, nBars = LOFI_FORM.reduce((n, sec) => n + sec.bars, 0), dur = barLen * nBars;
  const oc = new OAC(2, Math.floor(dur * SR), SR);
  const out = oc.createGain(); out.gain.value = 0.5;
  const lp = oc.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2200; lp.connect(out); out.connect(oc.destination);
  const r = rng(300 + idx);
  const noise = oc.createBuffer(1, SR, SR); { const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1; }
  const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  const tone = (f: number, t: number, len: number, a: number, type: OscillatorType = "sine", vib = 0) => {
    const o = oc.createOscillator(); o.type = type; o.frequency.value = f;
    if (vib) { const l = oc.createOscillator(), lg = oc.createGain(); l.frequency.value = 5; lg.gain.value = f * vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len + 0.05); }
    const g = oc.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g); g.connect(lp); o.start(t); o.stop(t + len + 0.05);
  };
  const nz = (t: number, len: number, a: number, type: BiquadFilterType, f: number) => {
    const s = oc.createBufferSource(); s.buffer = noise; const fl = oc.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const g = oc.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, r() * 0.5); s.stop(t + len + 0.02);
  };
  const kick = (t: number, a = 0.5) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32); };
  const LEAD: Tone = ({   // tiếng giai điệu: phím điện (keys), sáo (flute), chuông nhỏ (bell)
    keys:  (f, t, len) => { tone(f, t, len, 0.05); tone(f * 2, t, len * 0.4, 0.012, "triangle"); },
    flute: (f, t, len) => tone(f, t + 0.03, len, 0.035, "triangle", 0.006),
    bell:  (f, t, len) => { tone(f * 2, t, len * 1.4, 0.03); tone(f * 4.01, t, len * 0.5, 0.006); },
  } as Record<string, Tone>)[def.lead] || ((f, t, len) => tone(f, t, len, 0.05));
  const DRUM: (t: number, b: number) => void = ({   // kiểu trống theo ô nhịp (b: phách 0–3)
    lazy:  (t, b) => { if (b === 0) kick(t); if (b === 2) kick(t + beat * 0.5, 0.4); if (b === 1 || b === 3) nz(t, 0.16, 0.12, "bandpass", 1800); nz(t, 0.04, 0.03, "highpass", 7000); nz(t + beat * 0.58, 0.035, 0.018, "highpass", 7000); },
    swing: (t, b) => { if (b === 0 || b === 2) kick(t); if (b === 1 || b === 3) nz(t, 0.14, 0.1, "bandpass", 2000); nz(t, 0.04, 0.03, "highpass", 7000); nz(t + beat * 0.66, 0.035, 0.022, "highpass", 7500); },
    soft:  (t, b) => { if (b === 0) kick(t, 0.38); if (b === 2) nz(t, 0.2, 0.08, "bandpass", 1500); nz(t + beat * 0.5, 0.03, 0.015, "highpass", 7000); },
    brush: (t, b) => { if (b === 0) kick(t, 0.22); nz(t, 0.22, 0.02, "bandpass", 3000); },
    none:  () => {},
  } as Record<string, (t: number, b: number) => void>)[def.drums] || (() => {});
  const RHY = { a: [[0, 1], [1.5, 0.5], [2, 1.5], [3.5, 0.5]], b: [[0, 0.5], [0.5, 0.5], [1, 1], [2.5, 1.5]] };   // nhịp giai điệu (phách bắt đầu, độ dài)
  const melody = (motif: "a" | "b", ch: number[], barIdx: number, t0: number, fade: number) => {   // cùng motif + cùng ô nhịp => cùng nốt, nên hai đoạn A giống nhau
    const mr = rng(def.seed * 97 + (motif === "a" ? 0 : 50) + barIdx), tones = ch.map(m => m + 12).concat(ch[0] + 14, ch[0] + 24);
    RHY[motif].forEach(([at, len], k) => { if (k === 3 && barIdx % 2) return; LEAD(mtof(tones[Math.floor(mr() * tones.length)]), t0 + at * beat, len * beat * 1.1 * fade); });
  };
  let bar = 0;
  LOFI_FORM.forEach(sec => {
    for (let i = 0; i < sec.bars; i++, bar++) {
      const ch = (sec.prog === "B" ? def.chordsB : def.chords)[sec.outro ? (i ? 0 : 2) : i % 4], t0 = bar * barLen;
      const fade = sec.outro ? (i ? 0.45 : 0.75) : sec.intro ? 0.8 : 1;   // mở đầu và kết nhỏ hơn
      ch.forEach((m, k) => { tone(mtof(m), t0 + k * 0.025, beat * 3.6, 0.07 * fade); tone(mtof(m) * 2, t0 + k * 0.025, beat * 1.2, 0.012 * fade, "triangle"); });
      if (!sec.intro) { tone(mtof(ch[0] - 24), t0, beat * 1.8, 0.16 * fade); tone(mtof(ch[0] - 24), t0 + beat * 2, beat * 1.6, 0.13 * fade); }
      tone(mtof(ch[0] - 12), t0 + beat * 2.5, beat * 1.2, 0.04 * fade, "triangle");
      if (sec.mel) melody(sec.mel, ch, i, t0, fade);
      if (sec.drums) for (let b = 0; b < 4; b++) DRUM(t0 + b * beat, b);
    }
  });
  if (crackle) for (let k = 0; k < dur * 6; k++) nz(r() * dur, 0.006, 0.02 + r() * 0.03, "highpass", 3000);   // tiếng rè rãnh đĩa
  return oc.startRendering();
}
