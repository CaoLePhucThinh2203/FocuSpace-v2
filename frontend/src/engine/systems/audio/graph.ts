/**
 * Đồ thị Web Audio của Căn phòng (PRD 5.1, 5.2, 6.2): AudioContext, Master, định tuyến theo phòng, nguồn âm Emitter.
 * Emitter → roomOut[phòng] (cross-fade khi đổi phòng) → fade (giảm âm khi hết giờ ngủ) → master → loa.
 * Chép từ engine cũ (roomEngine.js, đã xoá ở Bước 4e), khối "AUDIO ENGINE" và "ĐỊNH TUYẾN ÂM THANH THEO PHÒNG" (Bước 4c).
 */
import type { Telemetry } from "../../../areas/garden/telemetry";
import { LISTENERS, spatial, type Point, type RoomId, type Spatial } from "../../core/config";
import { EVENT_LOOKAHEAD, EVENT_PUMP, nextGap, planEvents, planSwell, renderLoop, renderOnce, type BedSpec, type Fill, type Swell } from "./bed";

export type { Fill };
/** Âm nền đã dựng (bed.ts): các vòng lặp phát cùng lúc + nhóm tiếng lẻ phát ngẫu nhiên + cơn to/nhỏ lúc chạy */
export interface Bed {
  loops: AudioBuffer[];
  events: { variants: AudioBuffer[]; perMin: number; gain?: readonly [number, number]; regular?: number; delay?: readonly number[]; marks?: readonly (readonly [number, number])[][] }[];
  swell?: Swell;
}
/** Thứ một nguồn âm phát lặp: một bộ đệm (nhạc Lo-fi) hoặc âm nền nhiều lớp */
export type Sound = AudioBuffer | Bed;
/**
 * Đang phát: s = vòng lặp đầu (không có nếu âm chỉ gồm tiếng lẻ), srcs = mọi vòng lặp, shots = tiếng lẻ đã đặt lịch, m = độ to theo cơn (nếu có),
 * marks = các khoảng thời gian (giờ AudioContext) tiếng lẻ đã đặt lịch báo ra ngoài (ánh chớp).
 */
interface Playing {
  key: Sound; s: AudioBufferSourceNode | undefined; srcs: AudioBufferSourceNode[]; g: GainNode; m: GainNode | null; start: number;
  shots: Set<AudioBufferSourceNode>; timer: ReturnType<typeof setTimeout> | 0; marks: [number, number][];
}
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
  mkBed(spec: BedSpec): Bed | null;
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
  function toBuffer(chs: Float32Array[]): AudioBuffer {
    const b = ctx!.createBuffer(chs.length, chs[0].length, SR);
    chs.forEach((d, c) => b.getChannelData(c).set(d));
    return b;
  }
  function mkBuf(sec: number, fill: Fill, ch = 2): AudioBuffer | null { return ctx ? toBuffer(renderOnce(sec, fill, SR, ch)) : null; }
  /* Âm nền: mỗi vòng lặp liền mạch (bed.ts renderLoop), mỗi biến thể tiếng lẻ một bộ đệm ngắn */
  function mkBed(spec: BedSpec): Bed | null {
    if (!ctx) return null;
    return {
      loops: spec.loops.map(l => toBuffer(renderLoop(l, SR))),
      events: (spec.events ?? []).map(p => ({
        variants: p.variants.map(f => toBuffer(renderOnce(p.sec, f, SR, p.mono ? 1 : 2))), perMin: p.perMin, gain: p.gain, regular: p.regular, delay: p.delay, marks: p.marks,
      })),
      swell: spec.swell,
    };
  }
  const fade = ctx ? ctx.createGain() : null;
  const roomOut: Record<RoomId, GainNode | null> = { study: null, bed: null, out: null };
  if (ctx && fade && master) {
    fade.connect(master);
    (["study", "bed", "out"] as const).forEach(k => { const g = ctx.createGain(); g.connect(fade); roomOut[k] = g; });
  }
  return { ctx, master, fade, roomOut, SR, ramp, powerRamp, mkBuf, mkBed };
}

/** Một nguồn âm trong phòng: ToggleState × UserSlider × suy giảm khoảng cách × pan (PRD 5.2) */
export class Emitter {
  L: Point; out: AudioNode | null; bg: boolean; scale = 1;   // scale: hệ số âm lượng riêng của nguồn (mèo 1/15, máy xông 1/10, khung cảnh 1/2)
  x: number; y: number; sp: Spatial;
  cur: Playing | null = null;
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
  play(snd: Sound | null | undefined, xf = 0.3): void {   // xf: thời gian chuyển từ âm cũ sang mới (giây); đổi bài nhạc dùng LOFI_XF
    const ctx = this.g.ctx;
    if (!ctx || !snd) return;
    if (this.cur && this.cur.key === snd) return;
    const bed = "loops" in snd ? snd : null, loops = bed ? bed.loops : [snd as AudioBuffer];
    if (!loops.length && !bed?.events.length) return;
    const now = ctx.currentTime, t = this.cur ? xf : 0.3;   // bật lần đầu (chưa có âm cũ) vẫn vào trong 0,3 giây
    const g = ctx.createGain(); g.gain.value = 0;
    const m = bed?.swell ? ctx.createGain() : null;   // cơn to/nhỏ: nút riêng sau g để không đụng lịch chuyển âm của g
    if (m) { g.connect(m); m.connect(this.input); } else g.connect(this.input);
    const srcs = loops.map(b => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(now); return s; });
    if (t > 0.3) this.g.powerRamp(g.gain, 1, t); else { g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + t); }
    if (this.cur) {
      const o = this.cur;
      if (t > 0.3) this.g.powerRamp(o.g.gain, 0, t); else this.g.ramp(o.g.gain, 0, t);
      stopPlaying(o, now + t + 0.05);
    }
    this.cur = { key: snd, s: srcs[0], srcs, g, m, start: now, shots: new Set(), timer: 0, marks: [] };
    if (bed && (bed.events.length || bed.swell)) this.pumpEvents(this.cur, bed);
  }
  /**
   * Tiếng lẻ phát ngẫu nhiên và cơn to/nhỏ: mỗi EVENT_PUMP giây đặt lịch các tiếng (bed.ts planEvents) và các điểm cơn (planSwell)
   * trong EVENT_LOOKAHEAD giây tới, theo giờ của AudioContext.
   */
  private pumpEvents(p: Playing, bed: Bed): void {
    const ctx = this.g.ctx!, pools = bed.events, next = pools.map(q => p.start + nextGap(Math.random, q.perMin, q.regular));
    let swellNext = p.start + (bed.swell?.every ?? 0);
    if (p.m) p.m.gain.setValueAtTime(1, p.start);
    const pump = () => {
      const horizon = ctx.currentTime + EVENT_LOOKAHEAD;
      if (bed.swell && p.m) {
        const plan = planSwell(bed.swell, Math.max(swellNext, ctx.currentTime), horizon, Math.random);
        swellNext = plan.next;
        plan.points.forEach(e => p.m!.gain.linearRampToValueAtTime(e.g, e.t));
      }
      pools.forEach((q, k) => {
        const plan = planEvents(q, Math.max(next[k], ctx.currentTime), horizon, Math.random);
        next[k] = plan.next;
        plan.events.forEach(e => {
          const s = ctx.createBufferSource(), eg = ctx.createGain(); s.buffer = q.variants[e.v]; eg.gain.value = e.gain;
          s.connect(eg); eg.connect(p.g); s.start(e.t + (q.delay?.[e.v] ?? 0));
          q.marks?.[e.v]?.forEach(([a, b]) => p.marks.push([e.t + a, e.t + b]));
          p.shots.add(s); s.onended = () => { p.shots.delete(s); eg.disconnect(); };
        });
      });
      p.marks = p.marks.filter(([, b]) => b > ctx.currentTime);
      p.timer = setTimeout(pump, EVENT_PUMP * 1000);
    };
    pump();
  }
  /** Lúc t (giờ AudioContext) có nằm trong khoảng báo ra ngoài nào của âm đang phát không (ánh chớp trước tiếng sấm) */
  marked(t: number): boolean { return !!this.cur?.marks.some(([a, b]) => t >= a && t < b); }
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
    if (cur) clearTimeout(cur.timer);
    setTimeout(() => { if (cur) stopPlaying(cur); nodes.forEach(n => n && n.disconnect()); }, 300);
  }
  oneShot(buf: AudioBuffer | null | undefined, gain = 1, viaUser = false): void {   // viaUser: đi qua công tắc + âm lượng của nguồn (tiếng tích tắc)
    const ctx = this.g.ctx;
    if (!ctx || !buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g); g.connect(this.user ? (viaUser ? this.user : this.dist) : this.g.master!); s.start();
  }
}

/** Dừng mọi vòng lặp và tiếng lẻ (cả tiếng chưa tới giờ phát) của một âm, lúc when (mặc định: ngay) */
function stopPlaying(p: Playing, when?: number): void {
  clearTimeout(p.timer); p.timer = 0;
  [...p.srcs, ...p.shots].forEach(s => { try { s.stop(when); } catch { /* đã dừng */ } });
}
