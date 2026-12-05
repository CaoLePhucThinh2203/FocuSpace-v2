/**
 * Âm thanh của Căn phòng (PRD 5.1, 5.2, 6.2; UC.03): bộ đệm tổng hợp dựng khi cần, nhạc Lo-fi, nguồn âm cố định của từng phòng,
 * âm thanh đồ vật, mèo rù rù theo lượt, tiếng còi xe ở khung cảnh Thành phố, tích tắc đồng hồ treo tường.
 * Chép từ engine cũ, khối "AUDIO ENGINE" và "Nguồn âm cố định của từng phòng" (Bước 4c).
 */
import * as CatPurr from "../../../areas/items-audio/engine/catPurr";
import { LISTENERS, SCENE_IDS, TYPES, clamp, type RoomId } from "../../core/config";
import type { Engine, ItemObj } from "../../core/engine";
import type { ItemData } from "../../core/state";
import type { OutScene } from "../../data/rooms/out";
import { Emitter, LOFI_XF, createAudioGraph } from "./graph";
import { LOFI, SLEEP_LOFI, renderLofi } from "./lofi";
import { createSynth } from "./synth";

type LofiKind = "lofi" | "sleep";
/** Mọi tiếng của khung cảnh sân vườn còn 50% */
const SCENE_GAIN = 0.5;
const BED_WEATHER_BUF: Record<string, string> = { stars: "stars", rain: "roof", wind: "wind" };

export function createSounds(E: Engine) {
  const { tel, state } = E;
  const masterGainOf = () => state.masterOn ? state.masterVol / 0.8 * 0.75 : 0;   // 80% = mức gốc (0.75), kéo tới 100% để to hơn
  const g = createAudioGraph(tel, masterGainOf());
  const { ctx, roomOut } = g;
  const syn = createSynth(g.SR);
  const { mkBuf, mkLoopBuf, ramp } = g;

  /* H12 — Tuấn Hưng (tối ưu Lighthouse /room). Âm thanh tổng hợp chỉ dựng sau cú nhấp/phím đầu tiên (trình duyệt cũng chỉ cho phát tiếng từ lúc đó), mỗi bộ đệm dựng khi
     được dùng lần đầu rồi giữ lại: mở trang không còn tác vụ dài nhiều giây trên luồng chính (Lighthouse: Total Blocking Time). */
  let audioWanted = false, audioReady = false;
  const BUF: Record<string, AudioBuffer | null> = {};
  function lazyBuf(defs: Record<string, () => AudioBuffer | null>): void {
    if (!ctx) return;
    Object.entries(defs).forEach(([k, make]) => { let v: AudioBuffer | null = null; Object.defineProperty(BUF, k, { enumerable: true, get: () => v || (audioWanted ? (v = make()) : null) }); });
  }
  lazyBuf({
    clear: () => mkBuf(8, syn.birdsFill), rain: () => mkBuf(6, syn.rainFill(false)), storm: () => mkBuf(12, syn.stormFill),
    fire: () => mkBuf(6, syn.fireFill), tv: () => mkBuf(3, syn.staticFill), cat: () => mkLoopBuf(7.2, syn.softPurrFill), meow: () => mkBuf(0.75, syn.meowFill),
    tick: () => mkBuf(0.06, syn.softTickFill(1150)), tock: () => mkBuf(0.06, syn.softTickFill(950)),
    click: () => mkBuf(0.05, syn.clickFill), bell: () => mkBuf(3.2, syn.bellFill, 1),
    // Phòng ngủ
    stars: () => mkBuf(8, syn.cricketsFill), wind: () => mkLoopBuf(20, syn.snowNightFill), roof: () => mkBuf(8, syn.roofRainFill),
    bubble: () => mkLoopBuf(6, syn.bubbleFill), musicbox: () => mkBuf(12, syn.musicboxFill), fan: () => mkLoopBuf(6, syn.fanFill),
    sunset: () => mkBuf(14, syn.wavesFill),
    // Sân vườn
    horn: () => mkBuf(0.8, syn.hornFill),
  });
  /* Âm nền khung cảnh (vòng lặp liền mạch) */
  const sceneBufs: Partial<Record<OutScene, AudioBuffer | null>> = {};
  const SCENE_FILL: Record<OutScene, () => AudioBuffer | null> = {
    city: () => mkLoopBuf(30, syn.cityFill), forest: () => mkLoopBuf(16, syn.forestFill), beach: () => mkLoopBuf(16, syn.beachFill),
    glacier: () => mkLoopBuf(18, syn.glacierFill), hill: () => mkLoopBuf(20, syn.hillFill),
  };
  function sceneBuf(id: OutScene): AudioBuffer | null {
    if (!ctx || !audioWanted) return null;
    if (!sceneBufs[id]) sceneBufs[id] = SCENE_FILL[id]();
    return sceneBufs[id]!;
  }

  /* Bài Lo-fi dựng khi cần (bài đang chọn), không dựng cả 6 bài một lúc để tiết kiệm bộ nhớ.
     kind "lofi": tai nghe + radio (không rè); "sleep": đĩa than (có tiếng rè). */
  const lofiCache: Record<LofiKind, (AudioBuffer | null)[]> = { lofi: [], sleep: [] }, lofiPending: Partial<Record<string, Promise<void>>> = {};
  let lofiRecent: string[] = [];   // khóa bài theo thứ tự dùng gần nhất: ngoài các bài đang dùng, giữ thêm 1 bài vừa nghe để quay lại phát ngay
  /** Nút bài đang chọn trong popover hiện "Đang chuẩn bị…" khi bài đó còn đang dựng. */
  function renderTrackBusy(): void {
    document.querySelectorAll<HTMLElement>(".pop [data-t][data-kind]").forEach(b => {
      b.setAttribute("aria-busy", String(b.getAttribute("aria-pressed") === "true" && !!lofiPending[b.dataset.kind! + b.dataset.t]));
    });
  }
  function lofiInUse(): Set<string> {
    const u = new Set(["lofi" + (state.headphone.track | 0)]);
    state.items.concat(state.bed.items).forEach(d => { if (d.type === "radio") u.add("lofi" + (d.track | 0)); if (d.type === "vinyl") u.add("sleep" + (d.track | 0)); });
    return u;
  }
  function lofiBuf(kind: LofiKind, i: number): AudioBuffer | null {
    i = clamp(i | 0, 0, 2);
    const key = kind + i;
    lofiRecent = [key].concat(lofiRecent.filter(k => k !== key));
    if (lofiCache[kind][i]) return lofiCache[kind][i];
    if (!ctx || !audioWanted || lofiPending[key]) return null;
    lofiPending[key] = renderLofi((kind === "sleep" ? SLEEP_LOFI : LOFI)[i], (kind === "sleep" ? 10 : 0) + i, kind === "sleep", g.SR).then(b => {
      delete lofiPending[key];
      renderTrackBusy();
      if (!b) return;
      lofiCache[kind][i] = b;
      const u = lofiInUse(), keep = lofiRecent.find(k => !u.has(k) && lofiCache[k.slice(0, -1) as LofiKind][+k.slice(-1)]);   // bỏ bài không còn dùng khỏi bộ nhớ, trừ 1 bài vừa nghe
      (["lofi", "sleep"] as const).forEach(k => lofiCache[k].forEach((x, j) => { if (x && !u.has(k + j) && k + j !== keep) lofiCache[k][j] = null; }));
      applyHeadphone(); applyRadio(); E.itemsById.forEach(o => { if (o.data.type === "vinyl") applyItemAudio(o); });
    }).catch(() => { delete lofiPending[key]; renderTrackBusy(); });
    return null;
  }

  function unlockAudio(): void {
    if (!ctx || audioReady) return;
    if (!audioWanted) { audioWanted = true; setTimeout(startAudio, 0); }
    ctx.resume().then(() => {
      audioReady = true;
      const note = document.getElementById("sleepNote"); if (note) note.hidden = true;   // âm thanh trở lại sau khi hết giờ ngủ (AC-06.2)
    }).catch(e => tel.error("audio_context_resume", String(e)));
  }
  document.addEventListener("pointerdown", unlockAudio, true);
  document.addEventListener("keydown", unlockAudio, true);
  if (!ctx) console.warn("FocuSpace: trình duyệt không hỗ trợ Web Audio");

  /* ---------- Nguồn âm cố định của từng phòng ---------- */
  const FS = E.ROOMCFG.study.fixed;
  const windowEm = new Emitter(g, 160, 46, true, roomOut.study, LISTENERS.study, true);    // âm nền ngoài cửa sổ
  const fireEm = new Emitter(g, FS.fireplace.x + 24, FS.fireplace.y + 50, false, roomOut.study, LISTENERS.study, true);   // lò sưởi: âm nền
  const headEm = new Emitter(g, 160, 100, false, roomOut.study, LISTENERS.study);          // tai nghe nằm đúng điểm nghe: pan = 0, gain = 1
  const wallClockEm = new Emitter(g, 227, 37, false, roomOut.bed, LISTENERS.bed, true);    // tích tắc: âm nền
  const bedWindowEm = new Emitter(g, 160, 42, true, roomOut.bed, LISTENERS.bed, true);     // âm nền ngoài cửa sổ
  const sceneEm = new Emitter(g, 160, 60, false, roomOut.out, LISTENERS.out);              // âm thanh khung cảnh: ngay phía sau lưng, nghe đều hai tai
  sceneEm.scale = SCENE_GAIN;
  const outHeadEm = new Emitter(g, 160, 100, false, roomOut.out, LISTENERS.out);           // tai nghe của người ngồi xích đu (dùng chung cài đặt với tai nghe phòng học)

  function applyWindow(): void { windowEm.play(BUF.clear && BUF[state.weather]); windowEm.setLevel(state.windowOn, state.windowVol); }
  function applyBedWindow(): void { bedWindowEm.play(BUF.stars && BUF[BED_WEATHER_BUF[state.bed.weather]]); bedWindowEm.setLevel(state.bed.windowOn, state.bed.windowVol); }
  function applyFire(): void { FS.fireplace.x = state.fireSide === "left" ? 6 : 272; fireEm.setPos(FS.fireplace.x + 23, 90); fireEm.play(BUF.fire); fireEm.setLevel(state.fireOn, state.fireVol); }
  function applyHeadphone(): void {
    const h = state.headphone, b = lofiBuf("lofi", h.track);
    headEm.play(b, LOFI_XF); headEm.setLevel(h.on, h.vol);
    outHeadEm.play(b, LOFI_XF); outHeadEm.setLevel(h.on, h.vol);   // cùng một tai nghe, nghe được cả trong nhà lẫn ngoài sân
  }
  function applyScene(): void { const so = state.out; sceneEm.play(sceneBuf(so.scene)); sceneEm.setLevel(so.on, so.vol); }
  function applyRadio(): void { E.itemsById.forEach(o => { if (o.data.type === "radio") applyItemAudio(o); }); }
  function applyWallClock(): void { wallClockEm.setLevel(state.bed.clock.on, state.bed.clock.vol); }   // tiếng tích tắc phát từng giây (xem vòng lặp đồng hồ treo tường)
  /** Phát một lần thẳng vào Master (tiếng bấm công tắc đèn, chuông hết giờ Pomodoro) */
  function playMaster(buf: AudioBuffer | null): void {
    if (!ctx || !buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf; const gn = ctx.createGain(); gn.gain.value = 0.8; s.connect(gn); gn.connect(g.master!); s.start();
  }
  const playClick = () => playMaster(BUF.click);
  const playBell = () => playMaster(BUF.bell);

  /* ---------- Mèo rù rù theo lượt (PRD v5.18; thời lượng ở areas/items-audio/engine/catPurr.ts) ----------
     Bật mèo hoặc vào phòng thì rù rù ngay một lượt 10–15 giây, rồi im 3–5 phút, lặp lại; mỗi con một lịch riêng.
     Hệ số to/nhỏ của lượt đặt ở em.input.gain, tách khỏi em.cur.g mà wakeCat dùng để tắt tiếng lúc mèo kêu "meo". */
  const catPurrSpeed = { on: 1, off: 1 };   // chỉ test E2E đổi để tua nhanh thời gian
  function catPurrStart(em: Emitter | null): void {
    if (!ctx || !em || !em.input) return;
    clearTimeout(em.pt);
    const gp = em.input.gain, fade = CatPurr.PURR_FADE_SEC / catPurrSpeed.on;
    if (!em.purring) { gp.cancelScheduledValues(ctx.currentTime); gp.setValueAtTime(0, ctx.currentTime); }
    const burst = () => {
      em.purring = true; em.bursts = (em.bursts || 0) + 1;
      ramp(gp, 1, fade);
      em.pt = setTimeout(() => {
        em.purring = false; ramp(gp, 0, fade);
        em.pt = setTimeout(burst, CatPurr.purrOffSec() / catPurrSpeed.off * 1000);
      }, CatPurr.purrOnSec() / catPurrSpeed.on * 1000);
    };
    burst();
  }
  function catPurrStop(em: Emitter | null): void { if (!em) return; clearTimeout(em.pt); em.pt = 0; em.purring = false; }

  /* ---------- Âm thanh đồ vật ---------- */
  function itemBuffer(d: ItemData): AudioBuffer | null {
    switch (d.type) {
      case "headphone": case "radio": return lofiBuf("lofi", d.track);
      case "vinyl": return lofiBuf("sleep", d.track);
      case "diffuser": return BUF.bubble;
      default: return BUF[d.type];
    }
  }
  function applyItemAudio(o: ItemObj): void {
    if (!ctx || !o.em) return;
    o.em.play(itemBuffer(o.data), ["radio", "vinyl"].includes(o.data.type) ? LOFI_XF : 0.3);
    o.em.setLevel(o.data.on, o.data.vol);
    if (o.data.type === "cat") {   // rù rù theo lượt: vừa bật (hoặc vừa có âm thanh) thì rù rù ngay, tắt thì dừng lịch
      if (!o.data.on || !o.em.cur) catPurrStop(o.em); else if (!o.em.pt) catPurrStart(o.em);
    }
  }
  /** Nguồn âm mới cho đồ vật phát âm thanh, đặt ở phòng hiện tại */
  function itemEmitter(type: string, x: number, y: number): Emitter | null {
    const t = TYPES[type]; if (!t.sound) return null;
    const em = new Emitter(g, x, y, !!t.hp, roomOut[E.ROOM.cur], LISTENERS[E.ROOM.cur], t.bg);
    if (t.gain) em.scale = t.gain;
    return em;
  }

  /** Thỉnh thoảng có tiếng còi xe rất nhỏ ở khung cảnh thành phố: 30–50 giây một lần, trung bình 40 giây (trước 16/11: ~60 giây, xen tiếng nói chuyện) */
  function scheduleCityExtras(): void {
    setTimeout(() => {
      if (ctx && E.ROOM.cur === "out" && state.out.scene === "city" && state.out.on) sceneEm.oneShot(BUF.horn, (0.35 + Math.random() * 0.25) * 1.5 * SCENE_GAIN);
      scheduleCityExtras();
    }, (30 + Math.random() * 20) * 1000);
  }

  if (ctx) {
    applyWindow(); applyFire(); applyBedWindow(); applyHeadphone(); applyWallClock(); applyScene();   // chỉ đặt mức âm; bộ đệm dựng sau cú nhấp đầu (startAudio)
    (["study", "bed", "out"] as const).forEach(k => { roomOut[k]!.gain.value = E.ROOM.cur === k ? 1 : 0; });
  }
  function startAudio(): void {   // sau cú nhấp đầu: dựng và gắn âm thanh, mỗi nguồn một tác vụ riêng để không chặn luồng chính lâu
    const steps = [() => E.itemsById.forEach(applyItemAudio), applyHeadphone, applyWindow, applyFire, applyBedWindow, applyWallClock, applyScene];
    steps.forEach((f, i) => setTimeout(f, i * 50));
    SCENE_IDS.forEach((id, i) => setTimeout(() => sceneBuf(id), 1500 + 400 * i));   // dựng sẵn âm các khung cảnh còn lại, mỗi cảnh một nhịp
  }
  /** Tiếng tích tắc đồng hồ treo tường (Phòng ngủ), mỗi giây */
  function startWallClock(): void {
    let wallTk = false;
    setInterval(() => { if (ctx && audioReady && E.ROOM.cur === "bed" && state.bed.clock.on) { wallTk = !wallTk; wallClockEm.oneShot(wallTk ? BUF.tick : BUF.tock, 1, true); } }, 1000);
  }

  /** Chớp sấm (Phòng học, trời giông) theo đúng nhịp tiếng sấm trong bộ đệm 12 giây */
  function lightningOn(): boolean {
    if (state.weather !== "storm") return false;
    let ph;
    if (ctx && audioReady && windowEm.cur) ph = ((ctx.currentTime - windowEm.cur.start) % 12 + 12) % 12;
    else ph = (performance.now() / 1000) % 12;
    return (ph > 2.6 && ph < 2.72) || (ph > 2.82 && ph < 2.9) || (ph > 8.1 && ph < 8.2);
  }

  /** Âm lượng tổng (bảng âm lượng) */
  function applyMaster(): void { if (ctx) ramp(g.master!.gain, masterGainOf(), 0.1); }
  /** Cross-fade âm thanh nền khi đổi phòng */
  function crossfadeRoom(from: RoomId, to: RoomId): void { if (ctx) { ramp(roomOut[from]!.gain, 0, 0.3); ramp(roomOut[to]!.gain, 1, 0.3); } }
  /** Hẹn giờ ngủ: âm tổng về mức v trong t giây */
  function fadeTo(v: number, t: number): void { if (ctx) ramp(g.fade!.gain, v, t); }
  /** Hết giờ ngủ: tắt hẳn âm thanh, chờ chạm để bật lại (AC-06.1) */
  function sleepEnd(): void {
    if (!ctx) return;
    ramp(g.fade!.gain, 0, 0.1);
    setTimeout(() => ctx.suspend().then(() => {
      g.fade!.gain.value = 1; audioReady = false;
      const note = document.getElementById("sleepNote"); if (note) note.hidden = false;   // "Hết giờ ngủ · chạm để bật lại âm thanh"
    }).catch(() => {}), 150);
  }

  return {
    ctx, graph: g, BUF, lofiCache, sceneBuf, renderTrackBusy,
    windowEm, fireEm, headEm, bedWindowEm, sceneEm, outHeadEm,
    applyWindow, applyBedWindow, applyFire, applyHeadphone, applyScene, applyRadio, applyWallClock, applyItemAudio, applyMaster,
    playClick, playBell, itemEmitter, catPurrStart, catPurrStop, catPurrSpeed, scheduleCityExtras, startWallClock,
    lightningOn, crossfadeRoom, fadeTo, sleepEnd,
  };
}
export type Sounds = ReturnType<typeof createSounds>;
