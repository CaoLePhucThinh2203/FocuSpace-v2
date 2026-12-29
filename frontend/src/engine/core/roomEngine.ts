/**
 * Engine Căn phòng — điều phối (docs/ENGINE-REFACTOR.md mục 3): tạo trạng thái và các hệ thống, vòng lặp 10 FPS,
 * dựng / dọn phòng khi chuyển phòng, hook kiểm thử window.__focuspace. Chạy trong trang /room (areas/study/pages/Room.tsx)
 * trên khung ROOM_MARKUP đã có trong DOM. Engine đọc/ghi LocalStorage khóa "focuspace.room.v4";
 * areas/study/roomSync.ts đồng bộ khóa này với /room-state.
 *
 * Bản đầu là phần <script> của prototype/web/room.html; Bước 0–4 tách thành các module dưới đây mà không đổi hình, âm thanh, hành vi.
 * Thứ tự gọi Math.random lúc khởi động và trong mỗi nhịp giữ như bản gốc (ảnh mẫu gieo Math.random, e2e/engineHarness.ts).
 */
import { startRoomTelemetry } from "../../areas/garden/telemetry";
import { SLEEP_OFF } from "../../areas/bedroom/engine/sleepTimer";
import * as Placement from "../../areas/items-audio/engine/placement";
import { LayerCache } from "./layerCache";
import { BED_WEATHERS, CURT_T, D_MAX, H, LISTENERS, SCENES, STORAGE_KEY, TYPES, W, WEATHERS, W_HALF, clamp, spatial } from "./config";
import type { Engine, MixRow, RoomCfg } from "./engine";
import { loadState } from "./state";
import { $, initRotation } from "./viewport";
import { ITEM_ART } from "../data/items";
import { drawStudyDesk, drawStudyLight, drawStudyStatic } from "../data/rooms/study";
import { drawBedLight, drawBedStatic } from "../data/rooms/bed";
import { drawOutForeground, drawOutLight, drawOutStatic } from "../data/rooms/out";
import { drawCurtains } from "../data/rooms/curtains";
import { drawHeadNotes, drawStudyCharacter, setCharacter } from "../data/rooms/character";
import { loadCharacter } from "../../areas/study/engine/character";
import { drawFire, drawStudyWindow } from "../data/rooms/studyAnim";
import { drawBedAnim } from "../data/rooms/bedAnim";
import { drawOutAnim } from "../data/rooms/outAnim";
import { itemLights } from "../systems/lighting";
import { createParticles } from "../systems/particles";
import { ITEM_FX, paintSprite, type SpriteData } from "../systems/sprites";
import { createSounds } from "../systems/audio/sounds";
import { createItems } from "../systems/interaction";
import { createTray } from "../ui/tray";
import { createPomodoroUI, loadPomo } from "../ui/pomodoro";
import { createSleepUI } from "../ui/sleep";
import { createPopover } from "../ui/popover";
import { createRoomNav } from "../ui/roomNav";

type TestWindow = Window & { __focuspacePauseLoop?: boolean; __focuspace?: unknown };

export function startRoomEngine(): void {
  const tel = startRoomTelemetry();   // N10: phiên sử dụng, Pomodoro, lỗi client → POST /telemetry/batch (areas/garden/telemetry.ts)
  const state = loadState();
  setCharacter(loadCharacter(localStorage));   // nhân vật tự vẽ ở Xưởng vẽ (FR-PAGE-09), không có thì nhân vật mặc định
  const { cfg: pomoCfg, pomo } = loadPomo();
  initRotation();

  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  function save(interaction = true): void {   // lưu sau 250 ms; mỗi lần người dùng đổi phòng/đồ là một tương tác (FR-TEL-01)
    if (interaction) tel.track("interaction");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
      catch (e) { console.warn("FocuSpace: trình duyệt chặn lưu cục bộ", e); tel.error("storage_write", String(e)); }
    }, 250);
  }

  /* ---------- Cấu hình từng phòng (vẽ một nhịp: stepStudy, stepBed, stepOut bên dưới) ---------- */
  const headphoneRow: MixRow = { label: "Tai nghe", get: () => [state.headphone.on, state.headphone.vol], set: (on, v) => { state.headphone.on = on; state.headphone.vol = v; S.applyHeadphone(); } };   // Phòng học + Sân vườn
  const ROOMCFG: Record<"study" | "bed" | "out", RoomCfg> = {
    study: {
      name: "Phòng học",
      sound: ["tv", "cat", "clock"],
      list: () => state.items, setList: v => { state.items = v; },
      get surfaces() { return Placement.studyGeometry(state.fireSide).surfaces; },   // mặt bàn + mặt trên lò sưởi (areas/items-audio/engine/placement.ts)
      shelves: Placement.STUDY_SHELVES,   // 3 tầng giá treo tường: đồ kéo lại gần sẽ tự khớp vào
      fixed: {
        window:    { x: 112, y: 6,  w: 96, h: 74, label: "Cửa sổ · thời tiết & rèm" },
        fireplace: { x: 272, y: 40, w: 50, h: 80, label: "Lò sưởi" },   // khớp hình lò: mặt lò y 40 → đáy chân lò y 120
        rug:       { x: 66,  y: 150, w: 188, h: 26, label: "Thảm · đổi họa tiết" },
        headphone: { x: 146, y: 73, w: 28, h: 20, label: "Tai nghe · nhạc Lo-fi" },
      },
      drawBack: () => drawStudyStatic(bg, { fireSide: state.fireSide, rug: state.studyRug }),
      step: stepStudy,
      mixRows: () => [
        { label: "Cửa sổ · " + WEATHERS.find(w => w.id === state.weather)!.label, get: () => [state.windowOn, state.windowVol], set: (on, v) => { state.windowOn = on; state.windowVol = v; S.applyWindow(); } },
        { label: "Lò sưởi", get: () => [state.fireOn, state.fireVol], set: (on, v) => { state.fireOn = on; state.fireVol = v; S.applyFire(); } },
        headphoneRow,
      ],
    },
    bed: {
      name: "Phòng ngủ",
      sound: ["radio", "diffuser", "vinyl", "musicbox", "fan", "cat", "clock"],
      list: () => state.bed.items, setList: v => { state.bed.items = v; },
      shelves: Placement.BED_GEOMETRY.shelves,     // giá treo tường + ngăn trên tủ đầu giường (placement.ts)
      surfaces: Placement.BED_GEOMETRY.surfaces,   // mặt tủ đầu giường, mặt chăn
      fixed: {
        window:  { x: 122, y: 6,  w: 76, h: 68, label: "Cửa sổ · thời tiết & rèm" },
        bedlamp: { x: 285, y: 96, w: 18, h: 28, label: "Đèn ngủ · bật/tắt" },
        wallclock: { x: 215, y: 26, w: 25, h: 25, label: "Đồng hồ treo tường" },
        rug:     { x: 174, y: 124, w: 142, h: 49, label: "Thảm · đổi họa tiết" },   // khớp thảm Phòng ngủ (x 174–316, đáy y 173); mép trên chừa 2 px cho đèn ngủ
      },
      drawBack: () => drawBedStatic(bg, { rug: state.rug }),
      step: stepBed,
      mixRows: () => {
        const bs = state.bed;
        return [
          { label: "Cửa sổ · " + BED_WEATHERS.find(w => w.id === bs.weather)!.label, get: () => [bs.windowOn, bs.windowVol], set: (on, v) => { bs.windowOn = on; bs.windowVol = v; S.applyBedWindow(); } },
          { label: "Đồng hồ tích tắc", get: () => [bs.clock.on, bs.clock.vol], set: (on, v) => { bs.clock.on = on; bs.clock.vol = v; S.applyWallClock(); } },
        ];
      },
    },
    out: {
      name: "Sân vườn",
      sound: [],
      list: () => [], setList: () => {},
      surfaces: [], shelves: [],
      fixed: {
        headphone: { x: 146, y: 87, w: 28,  h: 23,  label: "Tai nghe · nhạc Lo-fi" },
      },
      drawBack: outBackdrop,
      step: stepOut,
      mixRows: () => {
        const so = state.out;
        return [
          { label: "Khung cảnh · " + SCENES.find(x => x.id === so.scene)!.label, get: () => [so.on, so.vol], set: (on, v) => { so.on = on; so.vol = v; S.applyScene(); } },
          headphoneRow,
        ];
      },
    },
  };

  const E = {
    tel, state, ROOMCFG, pomo, pomoCfg, save, redrawBg,
    ROOM: { cur: state.room, busy: false },
    itemsById: new Map(), lampObj: null, frame: 0, S: 2,
    sleep: { ...SLEEP_OFF },   // min: mức đã chọn; chọn xong chờ bấm Bắt đầu như Pomodoro (areas/bedroom/engine/sleepTimer.ts)
    sprite: { get lampOn() { return state.lampOn; }, catWake: new Map<string, number>(), pomo },
  } as unknown as Engine;
  const { ROOM, itemsById } = E;
  const S = E.sounds = createSounds(E);

  /* ---------- Lớp canvas: tĩnh (bgCv), hoạt hoạ 10 FPS (animCv), ánh sáng 160×90 (lightCv) ---------- */
  const bg = $<HTMLCanvasElement>("bgCv").getContext("2d")!, an = $<HTMLCanvasElement>("animCv").getContext("2d")!, li = $<HTMLCanvasElement>("lightCv").getContext("2d")!;
  drawStudyStatic(bg, { fireSide: state.fireSide, rug: state.studyRug });
  const deskLayer = new LayerCache(W, H);   // bàn học: vẽ một lần (core/layerCache.ts, hình ở data/rooms/study.ts)
  const P = createParticles();
  let flipFrame = -1, blink = false;
  let curtAmt = CURT_T[state.curtain] || 0;      // 0 = rèm mở, 0.5 = che một phần, 1 = đóng kín
  let curtBed = CURT_T[state.bed.curtain] || 0;
  if (S.ctx) S.scheduleCityExtras();
  const fgCache = document.createElement("canvas"); fgCache.width = W; fgCache.height = H;   // Sân vườn: nhà + cây (vẽ lại khi đổi cảnh)
  function outBackdrop(): void {
    bg.clearRect(0, 0, W, H); drawOutStatic(bg, { scene: state.out.scene });
    const f = fgCache.getContext("2d")!; f.clearRect(0, 0, W, H); drawOutForeground(f, { scene: state.out.scene });
  }
  function redrawBg(): void {
    bg.clearRect(0, 0, W, H);
    ROOMCFG[ROOM.cur].drawBack();
  }

  E.items = createItems(E);
  E.tray = createTray(E);
  E.pomoUI = createPomodoroUI(E);
  E.sleepUI = createSleepUI(E);
  S.startWallClock();
  E.pop = createPopover(E);
  E.nav = createRoomNav(E, { setupRoom, teardownRoom, outBackdrop });

  /* ---------- Lớp ánh sáng: engine gom trạng thái phòng và nguồn sáng đồ vật (systems/lighting.ts) ---------- */
  function spotsOf(flick: number) { const items = Array.from(itemsById.values(), o => o.data); return { hole: itemLights(items, ITEM_ART, "hole", flick), glow: itemLights(items, ITEM_ART, "glow", flick) }; }
  function drawLightStudy(): void {
    const flash = state.weather === "storm" && S.lightningOn(), flick = 0.9 + Math.random() * 0.1, lamp = E.lampObj;
    drawStudyLight(li, { weather: state.weather, lampOn: state.lampOn, fireOn: state.fireOn, fireSide: state.fireSide, curtAmt,
      lamp: lamp && { x: lamp.data.x, y: lamp.data.y }, flash, flick, spots: spotsOf(flick) });
  }
  function drawLightBed(f: number): void {
    const bs = state.bed, flick = 0.9 + Math.random() * 0.1;
    const cats = [...itemsById.values()].filter(o => o.data.type === "cat").map(o => ({ x: o.data.x, y: o.data.y, canvas: o.ctx.canvas }));
    drawBedLight(li, { weather: bs.weather, lampOn: bs.lampOn, curtAmt: curtBed, frame: f, spots: spotsOf(flick), cats });
  }

  /* ---------- Một nhịp (10 FPS — PRD 6.1) ---------- */
  /** Lật trang sách: 90 nhịp một lần, mỗi lần 5 nhịp (Phòng học, Sân vườn) */
  function stepFlip(frame: number): void {
    if (frame % 90 === 0) flipFrame = 0; else if (flipFrame >= 0) { flipFrame++; if (flipFrame > 4) flipFrame = -1; }
  }
  function stepStudy(frame: number): void {
    stepFlip(frame);
    curtAmt += clamp((CURT_T[state.curtain] || 0) - curtAmt, -0.15, 0.15);
    an.clearRect(0, 0, W, H);
    drawStudyWindow(an, frame, { weather: state.weather, lightning: S.lightningOn, particles: P });
    drawCurtains(an, curtAmt, "study");
    drawFire(an, { fireSide: state.fireSide, fireOn: state.fireOn });
    an.drawImage(deskLayer.get("desk", drawStudyDesk), 0, 0);
    drawStudyCharacter(an, frame, blink, flipFrame);   // hình nhân vật vẽ đè lên bàn (PRD v6.5)
    if (state.headphone.on) drawHeadNotes(an, frame);
    drawLightStudy();
  }
  function stepBed(frame: number): void {
    curtBed += clamp(CURT_T[state.bed.curtain] - curtBed, -0.15, 0.15);
    an.clearRect(0, 0, W, H);
    drawBedAnim(an, frame, { weather: state.bed.weather, curtAmt: curtBed, lampOn: state.bed.lampOn, particles: P });
    drawLightBed(frame);
  }
  function stepOut(frame: number): void {
    stepFlip(frame);
    an.clearRect(0, 0, W, H);
    drawOutAnim(an, frame, { scene: state.out.scene, headphoneOn: state.headphone.on, flipFrame, blink, foreground: fgCache, particles: P });
    drawOutLight(li, { scene: state.out.scene, frame });
  }
  function tick(): void {
    const frame = ++E.frame;
    blink = frame % 42 === 0;
    ROOMCFG[ROOM.cur].step(frame);
    itemsById.forEach(E.items.drawItemSprite);
  }
  let lastT = 0, loopPaused = !!(window as TestWindow).__focuspacePauseLoop;   // chỉ kiểm thử bật, để vẽ tất định từ lúc tải (docs/ENGINE-REFACTOR.md, Bước 0)
  function loop(t: number): void {
    if (!loopPaused && !document.hidden && t - lastT >= 100) { lastT = t; tick(); }
    requestAnimationFrame(loop);
  }

  /* ---------- Dựng / dọn phòng ---------- */
  function setupRoom(): void {
    tel.track("room_visit", ROOM.cur);
    E.nav.renderRoomUI();
    S.applyFire(); redrawBg();
    E.items.buildHotspots();
    ROOMCFG[ROOM.cur].list().forEach(E.items.spawn);
    E.items.layout();
    an.clearRect(0, 0, W, H); li.clearRect(0, 0, 160, 90); tick();   // xóa khung hình/ánh sáng của phòng trước, vẽ ngay phòng mới (hết dư ảnh)
  }
  function teardownRoom(): void { E.items.clear(); }

  /* ---------- Khởi động ---------- */
  E.pomoUI.renderPomo(); E.sleepUI.renderSleep();
  setupRoom(); E.nav.buildNav();
  requestAnimationFrame(loop);
  // Nhạc Lo-fi: bài đang chọn của tai nghe, radio, đĩa than được dựng nền qua lofiBuf() khi gắn âm thanh (sau cú nhấp đầu)

  // Hook kiểm thử (kiểu ở e2e/focuspaceHook.ts) — giữ nguyên tên và hành vi
  const { sleep, pomoUI } = E;
  (window as TestWindow).__focuspace = {
    tel, spatial, state, D_MAX, W_HALF, LISTENERS, itemsById,
    windowEm: S.windowEm, bedWindowEm: S.bedWindowEm, sceneEm: S.sceneEm, outHeadEm: S.outHeadEm, fireEm: S.fireEm,
    setScene: E.nav.setScene, bedCache: S.bedCache, bedIdle: S.bedIdle, roomOut: S.graph.roomOut, fade: S.graph.fade, sleep, ROOM, switchRoom: E.nav.switchRoom,
    sleepRemaining: (s: number) => { sleep.running = true; sleep.endAt = Date.now() + s * 1000; },
    pomo, get pomoCfg() { return E.pomoCfg; },
    pomoSetRhythm: pomoUI.pomoSetRhythm, pomoSetCustom: pomoUI.pomoSetCustom, pomoSkip: pomoUI.pomoSkip, pomoReset: pomoUI.pomoReset,
    lofiCache: S.lofiCache,
    setCatPurrSpeed: (on: number, off = on) => { S.catPurrSpeed.on = on; S.catPurrSpeed.off = off; },
    // Vẽ tất định cho ảnh mẫu, đo hiệu năng: dừng vòng lặp rồi gọi tick() n lần (docs/ENGINE-REFACTOR.md, Bước 0)
    renderFrames: (n = 1, fromStart = true) => { loopPaused = true; if (fromStart) E.frame = 0; for (let i = 0; i < n; i++) tick(); return E.frame; },
    resumeLoop: () => { loopPaused = false; },
    // Trang /dev/sprites (chỉ bản dev) vẽ từng đồ vật bằng đúng hàm vẽ của engine (docs/ENGINE-REFACTOR.md, Bước 1)
    itemTypes: () => Object.keys(TYPES).map(k => ({ type: k, name: TYPES[k].name, group: TYPES[k].group, w: TYPES[k].w, h: TYPES[k].h, sound: !!TYPES[k].sound, animated: !!ITEM_FX[k] || Object.values(ITEM_ART[k].states).some(s => (s.ticks ?? 0) > 0), data: !!ITEM_ART[k] })),
    paintItem: (cv: HTMLCanvasElement, type: string, data: SpriteData & { wake?: number | null } = {}, f = 0) => {
      const t = TYPES[type]; if (!t) return;
      if (cv.width !== t.w) cv.width = t.w;
      if (cv.height !== t.h) cv.height = t.h;
      const c = cv.getContext("2d")!, lamp0 = state.lampOn, catWake = E.sprite.catWake;
      if (type === "lamp") state.lampOn = data.on !== false;   // đèn bàn đọc trạng thái phòng, trả lại ngay sau khi vẽ
      if (data.wake != null) catWake.set("dev", f - data.wake);   // mèo: số nhịp kể từ lúc được bấm
      try { paintSprite(c, type, { id: "dev", on: true, ...data }, f, E.sprite); } finally { state.lampOn = lamp0; catWake.delete("dev"); }
    },
    catPurrState: () => [...itemsById.values()].filter(o => o.data.type === "cat" && o.em)
      .map(o => ({ purring: !!o.em!.purring, gain: o.em!.input ? o.em!.input.gain.value : 0, bursts: o.em!.bursts || 0 })),
  };
}
