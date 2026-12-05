/**
 * Popover (FEAT-04; UC.02–UC.06): bảng điều khiển khi bấm vùng cố định (cửa sổ, lò sưởi, thảm, tai nghe, đèn ngủ, đồng hồ treo tường)
 * hoặc bấm đồ vật (bật/tắt, âm lượng, bài nhạc, màu lông mèo, đổi tranh, xoá). Chép từ engine cũ, khối "POPOVER" (Bước 4d).
 */
import { ART_N, BED_WEATHERS, CAT_COATS, TYPES, WEATHERS, clamp } from "../core/config";
import type { Engine } from "../core/engine";
import type { Curtain } from "../core/state";
import { box, vp } from "../core/viewport";
import type { Emitter } from "../systems/audio/graph";
import { LOFI, SLEEP_LOFI } from "../systems/audio/lofi";
import { RUGS } from "../data/rooms/bed";
import { STUDY_RUGS, type FireSide } from "../data/rooms/study";

const FIXED_KEYS = ["window", "fireplace", "rug", "bedlamp", "headphone", "wallclock"];
const CURTAIN_LABELS: [Curtain, string][] = [["open", "Mở"], ["half", "Che một phần"], ["closed", "Che kín"]];

function sw(id: string, on: boolean, label: string): string { return `<div class="row"><span>${label}</span><button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}" aria-label="${label}"></button></div>`; }
function volRow(id: string, v: number): string { return `<div class="vol"><div class="row"><label class="lbl" for="${id}">Âm lượng</label><span id="${id}Val">${Math.round(v * 100)}%</span></div><input type="range" id="${id}" min="0" max="100" value="${Math.round(v * 100)}"></div>`; }
function spatialRow(em: Emitter): string {
  const sp = em.sp;
  if (sp.bg) return `<div class="spatial"><span>Âm nền: nghe đều hai tai ở mọi vị trí</span></div>`;
  return `<div class="spatial"><div class="meter-row"><span>Trái</span><span>Phải</span></div><div class="meter"><i style="left:${(sp.pan + 1) / 2 * 100}%"></i></div></div>`;   // v5.17: chỉ giữ thanh Trái/Phải, bỏ chữ "Trái 83%" ở giữa và dòng số suy giảm, khoảng cách
}

export function createPopover(E: Engine) {
  const { state } = E;
  let pop: HTMLDivElement | null = null, popKey: string | null = null, popAnchor: HTMLElement | null = null;
  function closePop(): void { if (pop) { pop.remove(); pop = null; popKey = null; popAnchor = null; } }
  document.addEventListener("pointerdown", e => { const t = e.target as HTMLElement; if (pop && !pop.contains(t) && !t.closest(".obj,.hot")) closePop(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closePop(); E.tray.closeTray(); } });

  function openPop(key: string, anchor: HTMLElement): void {
    if (popKey === key) { closePop(); return; }
    closePop(); E.tray.closeTray();
    const S = E.sounds, I = E.items;
    const o = FIXED_KEYS.includes(key) ? null : E.itemsById.get(key);
    if (!FIXED_KEYS.includes(key) && (!o || o.data.type === "cup")) return;
    const p = pop = document.createElement("div"); p.className = "pop"; p.setAttribute("role", "dialog"); popKey = key; popAnchor = anchor;
    const q = <T extends Element = HTMLElement>(sel: string) => p.querySelector<T>(sel)!;
    const head = (t: string, d?: string) => `<h3>${t}<button type="button" class="x" aria-label="Đóng">×</button></h3>${d ? `<p class="desc">${d}</p>` : ""}`;
    const bindSwitch = (id: string, get: () => boolean, set: (v: boolean) => void) => {
      const el = q("#" + id);
      el.addEventListener("click", () => { set(!get()); el.setAttribute("aria-checked", String(get())); E.save(); });
    };
    const bindVol = (id: string, set: (v: number) => void) => {
      const el = q<HTMLInputElement>("#" + id), lab = q("#" + id + "Val");
      el.addEventListener("input", () => { set(+el.value / 100); lab.textContent = el.value + "%"; });
      el.addEventListener("change", () => E.save());
    };
    const pressOnly = (sel: string, b: Element) => p.querySelectorAll(sel).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    let html = "", bind = () => {};
    if (key === "window") {
      const bed = E.ROOM.cur === "bed", bs = state.bed;
      const weathers = bed ? BED_WEATHERS : WEATHERS, curW = bed ? bs.weather : state.weather, curC = bed ? bs.curtain : state.curtain;
      html = head(bed ? "Cửa sổ phòng ngủ" : "Cửa sổ lớn", bed ? "Đổi bầu trời đêm và kéo rèm." : "Đổi thời tiết và kéo rèm.") +
        `<div class="seg${bed ? "" : " cols2"}" role="group" aria-label="Thời tiết">${weathers.map(w => `<button type="button" data-w="${w.id}"${w.sub ? ` title="${w.sub}"` : ""} aria-pressed="${curW === w.id}">${w.label}</button>`).join("")}</div>` +
        (bed ? `<p class="desc" id="wSub">${BED_WEATHERS.find(w => w.id === curW)!.sub}</p>` : "") +
        `<div class="row"><span class="lbl">Rèm cửa</span></div><div class="seg" role="group" aria-label="Rèm cửa">${CURTAIN_LABELS.map(([v, l]) => `<button type="button" data-c="${v}" aria-pressed="${curC === v}">${l}</button>`).join("")}</div>` +
        sw("wOn", bed ? bs.windowOn : state.windowOn, "Âm thanh ngoài trời") + volRow("wVol", bed ? bs.windowVol : state.windowVol);
      bind = () => {
        p.querySelectorAll<HTMLElement>("[data-w]").forEach(b => b.addEventListener("click", () => {
          if (bed) { bs.weather = b.dataset.w!; S.applyBedWindow(); const sub = p.querySelector("#wSub"); if (sub) sub.textContent = BED_WEATHERS.find(w => w.id === bs.weather)!.sub!; }
          else { state.weather = b.dataset.w!; S.applyWindow(); }
          E.save();
          pressOnly("[data-w]", b);
        }));
        p.querySelectorAll<HTMLElement>("[data-c]").forEach(b => b.addEventListener("click", () => {
          if (bed) bs.curtain = b.dataset.c as Curtain; else state.curtain = b.dataset.c as Curtain;
          E.save();
          pressOnly("[data-c]", b);
        }));
        if (bed) {
          bindSwitch("wOn", () => bs.windowOn, v => { bs.windowOn = v; S.applyBedWindow(); });
          bindVol("wVol", v => { bs.windowVol = v; S.applyBedWindow(); });
        } else {
          bindSwitch("wOn", () => state.windowOn, v => { state.windowOn = v; S.applyWindow(); });
          bindVol("wVol", v => { state.windowVol = v; S.applyWindow(); });
        }
      };
    } else if (key === "bedlamp") {
      html = head("Đèn ngủ", "Tắt đèn thì phòng chỉ còn ánh trăng.") + sw("bOn", state.bed.lampOn, "Bật đèn");
      bind = () => bindSwitch("bOn", () => state.bed.lampOn, v => { state.bed.lampOn = v; S.playClick(); });
    } else if (key === "headphone") {
      const st = state.headphone;
      html = head("Tai nghe", "Phát nhạc Lo-fi qua tai nghe.") +
        sw("rOn", st.on, "Phát nhạc") + volRow("rVol", st.vol) +
        `<div class="row"><span class="lbl">Bài Lo-fi</span></div><div class="seg list" role="group" aria-label="Chọn bài">${LOFI.map((l, i) => `<button type="button" data-t="${i}" data-kind="lofi" aria-pressed="${(st.track | 0) === i}">${l.name}</button>`).join("")}</div>`;
      bind = () => {
        bindSwitch("rOn", () => st.on, v => { st.on = v; S.applyHeadphone(); });
        bindVol("rVol", v => { st.vol = v; S.headEm.setLevel(st.on, v); });
        p.querySelectorAll<HTMLElement>("[data-t]").forEach(b => b.addEventListener("click", () => {
          st.track = +b.dataset.t!; S.applyHeadphone(); E.save();
          pressOnly("[data-t]", b);
          S.renderTrackBusy();
        }));
      };
    } else if (key === "wallclock") {
      const wc = state.bed.clock;
      html = head("Đồng hồ treo tường", "Có tiếng tích tắc. Đặt hẹn giờ ngủ tại đây.") + sw("wcOn", wc.on, "Tiếng tích tắc") + volRow("wcVol", wc.vol) +
        `<div class="section"><h4>Hẹn giờ ngủ</h4>${E.sleepUI.sleepBox()}</div>`;
      bind = () => {
        bindSwitch("wcOn", () => wc.on, v => { wc.on = v; S.applyWallClock(); });
        bindVol("wcVol", v => { wc.vol = v; S.applyWallClock(); });
      };
    } else if (key === "fireplace") {
      html = head("Lò sưởi", "Tiếng củi cháy.") + sw("fOn", state.fireOn, "Đốt lửa") + volRow("fVol", state.fireVol)  + `<div class="section"><h4>Vị trí lò sưởi</h4><div class="seg cols2"><button id="fSideL" aria-pressed="${state.fireSide === "left"}">Bên trái</button><button id="fSideR" aria-pressed="${state.fireSide !== "left"}">Bên phải</button></div></div>`;
      bind = () => {
        ([["fSideL", "left"], ["fSideR", "right"]] as [string, FireSide][]).forEach(([id, v]) => q("#" + id).addEventListener("click", () => { state.fireSide = v; S.applyFire(); E.redrawBg(); I.buildHotspots(); I.layout(); E.save(); closePop(); }));
        bindSwitch("fOn", () => state.fireOn, v => { state.fireOn = v; S.applyFire(); });
        bindVol("fVol", v => { state.fireVol = v; S.applyFire(); });
      };
    } else if (key === "rug") {
      const bed = E.ROOM.cur === "bed", list = bed ? RUGS : STUDY_RUGS, cur = bed ? state.rug : state.studyRug;
      html = head("Thảm", bed ? "Chọn họa tiết thảm dưới giường." : "Chọn họa tiết thảm dưới bàn.") + `<div class="seg cols2">${list.map((r, i) => `<button id="rug${i}" aria-pressed="${cur === i}">${r.n}</button>`).join("")}</div>`;
      bind = () => list.forEach((_r, i) => q("#rug" + i).addEventListener("click", () => { if (bed) state.rug = i; else state.studyRug = i; E.redrawBg(); E.save(); const a = popAnchor!; closePop(); openPop("rug", a); }));
    } else if (o!.data.type === "lamp") {
      html = head("Đèn bàn", "Chiếu sáng bàn học. Kéo để dời dọc mặt bàn.") + sw("lOn", state.lampOn, "Bật đèn");
      bind = () => bindSwitch("lOn", () => state.lampOn, v => { state.lampOn = v; S.playClick(); });
    } else if (o!.data.type === "clock") {
      const it = o!, d = it.data;
      html = head("Đồng hồ Pomodoro", "Dùng chung thời gian với Pomodoro góc trên phải.") + sw("iOn", d.on, "Tiếng tích tắc khi đếm") + volRow("iVol", d.vol) + `<div class="section"><h4>Pomodoro</h4>${E.pomoUI.pomoBox()}</div><button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;
      bind = () => {
        bindSwitch("iOn", () => d.on, v => { d.on = v; S.applyItemAudio(it); });
        bindVol("iVol", v => { d.vol = v; it.em!.setLevel(d.on, v); });
        E.pomoUI.bindPomoBox(p);
        q("#iDel").addEventListener("click", () => I.removeItem(d.id));
      };
    } else if (!TYPES[o!.data.type].sound) {
      const it = o!, d = it.data, t = TYPES[d.type];
      html = head(t.name, d.type === "frame" ? "Mỗi khung ảnh có một bức tranh ngẫu nhiên." : "Không phát âm thanh.") + (d.type === "frame" ? `<button type="button" class="btn" id="iArt">Đổi bức tranh khác</button> ` : "") + `<button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;
      bind = () => {
        q("#iDel").addEventListener("click", () => I.removeItem(d.id));
        const ba = p.querySelector("#iArt"); if (ba) ba.addEventListener("click", () => { d.art = ((d.art as number) + 1 + (Math.random() * (ART_N - 1) | 0)) % ART_N; I.drawItemSprite(it); E.save(); });
      };
    } else {
      const it = o!, d = it.data, t = TYPES[d.type];
      const onLabel = ({ tv: "Bật tivi", headphone: "Phát nhạc", cat: "Tiếng rù rù", diffuser: "Bật máy xông", vinyl: "Phát đĩa than", musicbox: "Bật hộp nhạc", fan: "Bật quạt", radio: "Bật radio" } as Record<string, string>)[d.type];
      const tracks = d.type === "headphone" || d.type === "radio" ? LOFI : d.type === "vinyl" ? SLEEP_LOFI : null;
      html = head(t.name, t.sub + ".") + sw("iOn", d.on, onLabel) + volRow("iVol", d.vol);
      if (d.type === "cat") html += `<div class="row"><span class="lbl">Màu lông</span></div><div class="seg" role="group" aria-label="Chọn màu lông">${CAT_COATS.map((k, i) => `<button type="button" data-coat="${i}" aria-pressed="${((d.coat ?? 0) | 0) === i}">${k.n}</button>`).join("")}</div>`;
      if (tracks) html += `<div class="row"><span class="lbl">${d.type === "vinyl" ? "Bài nhạc" : "Bài Lo-fi"}</span></div><div class="seg list" role="group" aria-label="Chọn bài">${tracks.map((l, i) => `<button type="button" data-t="${i}" data-kind="${d.type === "vinyl" ? "sleep" : "lofi"}" aria-pressed="${(d.track | 0) === i}">${l.name}</button>`).join("")}</div>`;
      html += spatialRow(it.em!) + `<button type="button" class="btn danger" id="iDel">Xóa khỏi phòng</button>`;
      bind = () => {
        bindSwitch("iOn", () => d.on, v => { d.on = v; S.applyItemAudio(it); });
        bindVol("iVol", v => { d.vol = v; it.em!.setLevel(d.on, v); });
        q("#iDel").addEventListener("click", () => I.removeItem(d.id));
        p.querySelectorAll<HTMLElement>("[data-coat]").forEach(b => b.addEventListener("click", () => {   // đổi màu lông như đổi họa tiết thảm
          d.coat = +b.dataset.coat!; I.drawItemSprite(it); E.save();
          pressOnly("[data-coat]", b);
        }));
        p.querySelectorAll<HTMLElement>("[data-t]").forEach(b => b.addEventListener("click", () => {
          d.track = +b.dataset.t!; S.applyItemAudio(it); E.save();
          pressOnly("[data-t]", b);
          S.renderTrackBusy();
        }));
      };
    }
    p.innerHTML = html;
    document.body.appendChild(p);
    S.renderTrackBusy();
    q(".x").addEventListener("click", closePop);
    bind();
    const a = box(anchor), pb = box(p), { w: vw, h: vh } = vp();
    let x = a.right + 12; if (x + pb.width > vw - 8) x = a.left - pb.width - 12; if (x < 8) x = clamp(a.left + a.width / 2 - pb.width / 2, 8, vw - pb.width - 8);
    const y = clamp(a.top + a.height / 2 - pb.height / 2, 8, Math.max(8, vh - pb.height - 8));
    p.style.left = x + "px"; p.style.top = y + "px";
  }

  return { openPop, closePop };
}
export type Popover = ReturnType<typeof createPopover>;
