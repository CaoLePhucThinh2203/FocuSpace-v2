/**
 * Âm thanh của Căn phòng (PRD 5.1, 5.2, 6.2; UC.03): bộ đệm tổng hợp dựng khi cần, nhạc Lo-fi, nguồn âm cố định của từng phòng,
 * âm thanh đồ vật, mèo rù rù theo lượt, tiếng còi xe ở khung cảnh Thành phố, tích tắc đồng hồ treo tường.
 * Chép từ engine cũ, khối "AUDIO ENGINE" và "Nguồn âm cố định của từng phòng" (Bước 4c).
 */
import * as CatPurr from "../../../areas/items-audio/engine/catPurr";
import { LISTENERS, TYPES, clamp, type RoomId } from "../../core/config";
import type { Engine, ItemObj } from "../../core/engine";
import type { ItemData } from "../../core/state";
import type { BedKey } from "./ambience";
import { createBedBuilder } from "./bedBuilder";
import type { BedId } from "./bedRender";
import { BELL_SEC } from "./bell";
import { keepSet } from "./cacheKeep";
import { Emitter, LOFI_XF, createAudioGraph, type Bed, type Sound } from "./graph";
import { LOFI, SLEEP_LOFI, renderLofi } from "./lofi";
import { createSynth } from "./synth";

type LofiKind = "lofi" | "sleep";
/** Mọi tiếng của khung cảnh sân vườn còn 50% */
const SCENE_GAIN = 0.5;
const BED_WEATHER_BUF: Record<string, BedKey> = { stars: "stars", rain: "roof", wind: "wind" };
/** Đồ vật phát âm nền (đồ vật nhạc Lo-fi dùng lofiBuf) */
const ITEM_BED: Partial<Record<string, BedKey>> = { tv: "tv", cat: "cat", musicbox: "musicbox", fan: "fan", diffuser: "bubble" };

export function createSounds(E: Engine) {
  const { tel, state } = E;
  const masterGainOf = () => state.masterOn ? state.masterVol / 0.8 * 0.75 : 0;   // 80% = mức gốc (0.75), kéo tới 100% để to hơn
  const g = createAudioGraph(tel, masterGainOf());
  const { ctx, roomOut } = g;
  const syn = createSynth(g.SR);
  const { mkBuf, bedFrom, ramp } = g;

  /* H12 — Tuấn Hưng (tối ưu Lighthouse /room). Âm thanh tổng hợp chỉ dựng sau cú nhấp/phím đầu tiên (trình duyệt cũng chỉ cho phát tiếng từ lúc đó), mỗi bộ đệm dựng khi
     được dùng lần đầu rồi giữ lại: mở trang không còn tác vụ dài nhiều giây trên luồng chính (Lighthouse: Total Blocking Time). */
  let audioWanted = false, audioReady = false;
  /** Tiếng phát một lần (meo, tích tắc, công tắc, chuông, còi xe) */
  const SHOT: Record<string, AudioBuffer | null> = {};
  function lazy<T>(into: Record<string, T | null>, defs: Record<string, () => T | null>): void {
    if (!ctx) return;
    Object.entries(defs).forEach(([k, make]) => { let v: T | null = null; Object.defineProperty(into, k, { enumerable: true, get: () => v || (audioWanted ? (v = make()) : null) }); });
  }
  lazy(SHOT, {
    meow: () => mkBuf(0.75, syn.meowFill), tick: () => mkBuf(0.06, syn.softTickFill(1150)), tock: () => mkBuf(0.06, syn.softTickFill(950)),
    click: () => mkBuf(0.05, syn.clickFill), bell: () => mkBuf(BELL_SEC, syn.bell.fill, 1),
    horn: () => mkBuf(0.8, syn.hornFill),   // Sân vườn
  });
  /* Âm nền phát lặp (ambience.ts: thời tiết, đồ vật, khung cảnh Sân vườn) — PRD v6.16: dựng ở Web Worker (bedBuilder.ts) khi được dùng,
     hình không còn đứng 0,2–1,6 giây mỗi âm; chỉ dựng âm đang dùng (không dựng sẵn cả 5 khung cảnh), giữ thêm 1 âm vừa nghe, bỏ các âm khác. */
  const builder = createBedBuilder(g.SR, { onError: e => console.warn("FocuSpace: dựng âm nền lỗi", e) });   // telemetry chưa có loại lỗi này (đổi API, CSDL)
  const bedCache = new Map<BedId, Bed>(), bedPending = new Set<BedId>();
  let bedRecent: BedId[] = [];
  /** Âm nền đã dựng (null: đang dựng hoặc chưa bật âm thanh — nguồn âm giữ âm cũ tới khi có âm mới) */
  function bed(id: BedId): Bed | null {
    bedRecent = [id].concat(bedRecent.filter(k => k !== id));
    return bedCache.get(id) ?? null;
  }
  /** Âm nền đang dùng ở cả ba phòng, kèm phòng của nó */
  function bedsInUse(): Map<BedId, RoomId> {
    const u = new Map<BedId, RoomId>([
      [`beds.${state.weather}` as BedId, "study"], ["beds.fire", "study"],
      [`beds.${BED_WEATHER_BUF[state.bed.weather]}`, "bed"], [`scenes.${state.out.scene}`, "out"],
    ]);
    ([["study", state.items], ["bed", state.bed.items]] as const).forEach(([room, items]) => items.forEach(d => {
      const k = ITEM_BED[d.type]; if (k && !u.has(`beds.${k}`)) u.set(`beds.${k}`, room);
    }));
    return u;
  }
  /** Xin dựng các âm nền đang dùng còn thiếu (âm của phòng `cur` dựng trước), rút khỏi hàng chờ âm không còn dùng */
  function requestBeds(cur: RoomId = E.ROOM.cur): void {
    if (!ctx || !audioWanted) return;
    const u = bedsInUse();
    builder.prune(id => u.has(id));
    u.forEach((room, id) => {
      if (bedCache.has(id)) return;
      const p = builder.build(id, room === cur ? 1 : 0);
      if (bedPending.has(id)) return;   // đang chờ: build() chỉ nâng ưu tiên
      bedPending.add(id);
      p.then(r => {
        bedPending.delete(id);
        if (!r) return;
        bedCache.set(id, bedFrom(r)!);
        const keep = keepSet(bedsInUse().keys(), bedRecent, k => bedCache.has(k));
        bedCache.forEach((_, k) => { if (!keep.has(k)) bedCache.delete(k); });
        applyBeds();
      }, () => bedPending.delete(id));   // lỗi đã báo ở onError
    });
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
      const keep = keepSet(lofiInUse(), lofiRecent, k => !!lofiCache[k.slice(0, -1) as LofiKind][+k.slice(-1)]);   // bỏ bài không còn dùng khỏi bộ nhớ, trừ 1 bài vừa nghe
      (["lofi", "sleep"] as const).forEach(k => lofiCache[k].forEach((x, j) => { if (x && !keep.has(k + j)) lofiCache[k][j] = null; }));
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

  function applyWindow(): void { requestBeds(); windowEm.play(bed(`beds.${state.weather}` as BedId)); windowEm.setLevel(state.windowOn, state.windowVol); }
  function applyBedWindow(): void { requestBeds(); bedWindowEm.play(bed(`beds.${BED_WEATHER_BUF[state.bed.weather]}`)); bedWindowEm.setLevel(state.bed.windowOn, state.bed.windowVol); }
  function applyFire(): void { requestBeds(); FS.fireplace.x = state.fireSide === "left" ? 6 : 272; fireEm.setPos(FS.fireplace.x + 23, 90); fireEm.play(bed("beds.fire")); fireEm.setLevel(state.fireOn, state.fireVol); }
  function applyHeadphone(): void {
    const h = state.headphone, b = lofiBuf("lofi", h.track);
    headEm.play(b, LOFI_XF); headEm.setLevel(h.on, h.vol);
    outHeadEm.play(b, LOFI_XF); outHeadEm.setLevel(h.on, h.vol);   // cùng một tai nghe, nghe được cả trong nhà lẫn ngoài sân
  }
  function applyScene(): void { requestBeds(); const so = state.out; sceneEm.play(bed(`scenes.${so.scene}`)); sceneEm.setLevel(so.on, so.vol); }
  /** Một âm nền vừa dựng xong: gắn vào các nguồn đang chờ nó */
  function applyBeds(): void { applyWindow(); applyFire(); applyBedWindow(); applyScene(); E.itemsById.forEach(o => { if (ITEM_BED[o.data.type]) applyItemAudio(o); }); }
  function applyRadio(): void { E.itemsById.forEach(o => { if (o.data.type === "radio") applyItemAudio(o); }); }
  function applyWallClock(): void { wallClockEm.setLevel(state.bed.clock.on, state.bed.clock.vol); }   // tiếng tích tắc phát từng giây (xem vòng lặp đồng hồ treo tường)
  /** Phát một lần thẳng vào Master (tiếng bấm công tắc đèn, chuông hết giờ Pomodoro) */
  function playMaster(buf: AudioBuffer | null): void {
    if (!ctx || !buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf; const gn = ctx.createGain(); gn.gain.value = 0.8; s.connect(gn); gn.connect(g.master!); s.start();
  }
  const playClick = () => playMaster(SHOT.click);
  const playBell = () => playMaster(SHOT.bell);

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
  function itemBuffer(d: ItemData): Sound | null {
    switch (d.type) {
      case "headphone": case "radio": return lofiBuf("lofi", d.track);
      case "vinyl": return lofiBuf("sleep", d.track);
      default: { const k = ITEM_BED[d.type]; return k ? bed(`beds.${k}`) : null; }
    }
  }
  function applyItemAudio(o: ItemObj): void {
    if (!ctx || !o.em) return;
    if (ITEM_BED[o.data.type]) requestBeds();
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
      if (ctx && E.ROOM.cur === "out" && state.out.scene === "city" && state.out.on) sceneEm.oneShot(SHOT.horn, (0.35 + Math.random() * 0.25) * 1.5 * SCENE_GAIN);
      scheduleCityExtras();
    }, (30 + Math.random() * 20) * 1000);
  }

  if (ctx) {
    applyWindow(); applyFire(); applyBedWindow(); applyHeadphone(); applyWallClock(); applyScene();   // chỉ đặt mức âm; bộ đệm dựng sau cú nhấp đầu (startAudio)
    (["study", "bed", "out"] as const).forEach(k => { roomOut[k]!.gain.value = E.ROOM.cur === k ? 1 : 0; });
  }
  function startAudio(): void {   // sau cú nhấp đầu: xin dựng mọi âm nền đang dùng một lượt (phòng đang đứng trước), rồi gắn âm thanh, mỗi nguồn một tác vụ riêng
    requestBeds();
    const steps = [() => E.itemsById.forEach(applyItemAudio), applyHeadphone, applyWindow, applyFire, applyBedWindow, applyWallClock, applyScene];
    steps.forEach((f, i) => setTimeout(f, i * 50));
  }
  /** Tiếng tích tắc đồng hồ treo tường (Phòng ngủ), mỗi giây */
  function startWallClock(): void {
    let wallTk = false;
    setInterval(() => { if (ctx && audioReady && E.ROOM.cur === "bed" && state.bed.clock.on) { wallTk = !wallTk; wallClockEm.oneShot(wallTk ? SHOT.tick : SHOT.tock, 1, true); } }, 1000);
  }

  /**
   * Chớp sấm (Phòng học, trời giông, PRD v6.12): mỗi tiếng sấm phát ngẫu nhiên kèm lịch chớp đi trước tiếng sấm D / 343 giây (ambience.ts, thunder.ts).
   * Chưa bật được âm thanh (trình duyệt chặn tự phát) thì chớp theo nhịp 20 giây cho trời vẫn có chớp.
   */
  function lightningOn(): boolean {
    if (state.weather !== "storm") return false;
    if (ctx && audioReady && windowEm.cur) return windowEm.marked(ctx.currentTime);
    const ph = (performance.now() / 1000) % 20;
    return (ph > 2.6 && ph < 2.72) || (ph > 2.82 && ph < 2.9);
  }

  /** Âm lượng tổng (bảng âm lượng) */
  function applyMaster(): void { if (ctx) ramp(g.master!.gain, masterGainOf(), 0.1); }
  /** Cross-fade âm thanh nền khi đổi phòng */
  function crossfadeRoom(from: RoomId, to: RoomId): void { if (ctx) { ramp(roomOut[from]!.gain, 0, 0.3); ramp(roomOut[to]!.gain, 1, 0.3); requestBeds(to); } }   // âm phòng mới chưa dựng xong thì dựng trước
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
    ctx, graph: g, SHOT, lofiCache, bedCache, bedIdle: builder.idle, renderTrackBusy,
    windowEm, fireEm, headEm, bedWindowEm, sceneEm, outHeadEm,
    applyWindow, applyBedWindow, applyFire, applyHeadphone, applyScene, applyRadio, applyWallClock, applyItemAudio, applyMaster,
    playClick, playBell, itemEmitter, catPurrStart, catPurrStop, catPurrSpeed, scheduleCityExtras, startWallClock,
    lightningOn, crossfadeRoom, fadeTo, sleepEnd,
  };
}
export type Sounds = ReturnType<typeof createSounds>;
