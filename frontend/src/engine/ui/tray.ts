/**
 * Thanh công cụ nổi + khay (UC.03, UC.04): khay đồ vật phát âm thanh / trang trí (kéo thẻ vào phòng), bảng âm lượng, khay Khung cảnh.
 * Chép từ engine cũ, phần "Floating Icon Toolbar + khay đồ vật" (Bước 4d).
 */
import { isLocked, priceOf } from "@focuspace/shared";
import { coinSvg } from "../../areas/shop/coinIcon";
import { buyItem, fetchWallet, readOwned } from "../../areas/shop/wallet";
import { ApiError, errorMessage } from "../../lib/api";
import { canPlaceIn } from "../../areas/items-audio/engine/placement";
import { H, LISTENERS, SCENES, TRAYS, TYPES, W, spatial, type TrayKind } from "../core/config";
import type { Engine, MixRow } from "../core/engine";
import { $, pt } from "../core/viewport";
import { drawOutForeground, drawOutStatic, type OutScene } from "../data/rooms/out";
import { drawApples } from "../data/rooms/outTree";
import { paintType } from "../systems/sprites";

const ICON_LOCK = `<svg viewBox="0 0 8 9" width="8" height="9" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 0h4v1H2zM1 1h1v3H1zM6 1h1v3H6zM0 4h8v5H0z"/></svg>`;

export function createTray(E: Engine) {
  const { state } = E;
  const toolbar = $("toolbar"), tray = $("tray");
  let trayKind: TrayKind | null = null;

  /** Đồ vật trong khay của phòng hiện tại */
  function trayTypes(kind: "sound" | "decor"): string[] {
    const room = E.ROOM.cur;
    return kind === "sound" ? E.ROOMCFG[room].sound : Object.keys(TYPES).filter(t => TYPES[t].group === "decor" && canPlaceIn(t, room));
  }
  function closeTray(): void {
    trayKind = null; tray.hidden = true; toolbar.classList.remove("tray-open");
    toolbar.querySelectorAll(".tb-btn").forEach(b => b.setAttribute("aria-pressed", "false"));
  }
  function mixerRows(): MixRow[] {
    const S = E.sounds, room = E.ROOMCFG[E.ROOM.cur];
    const rows: MixRow[] = [
      { label: "Âm lượng tổng", master: true, get: () => [state.masterOn, state.masterVol], set: (on, v) => { state.masterOn = on; state.masterVol = v; S.applyMaster(); } },   // điều khiển toàn bộ âm thanh
      ...room.mixRows(),
    ];
    room.list().forEach(d => {
      const t = TYPES[d.type]; if (!t.sound) return;
      rows.push({ label: t.name, get: () => [d.on, d.vol], set: (on, v) => { d.on = on; d.vol = v; const o = E.itemsById.get(d.id); if (o) S.applyItemAudio(o); } });
    });
    return rows;
  }
  function updateMix(): void {
    const n = mixerRows().filter(r => { const [on, v] = r.get(); return !r.master && on && v > 0; }).length;
    $("mixCount").textContent = n + " nguồn âm thanh";
  }
  setInterval(updateMix, 700);
  function renderMixer(): void {
    const rows = mixerRows();
    tray.innerHTML = `<h3>Bảng âm lượng</h3><p class="note">Dòng đầu chỉnh âm lượng cả phòng, các dòng dưới chỉnh từng nguồn.</p><div class="mix">${rows.map((r, i) => { const [on, v] = r.get(); return `<div class="mrow${r.master ? " master" : ""}"><div class="row"><span>${r.label}</span><button type="button" class="switch" role="switch" data-mi="${i}" aria-checked="${on}" aria-label="${r.label}"></button></div><div class="mvrow"><input type="range" min="0" max="100" value="${Math.round(v * 100)}" data-mv="${i}" aria-label="Âm lượng ${r.label}"><output class="mpct" id="mp${i}">${Math.round(v * 100)}%</output></div></div>`; }).join("")}</div>`;
    tray.querySelectorAll<HTMLElement>("[data-mi]").forEach(b => b.addEventListener("click", () => {
      const r = rows[+b.dataset.mi!], [on, v] = r.get(); r.set(!on, v); b.setAttribute("aria-checked", String(!on)); E.save(); updateMix();
    }));
    tray.querySelectorAll<HTMLInputElement>("[data-mv]").forEach(el => {
      el.addEventListener("input", () => { const r = rows[+el.dataset.mv!]; r.set(r.get()[0], +el.value / 100); $("mp" + el.dataset.mv).textContent = el.value + "%"; });
      el.addEventListener("change", () => { E.save(); updateMix(); });
    });
  }
  function drawScenePreview(c2: CanvasRenderingContext2D, sc: OutScene): void {
    const t = document.createElement("canvas"); t.width = W; t.height = H; const c = t.getContext("2d")!;
    drawOutStatic(c, { scene: sc }); drawOutForeground(c, { scene: sc }); if (sc === "forest") drawApples(c);
    c2.imageSmoothingEnabled = false; c2.drawImage(t, 0, 0, c2.canvas.width, c2.canvas.height);
  }
  function renderSceneTray(): void {
    tray.innerHTML = `<h3>Khung cảnh</h3><p class="note">Bấm vào ảnh để đổi khung cảnh.</p><div class="scenes">${SCENES.map(s => `<button type="button" class="scn" data-sc="${s.id}" aria-pressed="${state.out.scene === s.id}"><canvas width="160" height="90"></canvas><b>${s.label}</b><small>${s.sub}</small></button>`).join("")}</div>`;
    tray.querySelectorAll<HTMLElement>(".scn").forEach(b => { drawScenePreview(b.querySelector("canvas")!.getContext("2d")!, b.dataset.sc as OutScene); b.addEventListener("click", () => E.nav.setScene(b.dataset.sc!)); });
  }
  function openTray(kind: TrayKind): void {
    E.pop.closePop();
    trayKind = kind;
    tray.hidden = false; toolbar.classList.add("tray-open");
    toolbar.querySelectorAll<HTMLElement>(".tb-btn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tray === kind)));
    tray.classList.toggle("wide", kind === "mixer" || kind === "scene");
    if (kind === "mixer") renderMixer();
    else if (kind === "scene") renderSceneTray();
    else {
      const def = TRAYS[kind];
      tray.innerHTML = `<h3>${def.title}</h3><p class="note">${def.note}</p><div class="cards"></div>`;
      const cards = tray.querySelector(".cards")!;
      trayTypes(kind).forEach(type => cards.appendChild(makeCard(type)));
    }
  }
  /** Mua ngay trong khay: rời Căn phòng giữa phiên Focus thì phiên bị ghi bỏ dở, nên không bắt người dùng sang trang khác. */
  function renderBuy(type: string): void {
    const t = TYPES[type], price = priceOf(type), kind = trayKind!;
    tray.innerHTML = `<h3>Mua ${t.name}</h3><p class="note" role="status">Đang xem số coin của bạn…</p><div class="actions"><button type="button" class="btn primary" id="buyOk" disabled>Mua ${price} coin</button><button type="button" class="btn" id="buyBack">Quay lại</button></div>`;
    const note = tray.querySelector<HTMLElement>(".note")!, ok = tray.querySelector<HTMLButtonElement>("#buyOk")!;
    const fail = (e: unknown) => { note.textContent = e instanceof ApiError && e.status === 401 ? "Đăng nhập ở trang Tài khoản để tích coin và mua đồ." : errorMessage(e); };
    tray.querySelector("#buyBack")!.addEventListener("click", () => openTray(kind));
    ok.addEventListener("click", () => {
      ok.disabled = true;
      buyItem(type).then(() => { E.items.notify(`Đã mua ${t.name}`); if (note.isConnected) openTray(kind); }, fail);
    });
    fetchWallet().then(w => {
      if (!note.isConnected) return;
      if (w.owned.includes(type)) { openTray(kind); return; }   // đã mua ở máy khác
      const lack = price - w.balance;
      note.textContent = lack > 0 ? `Bạn có ${w.balance} coin, còn thiếu ${lack}. Mỗi phút Focus hoàn thành được 1 coin.` : `Bạn có ${w.balance} coin, mua xong còn ${-lack}.`;
      ok.disabled = lack > 0;
    }, fail);
  }
  /** Thẻ đồ vật trong khay: kéo vào phòng, hoặc bấm / Enter để đặt vào chỗ mặc định */
  function makeCard(type: string): HTMLButtonElement {
    const t = TYPES[type], I = E.items;
    const b = document.createElement("button");
    b.type = "button"; b.className = "card"; b.setAttribute("aria-label", "Thêm " + t.name);
    const cv = document.createElement("canvas"); paintType(cv, type, false, E.sprite);
    const sc = Math.min(40 / t.w, 32 / t.h); cv.style.width = t.w * sc + "px"; cv.style.height = t.h * sc + "px";
    b.innerHTML = `<span class="ico"></span><span class="nm">${t.name}</span>`;
    b.querySelector(".ico")!.appendChild(cv);
    if (isLocked(type, readOwned())) {
      b.classList.add("locked"); b.setAttribute("aria-label", `${t.name} đang khóa, giá ${priceOf(type)} coin`);
      b.insertAdjacentHTML("beforeend", `<span class="price">${ICON_LOCK}${coinSvg(10)}${priceOf(type)}</span>`);
      b.addEventListener("click", () => renderBuy(type));
      return b;
    }
    let ghost: HTMLDivElement | null = null, moved = false, start: [number, number] | null = null;
    b.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      e.preventDefault(); b.setPointerCapture(e.pointerId); start = [e.clientX, e.clientY]; moved = false;
    });
    b.addEventListener("pointermove", e => {
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 4) return;
      if (!ghost) {
        moved = true; E.pop.closePop();
        ghost = document.createElement("div"); ghost.className = "ghost";
        const g = document.createElement("canvas"); paintType(g, type, true, E.sprite);
        ghost.appendChild(g); document.body.appendChild(ghost);
      }
      const p = pt(e), S = E.S;
      Object.assign(ghost.style, { width: t.w * S + "px", height: t.h * S + "px", left: p.x - t.w * S / 2 + "px", top: p.y - t.h * S / 2 + "px" });
      const [lx, ly] = I.toLogical(e);
      if (t.sound && lx >= 0 && lx <= W && ly >= 0 && ly <= H) I.showMeter(e, spatial(lx, ly, LISTENERS[E.ROOM.cur])); else I.hideMeter();
    });
    const end = (e: PointerEvent) => {
      if (!start) return; start = null; I.hideMeter();
      if (ghost) { ghost.remove(); ghost = null; }
      const [lx, ly] = I.toLogical(e);
      if (moved) { if (lx >= 0 && lx <= W && ly >= 0 && ly <= H) { I.addItem(type, lx, ly); closeTray(); } }
      else { I.addItem(type, 60 + Math.random() * 200, 160); closeTray(); }   // bấm thẳng: đặt vào chỗ mặc định
    };
    b.addEventListener("pointerup", end);
    b.addEventListener("pointercancel", end);
    b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); I.addItem(type, 60 + Math.random() * 200, 160); closeTray(); } });
    return b;
  }
  toolbar.querySelectorAll<HTMLElement>(".tb-btn").forEach(b => b.addEventListener("click", () => {
    if (trayKind === b.dataset.tray) closeTray(); else openTray(b.dataset.tray as TrayKind);
  }));
  document.addEventListener("pointerdown", e => { if (trayKind && !toolbar.contains(e.target as Node) && !tray.contains(e.target as Node)) closeTray(); });

  /** Hiện / ẩn nút khay theo phòng (Sân vườn chỉ có khay Khung cảnh) */
  function showFor(out: boolean): void {
    toolbar.querySelectorAll<HTMLElement>("[data-tray]").forEach(b => { const k = b.dataset.tray; b.hidden = out ? (k === "sound" || k === "decor") : k === "scene"; });
  }

  return { closeTray, updateMix, showFor };
}
export type Tray = ReturnType<typeof createTray>;
