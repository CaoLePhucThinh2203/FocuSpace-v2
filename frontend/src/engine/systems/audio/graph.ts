/**
 * Đồ thị Web Audio của Căn phòng (PRD 5.1, 5.2, 6.2): AudioContext, Master, định tuyến theo phòng, nguồn âm Emitter.
 * Emitter → roomOut[phòng] (cross-fade khi đổi phòng) → fade (giảm âm khi hết giờ ngủ) → master → loa.
 * Chép từ engine cũ (roomEngine.js, đã xoá ở Bước 4e), khối "AUDIO ENGINE" và "ĐỊNH TUYẾN ÂM THANH THEO PHÒNG" (Bước 4c).
 */
import type { Telemetry } from "../../../areas/garden/telemetry";
import { LISTENERS, spatial, type Point, type RoomId, type Spatial } from "../../core/config";

export type Fill = (d: Float32Array, len: number, c: number) => void;
type AudioCtor = typeof AudioContext;

/** Âm nền: nguồn phát nhạc / tích tắc / ngoài cửa sổ / lò sưởi — to đều mọi vị trí, nghe đều hai tai */
const BG_GAIN = 0.8;
/** Chuyển bài nhạc (giây) */
export const LOFI_XF = 1.5;

export interface AudioGraph {
  ctx: AudioContext | null;
  master: GainNode | null;
  fade: GainNode | null;
  roomOut: Record<RoomId, GainNode | null>;
  SR: number;
  ramp(param: AudioParam, v: number, t: number): void;
  powerRamp(param: AudioParam, v: number, t: number): void;
  mkBuf(sec: number, fill: Fill, ch?: number): AudioBuffer | null;
  mkLoopBuf(sec: number, fill: Fill, ch?: number): AudioBuffer | null;
}

export function createAudioGraph(tel: Telemetry, masterGain: number): AudioGraph {
  const AC: AudioCtor | undefined = window.AudioContext || (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
  const ctx = (() => { try { return AC ? new AC() : null; } catch (e) { tel.error("audio_context_create", String(e)); return null; } })();
  if (!AC) tel.error("audio_context_create", "Trình duyệt không hỗ trợ Web Audio");
  let master: GainNode | null = null;
  if (ctx) {
    try { ctx.suspend(); } catch { /* trình duyệt cũ */ }
    master = ctx.createGain(); master.gain.value = masterGain; master.connect(ctx.destination);
  }
  /* Chuyển bài nhạc: bài cũ nhỏ dần theo cos, bài mới to dần theo sin (tổng công suất giữ đều, không hụt giữa chừng như chuyển tuyến tính).
     Ghép từ các đoạn thẳng ngắn thay cho setValueCurveAtTime để ramp()/powerRamp() sau đó vẫn hủy được lịch cũ khi người dùng đổi bài liên tục. */
  function powerRamp(param: AudioParam, v: number, t: number): void {
    if (!ctx) return;
    const now = ctx.currentTime, v0 = param.value, N = 12;
    param.cancelScheduledValues(now);
    param.setValueAtTime(v0, now);
    for (let k = 1; k <= N; k++) {
      const x = k / N, w = v > v0 ? Math.sin(Math.PI / 2 * x) : 1 - Math.cos(Math.PI / 2 * x);
      param.linearRampToValueAtTime(v0 + (v - v0) * w, now + x * t);
    }
  }
  function ramp(param: AudioParam, v: number, t: number): void {
    if (!ctx) return;
    const now = ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(v, now + t);
  }
  const SR = ctx ? ctx.sampleRate : 44100;
  function mkBuf(sec: number, fill: Fill, ch = 2): AudioBuffer | null {
    if (!ctx) return null;
    const len = Math.floor(sec * SR), b = ctx.createBuffer(ch, len, SR);
    for (let c = 0; c < ch; c++) fill(b.getChannelData(c), len, c);
    return b;
  }
  /* Vòng lặp liền mạch: trộn đuôi vào đầu */
  function mkLoopBuf(sec: number, fill: Fill, ch = 2): AudioBuffer | null {
    if (!ctx) return null;
    const len = Math.floor(sec * SR), X = Math.floor(0.4 * SR), b = ctx.createBuffer(ch, len, SR);
    for (let c = 0; c < ch; c++) {
      const tmp = new Float32Array(len + X); fill(tmp, len + X, c);
      const out = b.getChannelData(c);
      for (let i = 0; i < len; i++) out[i] = tmp[i];
      for (let i = 0; i < X; i++) { const w = (i / X) * Math.PI / 2; out[i] = tmp[i] * Math.sin(w) + tmp[len + i] * Math.cos(w); }
    }
    return b;
  }
  const fade = ctx ? ctx.createGain() : null;
  const roomOut: Record<RoomId, GainNode | null> = { study: null, bed: null, out: null };
  if (ctx && fade && master) {
    fade.connect(master);
    (["study", "bed", "out"] as const).forEach(k => { const g = ctx.createGain(); g.connect(fade); roomOut[k] = g; });
  }
  return { ctx, master, fade, roomOut, SR, ramp, powerRamp, mkBuf, mkLoopBuf };
}

/** Một nguồn âm trong phòng: ToggleState × UserSlider × suy giảm khoảng cách × pan (PRD 5.2) */
export class Emitter {
  L: Point; out: AudioNode | null; bg: boolean; scale = 1;   // scale: hệ số âm lượng riêng của nguồn (mèo 1/15, máy xông 1/10, khung cảnh 1/2)
  x: number; y: number; sp: Spatial;
  cur: { s: AudioBufferSourceNode; g: GainNode; start: number } | null = null;
  input!: GainNode; user!: GainNode; dist!: GainNode;
  hp: BiquadFilterNode | null = null; panner: StereoPannerNode | null = null;
  pt: ReturnType<typeof setTimeout> | 0 = 0;   // lịch bật/tắt (tiếng mèo)
  purring = false; bursts = 0;
  private g: AudioGraph;

  constructor(g: AudioGraph, x: number, y: number, hp: boolean, out: AudioNode | null, L?: Point, bg?: boolean) {
    this.g = g;
    this.L = L || LISTENERS.study; this.out = out || g.master; this.bg = !!bg;
    this.x = x; this.y = y; this.sp = this.calc(x, y);
    const ctx = g.ctx;
    if (!ctx) return;
    this.input = ctx.createGain();
    let n: AudioNode = this.input;
    if (hp) { // Highpass 120Hz chống "Frequency Mud" (PRD mục 9)
      this.hp = ctx.createBiquadFilter(); this.hp.type = "highpass"; this.hp.frequency.value = 120;
      n.connect(this.hp); n = this.hp;
    }
    this.user = ctx.createGain(); this.user.gain.value = 0;   // ToggleState × UserSlider
    this.dist = ctx.createGain();                              // Distance Attenuation
    this.panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    n.connect(this.user); this.user.connect(this.dist);
    if (this.panner) { this.dist.connect(this.panner); this.panner.connect(this.out!); } else this.dist.connect(this.out!);
    this.setPos(x, y, true);
  }
  play(buf: AudioBuffer | null | undefined, xf = 0.3): void {   // xf: thời gian chuyển từ bộ đệm cũ sang mới (giây); đổi bài nhạc dùng LOFI_XF
    const ctx = this.g.ctx;
    if (!ctx || !buf) return;
    if (this.cur && this.cur.s.buffer === buf) return;
    const now = ctx.currentTime, t = this.cur ? xf : 0.3;   // bật lần đầu (chưa có bộ đệm cũ) vẫn vào trong 0,3 giây
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    const g = ctx.createGain(); g.gain.value = 0;
    s.connect(g); g.connect(this.input); s.start(now);
    if (t > 0.3) this.g.powerRamp(g.gain, 1, t); else { g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + t); }
    if (this.cur) {
      const o = this.cur;
      if (t > 0.3) this.g.powerRamp(o.g.gain, 0, t); else this.g.ramp(o.g.gain, 0, t);
      try { o.s.stop(now + t + 0.05); } catch { /* đã dừng */ }
    }
    this.cur = { s, g, start: now };
  }
  calc(x: number, y: number): Spatial { return this.bg ? { d: Math.hypot(x - this.L.x, y - this.L.y), gain: BG_GAIN, pan: 0, bg: true } : spatial(x, y, this.L); }
  setLevel(on: boolean, vol: number): void { if (this.g.ctx) this.g.ramp(this.user.gain, on ? vol * this.scale : 0, 0.2); }
  setPos(x: number, y: number, instant?: boolean): void {
    this.x = x; this.y = y; this.sp = this.calc(x, y);
    if (!this.g.ctx) return;
    if (instant) { this.dist.gain.value = this.sp.gain; if (this.panner) this.panner.pan.value = this.sp.pan; }
    else { this.g.ramp(this.dist.gain, this.sp.gain, 0.15); if (this.panner) this.g.ramp(this.panner.pan, this.sp.pan, 0.15); }
  }
  destroy(): void {
    if (!this.g.ctx) return;
    this.g.ramp(this.user.gain, 0, 0.2); clearTimeout(this.pt); this.pt = 0;
    const cur = this.cur, nodes: (AudioNode | null)[] = [this.input, this.hp, this.user, this.dist, this.panner];
    setTimeout(() => { try { if (cur) cur.s.stop(); } catch { /* đã dừng */ } nodes.forEach(n => n && n.disconnect()); }, 300);
  }
  oneShot(buf: AudioBuffer | null | undefined, gain = 1, viaUser = false): void {   // viaUser: đi qua công tắc + âm lượng của nguồn (tiếng tích tắc)
    const ctx = this.g.ctx;
    if (!ctx || !buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g); g.connect(this.user ? (viaUser ? this.user : this.dist) : this.g.master!); s.start();
  }
}
