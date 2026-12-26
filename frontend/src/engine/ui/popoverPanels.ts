/**
 * Nội dung từng bảng của popover (UC.02–UC.06): mỗi vùng cố định hoặc kiểu đồ vật một hàm, trả HTML và phần gắn sự kiện.
 * Thêm bảng mới: viết hàm rồi khai báo ở FIXED_PANELS (vùng cố định) hoặc ITEM_PANELS (đồ vật); popover.ts không phải sửa.
 */
import { ART_N, BED_WEATHERS, CAT_COATS, TYPES, WEATHERS } from "../core/config";
import type { Engine, ItemObj } from "../core/engine";
import type { Curtain } from "../core/state";
import type { Emitter } from "../systems/audio/graph";
import { LOFI, SLEEP_LOFI, type LofiKind } from "../systems/audio/lofi";
import { RUGS } from "../data/rooms/bed";
import { STUDY_RUGS, type FireSide } from "../data/rooms/study";

export interface Panel { html: string; bind(): void }
/** Công cụ chung popover đưa cho mỗi bảng. Các hàm bind* chỉ gọi trong `Panel.bind`, lúc HTML đã vào trang. */
export interface PanelCtx {
  E: Engine;
  el: HTMLElement;
  q<T extends Element = HTMLElement>(sel: string): T;
  bindSwitch(id: string, get: () => boolean, set: (v: boolean) => void): void;
  bindVol(id: string, set: (v: number) => void): void;
  /** Nhóm nút chọn một: bấm nút có `data-<attr>` thì gọi set(giá trị), lưu, đánh dấu nút đó */
  bindPick(attr: string, set: (v: string) => void): void;
  close(): void;
  /** Đóng rồi mở lại đúng bảng này để vẽ lại nội dung */
  reopen(): void;
}

/* ---------- Mảnh HTML dùng chung ---------- */
const CURTAIN_LABELS: [Curtain, string][] = [["open", "Mở"], ["half", "Che một phần"], ["closed", "Che kín"]];
const DELETE_BTN = `<button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;

function head(t: string, d: string): string { return `<h3>${t}<button type="button" class="x" aria-label="Đóng">×</button></h3><p class="desc">${d}</p>`; }
function sw(id: string, on: boolean, label: string): string { return `<div class="row"><span>${label}</span><button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}" aria-label="${label}"></button></div>`; }
function volRow(id: string, v: number): string { return `<div class="vol"><div class="row"><label class="lbl" for="${id}">Âm lượng</label><span id="${id}Val">${Math.round(v * 100)}%</span></div><input type="range" id="${id}" min="0" max="100" value="${Math.round(v * 100)}"></div>`; }
function label(t: string): string { return `<div class="row"><span class="lbl">${t}</span></div>`; }
function trackList(kind: LofiKind, cur: number): string {
  const sleep = kind === "sleep";
  return label(sleep ? "Bài nhạc" : "Bài Lo-fi") + `<div class="seg list" role="group" aria-label="Chọn bài">${(sleep ? SLEEP_LOFI : LOFI).map((l, i) =>
    `<button type="button" data-t="${i}" data-kind="${kind}" aria-pressed="${(cur | 0) === i}">${l.name}</button>`).join("")}</div>`;
}
function spatialRow(em: Emitter): string {
  const sp = em.sp;
  if (sp.bg) return `<div class="spatial"><span>Âm nền: nghe đều hai tai ở mọi vị trí</span></div>`;
  return `<div class="spatial"><div class="meter-row"><span>Trái</span><span>Phải</span></div><div class="meter"><i style="left:${(sp.pan + 1) / 2 * 100}%"></i></div></div>`;   // v5.17: chỉ giữ thanh Trái/Phải, bỏ chữ "Trái 83%" ở giữa và dòng số suy giảm, khoảng cách
}

/* ---------- Vùng cố định của phòng ---------- */
function windowPanel({ E, q, bindSwitch, bindVol, bindPick }: PanelCtx): Panel {
  const bed = E.ROOM.cur === "bed", S = E.sounds;
  const win = bed ? E.state.bed : E.state;   // hai phòng cùng các trường weather, curtain, windowOn, windowVol
  const weathers = bed ? BED_WEATHERS : WEATHERS, apply = bed ? S.applyBedWindow : S.applyWindow;
  const sub = () => BED_WEATHERS.find(w => w.id === win.weather)!.sub!;
  return {
    html: head(bed ? "Cửa sổ phòng ngủ" : "Cửa sổ lớn", bed ? "Đổi bầu trời đêm và kéo rèm." : "Đổi thời tiết và kéo rèm.") +
      `<div class="seg${bed ? "" : " cols2"}" role="group" aria-label="Thời tiết">${weathers.map(w => `<button type="button" data-w="${w.id}"${w.sub ? ` title="${w.sub}"` : ""} aria-pressed="${win.weather === w.id}">${w.label}</button>`).join("")}</div>` +
      (bed ? `<p class="desc" id="wSub">${sub()}</p>` : "") +
      label("Rèm cửa") + `<div class="seg" role="group" aria-label="Rèm cửa">${CURTAIN_LABELS.map(([v, l]) => `<button type="button" data-c="${v}" aria-pressed="${win.curtain === v}">${l}</button>`).join("")}</div>` +
      sw("wOn", win.windowOn, "Âm thanh ngoài trời") + volRow("wVol", win.windowVol),
    bind() {
      bindPick("w", v => { win.weather = v; apply(); if (bed) q("#wSub").textContent = sub(); });
      bindPick("c", v => { win.curtain = v as Curtain; });
      bindSwitch("wOn", () => win.windowOn, v => { win.windowOn = v; apply(); });
      bindVol("wVol", v => { win.windowVol = v; apply(); });
    },
  };
}

function bedLampPanel({ E, bindSwitch }: PanelCtx): Panel {
  const bed = E.state.bed;
  return {
    html: head("Đèn ngủ", "Tắt đèn thì phòng chỉ còn ánh trăng.") + sw("bOn", bed.lampOn, "Bật đèn"),
    bind: () => bindSwitch("bOn", () => bed.lampOn, v => { bed.lampOn = v; E.sounds.playClick(); }),
  };
}

function headphonePanel({ E, bindSwitch, bindVol, bindPick }: PanelCtx): Panel {
  const st = E.state.headphone, S = E.sounds;
  return {
    html: head("Tai nghe", "Phát nhạc Lo-fi qua tai nghe.") + sw("rOn", st.on, "Phát nhạc") + volRow("rVol", st.vol) + trackList("lofi", st.track),
    bind() {
      bindSwitch("rOn", () => st.on, v => { st.on = v; S.applyHeadphone(); });
      bindVol("rVol", v => { st.vol = v; S.headEm.setLevel(st.on, v); });
      bindPick("t", v => { st.track = +v; S.applyHeadphone(); });
    },
  };
}

function wallClockPanel({ E, bindSwitch, bindVol }: PanelCtx): Panel {
  const wc = E.state.bed.clock, S = E.sounds;
  return {
    html: head("Đồng hồ treo tường", "Có tiếng tích tắc. Đặt hẹn giờ ngủ tại đây.") + sw("wcOn", wc.on, "Tiếng tích tắc") + volRow("wcVol", wc.vol) +
      `<div class="section"><h4>Hẹn giờ ngủ</h4>${E.sleepUI.sleepBox()}</div>`,
    bind() {
      bindSwitch("wcOn", () => wc.on, v => { wc.on = v; S.applyWallClock(); });
      bindVol("wcVol", v => { wc.vol = v; S.applyWallClock(); });
    },
  };
}

function fireplacePanel({ E, q, bindSwitch, bindVol, close }: PanelCtx): Panel {
  const { state } = E, S = E.sounds;
  const setSide = (v: FireSide) => { state.fireSide = v; S.applyFire(); E.redrawBg(); E.items.buildHotspots(); E.items.layout(); E.save(); close(); };
  return {
    html: head("Lò sưởi", "Tiếng củi cháy.") + sw("fOn", state.fireOn, "Đốt lửa") + volRow("fVol", state.fireVol) +
      `<div class="section"><h4>Vị trí lò sưởi</h4><div class="seg cols2"><button id="fSideL" aria-pressed="${state.fireSide === "left"}">Bên trái</button><button id="fSideR" aria-pressed="${state.fireSide !== "left"}">Bên phải</button></div></div>`,
    bind() {
      q("#fSideL").addEventListener("click", () => setSide("left"));
      q("#fSideR").addEventListener("click", () => setSide("right"));
      bindSwitch("fOn", () => state.fireOn, v => { state.fireOn = v; S.applyFire(); });
      bindVol("fVol", v => { state.fireVol = v; S.applyFire(); });
    },
  };
}

function rugPanel({ E, q, reopen }: PanelCtx): Panel {
  const { state } = E, bed = E.ROOM.cur === "bed", list = bed ? RUGS : STUDY_RUGS, cur = bed ? state.rug : state.studyRug;
  return {
    html: head("Thảm", bed ? "Chọn họa tiết thảm dưới giường." : "Chọn họa tiết thảm dưới bàn.") +
      `<div class="seg cols2">${list.map((r, i) => `<button id="rug${i}" aria-pressed="${cur === i}">${r.n}</button>`).join("")}</div>`,
    bind: () => list.forEach((_r, i) => q("#rug" + i).addEventListener("click", () => { if (bed) state.rug = i; else state.studyRug = i; E.redrawBg(); E.save(); reopen(); })),
  };
}

export const FIXED_PANELS: Record<string, (c: PanelCtx) => Panel> = {
  window: windowPanel, fireplace: fireplacePanel, rug: rugPanel, bedlamp: bedLampPanel, headphone: headphonePanel, wallclock: wallClockPanel,
};

/* ---------- Đồ vật ---------- */
const SOUND_LABELS: Record<string, string> = { tv: "Bật tivi", cat: "Tiếng rù rù", diffuser: "Bật máy xông", vinyl: "Phát đĩa than", musicbox: "Bật hộp nhạc", fan: "Bật quạt", radio: "Bật radio" };
const ITEM_TRACKS: Record<string, LofiKind> = { radio: "lofi", vinyl: "sleep" };

function bindDelete({ E, q }: PanelCtx, o: ItemObj): void { q("#iDel").addEventListener("click", () => E.items.removeItem(o.data.id)); }
/** Công tắc và âm lượng của đồ phát âm thanh (#iOn, #iVol) */
function bindItemSound({ E, bindSwitch, bindVol }: PanelCtx, o: ItemObj): void {
  const d = o.data;
  bindSwitch("iOn", () => d.on, v => { d.on = v; E.sounds.applyItemAudio(o); });
  bindVol("iVol", v => { d.vol = v; o.em!.setLevel(d.on, v); });
}

function lampPanel({ E, bindSwitch }: PanelCtx): Panel {
  const { state } = E;
  return {
    html: head("Đèn bàn", "Chiếu sáng bàn học. Kéo để dời dọc mặt bàn.") + sw("lOn", state.lampOn, "Bật đèn"),
    bind: () => bindSwitch("lOn", () => state.lampOn, v => { state.lampOn = v; E.sounds.playClick(); }),
  };
}

function clockPanel(c: PanelCtx, o: ItemObj): Panel {
  const d = o.data, { pomoUI } = c.E;
  return {
    html: head("Đồng hồ Pomodoro", "Dùng chung thời gian với Pomodoro góc trên phải.") + sw("iOn", d.on, "Tiếng tích tắc khi đếm") + volRow("iVol", d.vol) +
      `<div class="section"><h4>Pomodoro</h4>${pomoUI.pomoBox()}</div>` + DELETE_BTN,
    bind() { bindItemSound(c, o); pomoUI.bindPomoBox(c.el); bindDelete(c, o); },
  };
}

function framePanel(c: PanelCtx, o: ItemObj): Panel {
  const d = o.data;
  return {
    html: head(TYPES.frame.name, "Mỗi khung ảnh có một bức tranh ngẫu nhiên.") + `<button type="button" class="btn" id="iArt">Đổi bức tranh khác</button> ` + DELETE_BTN,
    bind() {
      bindDelete(c, o);
      c.q("#iArt").addEventListener("click", () => { d.art = (d.art! + 1 + (Math.random() * (ART_N - 1) | 0)) % ART_N; c.E.items.drawItemSprite(o); c.E.save(); });
    },
  };
}

/** Đồ trang trí: chỉ xoá được */
function decorPanel(c: PanelCtx, o: ItemObj): Panel {
  return { html: head(TYPES[o.data.type].name, "Không phát âm thanh.") + DELETE_BTN, bind: () => bindDelete(c, o) };
}

/** Đồ phát âm thanh: bật / tắt, âm lượng, vị trí Trái/Phải; mèo thêm màu lông, radio và đĩa than thêm bài nhạc */
function soundPanel(c: PanelCtx, o: ItemObj): Panel {
  const d = o.data, t = TYPES[d.type], tracks = ITEM_TRACKS[d.type];
  return {
    html: head(t.name, t.sub + ".") + sw("iOn", d.on, SOUND_LABELS[d.type]) + volRow("iVol", d.vol) +
      (d.type === "cat" ? label("Màu lông") + `<div class="seg" role="group" aria-label="Chọn màu lông">${CAT_COATS.map((k, i) => `<button type="button" data-coat="${i}" aria-pressed="${((d.coat ?? 0) | 0) === i}">${k.n}</button>`).join("")}</div>` : "") +
      (tracks ? trackList(tracks, d.track) : "") + spatialRow(o.em!) + DELETE_BTN,
    bind() {
      bindItemSound(c, o); bindDelete(c, o);
      c.bindPick("coat", v => { d.coat = +v; c.E.items.drawItemSprite(o); });   // đổi màu lông như đổi họa tiết thảm
      c.bindPick("t", v => { d.track = +v; c.E.sounds.applyItemAudio(o); });
    },
  };
}

/** Đồ vật có bảng riêng; còn lại theo nhóm: phát âm thanh hoặc trang trí. null = bấm vào không mở bảng (ly cà phê). */
const ITEM_PANELS: Record<string, ((c: PanelCtx, o: ItemObj) => Panel) | null> = { cup: null, lamp: lampPanel, clock: clockPanel, frame: framePanel };
export function itemPanelOf(type: string): ((c: PanelCtx, o: ItemObj) => Panel) | null {
  return type in ITEM_PANELS ? ITEM_PANELS[type] : TYPES[type].sound ? soundPanel : decorPanel;
}
