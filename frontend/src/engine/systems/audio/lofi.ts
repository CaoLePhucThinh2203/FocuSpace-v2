/**
 * Nhạc Lo-fi sinh thủ tục (GĐ4, PRD v6.14): mỗi bài ~1,5 phút, dựng bằng OfflineAudioContext (không chặn luồng chính lâu).
 * - lofiArrange.ts: bố cục, hợp âm nối giọng, bass, giai điệu có chủ đề, trống có swing và lệch nhịp như người chơi.
 * - lofiInstruments.ts: mẫu âm Rhodes, bass, sáo, chuông nhỏ, trống, chổi; tiếng xì băng, tiếng rè đĩa than.
 * - Ở đây: `mixLofi` (hàm thuần) cộng các mẫu âm thành bản khô — nhạc lọc tối như băng cũ (trọng tâm phổ bài thật 180–430 Hz),
 *   phím có tremolo trái–phải, nhạc bị nén nhẹ mỗi khi kick đánh (~1,5 dB, đo từ bài thật); `renderLofi` cho bản khô qua
 *   (cùng vang phòng nhỏ) OfflineAudioContext để thêm bão hoà nhẹ, băng chạy không đều (cao độ chao ~4 cent), mở đầu và đoạn nghỉ trống
 *   lọc đục hơn, rồi tiếng xì băng / rè đĩa than. Trộn nốt bằng JS thay cho mỗi nốt một nguồn phát: nhanh hơn nhiều lần.
 */
import { filterInPlace } from "./dsp";
import { arrangeLofi, type Arrangement, type Ev, type Inst } from "./lofiArrange";
import { VINYL_LOOPS, bass, brush, flute, glock, hat, hissLoop, kick, rhodes, createRoomReverb, satCurve, snare, vinylLoop, wowCurve } from "./lofiInstruments";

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
/**
 * Cách trộn từng nhạc cụ: gain (nhân với độ mạnh nốt), rel (hằng số tắt khi buông phím/chặn dây, giây; 0 = ngân hết mẫu),
 * pan (−1 trái … 1 phải), send (lượng gửi vào tiếng vang), lp (lọc thông thấp mẫu âm: nhạc tối như băng cũ, trống giữ chút "xì" hi-hat —
 * bài thật: dải 8 kHz kém 25–39 dB so với tổng).
 */
const MIX: Record<Inst, { gain: number; rel: number; pan: number; send: number; lp: number }> = {
  keys: { gain: 0.2, rel: 0.07, pan: 0, send: 0.3, lp: 4500 }, bass: { gain: 0.42, rel: 0.05, pan: 0, send: 0, lp: 4500 },
  lead: { gain: 0.2, rel: 0.06, pan: -0.2, send: 0.45, lp: 4500 },
  kick: { gain: 0.6, rel: 0, pan: 0, send: 0, lp: 9000 }, snare: { gain: 0.32, rel: 0, pan: 0.05, send: 0.15, lp: 9000 },
  hat: { gain: 0.18, rel: 0, pan: 0.3, send: 0, lp: 12000 }, ohat: { gain: 0.14, rel: 0, pan: 0.3, send: 0, lp: 12000 },
  brush: { gain: 0.16, rel: 0, pan: 0.1, send: 0.2, lp: 9000 }, swish: { gain: 0.09, rel: 0, pan: 0, send: 0.2, lp: 9000 },
};
const LEAD_GAIN: Record<string, number> = { keys: 1, flute: 0.6, bell: 0.75 };
/** Tremolo trái–phải của phím (Rhodes Suitcase): tần số (Hz), độ sâu (pan). Nén theo kick: độ sâu (theo độ mạnh kick), giữ, nhả (giây). */
const TREM = { f: 3.5, depth: 0.5 }, DUCK = { depth: 0.16, att: 0.004, hold: 0.04, rel: 0.12 };
const CR = 22050;   // tần số mẫu của đường cong băng chao (Safari cũ cần ≥ 22050)
/** Nhường luồng chính một nhịp (MessageChannel: không bị trình duyệt giãn như setTimeout khi tab ẩn). */
const yieldMain = () => new Promise<void>(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
const panGains = (p: number): [number, number] => [Math.cos((p + 1) * Math.PI / 4), Math.sin((p + 1) * Math.PI / 4)];

/** Bản trộn: L, R; send: đường gửi tiếng vang (mono, dùng tạm). Cùng độ dài a.dur giây. */
export interface Stems { L: Float32Array; R: Float32Array; send: Float32Array }

/**
 * Trộn mọi nốt của bài (hàm thuần; ghi vào `st`, các mảng phải bằng 0 sẵn). pause: gọi định kỳ để nhường luồng chính.
 * Thứ tự: phím (mono) → tremolo trái–phải → giai điệu, bass → nén theo kick → trống → tiếng vang phòng.
 */
export async function mixLofi(def: LofiDef, a: Arrangement, SR: number, st: Stems, pause: () => Promise<void> = async () => {}): Promise<void> {
  const { L, R, send } = st, n = L.length, cache = new Map<string, Float32Array>();
  let t0 = Date.now();
  const tick = async () => { if (Date.now() - t0 > 30) { await pause(); t0 = Date.now(); } };
  const sample = (e: Ev): [Float32Array, number] => {
    const layer = e.vel < 0.5 ? 0.35 : 0.8, lead = def.lead;
    const [key, make, norm]: [string, () => Float32Array, number] =
      e.inst === "keys" || (e.inst === "lead" && lead === "keys") ? [`r${e.midi}:${layer}`, () => rhodes(e.midi, layer, SR), e.vel / layer]
      : e.inst === "lead" && lead === "flute" ? [`f${e.midi}`, () => flute(e.midi, SR), e.vel]
      : e.inst === "lead" ? [`g${e.midi}`, () => glock(e.midi + 12, SR), e.vel]   // chuông nhỏ: cao hơn một quãng tám như bài cũ
      : e.inst === "bass" ? [`b${e.midi}`, () => bass(e.midi, SR), e.vel]
      : e.inst === "kick" ? [`k${e.v}`, () => kick(e.v, SR), e.vel]
      : e.inst === "snare" ? [`s${e.v}`, () => snare(e.v, SR), e.vel]
      : e.inst === "hat" || e.inst === "ohat" ? [`h${e.inst}${e.v}`, () => hat(e.inst === "ohat", e.v, SR), e.vel]
      : [`w${e.inst}${e.v}`, () => brush(e.inst === "brush", e.v, SR), e.vel];
    const k = e.inst + key;
    let d = cache.get(k);
    if (!d) { d = make(); filterInPlace(d, "lp", MIX[e.inst].lp, 0.707, SR); cache.set(k, d); }
    return [d, norm];
  };
  /** Cộng một nốt: gl, gr độ lợi hai kênh (gr = 0 và toL: chỉ cộng vào L làm kênh mono tạm). */
  const add = (e: Ev, gl: number, gr: number) => {
    const [d, norm] = sample(e), m = MIX[e.inst], v = norm * m.gain * (e.inst === "lead" ? LEAD_GAIN[def.lead] ?? 1 : 1);
    const rel = e.inst === "lead" && def.lead === "bell" ? 0.4 : m.rel;   // chuông nhỏ không có cần chặn: để ngân gần hết
    const at = Math.round(e.t * SR), off = rel && e.len ? Math.round(e.len * SR) : d.length, k = rel ? Math.exp(-1 / (rel * SR)) : 1;
    const end = Math.min(d.length, n - at, rel && e.len ? off + Math.ceil(7 * rel * SR) : d.length);
    let env = 1;
    for (let i = 0; i < end; i++) {
      if (i >= off) env *= k;
      const x = d[i] * v * env, j = at + i;
      L[j] += x * gl; if (gr) R[j] += x * gr;
      if (m.send) send[j] += x * m.send;
    }
  };
  const ev = a.events;
  for (const e of ev) if (e.inst === "keys") { add(e, 1, 0); await tick(); }
  for (let b = 0; b < n; b += 64) {   // tremolo: tính độ lợi mỗi 64 mẫu (1,3 ms) là đủ mượt cho 3,5 Hz
    const [gl, gr] = panGains(TREM.depth * Math.sin(2 * Math.PI * TREM.f * b / SR)), e = Math.min(n, b + 64);
    for (let i = b; i < e; i++) { const x = L[i]; L[i] = x * gl; R[i] = x * gr; }
  }
  await tick();
  for (const e of ev) if (e.inst === "lead" || e.inst === "bass") { add(e, ...panGains(MIX[e.inst].pan)); await tick(); }
  // nén theo kick: nhạc nhỏ đi DUCK.depth·vel trong DUCK.att, giữ DUCK.hold, hồi lại theo DUCK.rel
  const kicks = ev.filter(e => e.inst === "kick");
  for (let k = 0; k < kicks.length; k++) {
    const s0 = Math.round(kicks[k].t * SR), s1 = Math.min(n, k + 1 < kicks.length ? Math.round(kicks[k + 1].t * SR) : n), dip = DUCK.depth * kicks[k].vel;
    const na = Math.round(DUCK.att * SR), nh = na + Math.round(DUCK.hold * SR), kr = Math.exp(-1 / (DUCK.rel * SR));
    let sh = 1;
    for (let i = s0; i < s1; i++) {
      const j = i - s0;
      if (j >= nh) { sh *= kr; if (sh < 1e-3) break; }
      const g = 1 - dip * (j < na ? j / na : sh); L[i] *= g; R[i] *= g;
    }
  }
  for (const e of ev) if (!["keys", "lead", "bass"].includes(e.inst)) { add(e, ...panGains(e.inst === "swish" ? (e.v % 2 ? 0.2 : -0.2) : MIX[e.inst].pan)); await tick(); }
  const verb = createRoomReverb(SR, 1.2, 0.7), step = SR;
  for (let i = 0; i < n; i += step) { verb(send, L, R, i, Math.min(n, i + step)); await tick(); }
}

/** Dựng một bài; crackle: tiếng rè đĩa than (chỉ đĩa than), không có thì chỉ có tiếng xì băng rất nhỏ. Trình duyệt không có OfflineAudioContext thì trả null. */
export async function renderLofi(def: LofiDef, idx: number, crackle: boolean, SR: number): Promise<AudioBuffer | null> {
  const OAC: typeof OfflineAudioContext | undefined = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!OAC) return null;
  const a = arrangeLofi(def, idx), dur = a.dur, oc = new OAC(2, Math.floor(dur * SR), SR), n = Math.floor(dur * SR);
  const toBuf = (chs: Float32Array[], rate = SR) => { const b = oc.createBuffer(chs.length, chs[0].length, rate); chs.forEach((x, i) => b.getChannelData(i).set(x)); return b; };
  const gain = (v: number, to: AudioNode) => { const g = oc.createGain(); g.gain.value = v; g.connect(to); return g; };
  const lp = (f: number, q: number, to: AudioNode) => { const x = oc.createBiquadFilter(); x.type = "lowpass"; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; };

  // trộn thẳng vào bộ đệm của OfflineAudioContext (không chép thêm)
  const dry = oc.createBuffer(2, n, SR);
  await mixLofi(def, a, SR, { L: dry.getChannelData(0), R: dry.getChannelData(1), send: new Float32Array(n) }, yieldMain);

  // chuỗi tổng: bão hoà → băng chao → lọc theo đoạn (mở đầu/nghỉ trống/kết) → độ to, tắt dần cuối bài
  const out = gain(0, oc.destination), sweep = lp(16000, 0.5, out), hp = oc.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 30; hp.connect(sweep);
  const wow = oc.createDelay(0.05); wow.delayTime.value = 0.008; wow.connect(hp);
  const sat = oc.createWaveShaper(); sat.curve = satCurve(1.5); sat.connect(wow);
  const sum = gain(1, sat);
  const ws = oc.createBufferSource(); ws.buffer = toBuf([wowCurve(dur, CR, 500 + idx)], CR); ws.connect(wow.delayTime); ws.start(0);
  const OUT = 0.19;
  out.gain.setValueAtTime(0, 0); out.gain.linearRampToValueAtTime(OUT, 0.03); out.gain.setValueAtTime(OUT, dur - 2.5); out.gain.linearRampToValueAtTime(0, dur);
  const sec = (s: string) => a.sections.find(x => x.name === s)!;
  const A = sec("A"), brk = sec("break"), after = a.sections[a.sections.indexOf(brk) + 1], outro = sec("outro");
  const f = sweep.frequency;
  f.setValueAtTime(900, 0); f.setValueAtTime(900, A.t - a.barLen); f.exponentialRampToValueAtTime(16000, A.t);   // mở đầu nghe như qua radio rồi mở dần
  f.setValueAtTime(16000, brk.t); f.exponentialRampToValueAtTime(1500, brk.t + a.beat);
  f.setValueAtTime(1500, after.t - a.barLen); f.exponentialRampToValueAtTime(16000, after.t);
  f.setValueAtTime(16000, outro.t); f.exponentialRampToValueAtTime(2500, dur);

  const src = oc.createBufferSource(); src.buffer = dry; src.connect(sum); src.start(0);

  // nền băng/đĩa than: sau bộ lọc, không bị lọc theo đoạn
  const hiss = oc.createBufferSource(); hiss.buffer = toBuf(hissLoop(SR, 600 + idx, crackle)); hiss.loop = true; hiss.connect(out); hiss.start(0);
  if (crackle) VINYL_LOOPS.forEach((L, k) => { const v = oc.createBufferSource(); v.buffer = toBuf(vinylLoop(L, SR, 650 + idx * 2 + k, k === 0)); v.loop = true; v.connect(out); v.start(0); });
  return oc.startRendering();
}
