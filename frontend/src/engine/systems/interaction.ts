/**
 * Đồ vật trong phòng và tương tác trên khung phòng (UC.02, UC.04): tỷ lệ hiển thị, vùng bấm cố định, thêm / đặt / xoá đồ,
 * kéo thả (chuột, cảm ứng, phím mũi tên), đồng hồ đo Trái/Phải khi kéo, bấm mèo. Quy tắc đặt đồ BR-03→06 là hàm thuần ở
 * areas/items-audio/engine/placement.ts. Chép từ engine cũ, khối "KHUNG PHÒNG + TỶ LỆ HIỂN THỊ" (Bước 4d).
 */
import * as Placement from "../../areas/items-audio/engine/placement";
import { CAT_MEOW_AT, CAT_WAKE_END } from "../../areas/items-audio/engine/catPose";
import { ART_N, H, TYPES, W, clamp, type Spatial } from "../core/config";
import type { Engine, FixedSpot, ItemObj } from "../core/engine";
import { uid, type ItemData } from "../core/state";
import { $, box, isRot, pt, vp } from "../core/viewport";
import { paintSprite } from "./sprites";

type HotButton = HTMLButtonElement & { _d: FixedSpot; _key: string };

export function createItems(E: Engine) {
  const { itemsById } = E;
  const room = $("room"), itemsEl = $("items"), stageWrap = $("stageWrap");
  const toolbar = $("toolbar"), tray = $("tray");

  function layout(): void {
    const r = box(stageWrap);
    const maxW = Math.max(200, r.width - 10), maxH = Math.max(112, r.height - 10);
    let w = Math.min(maxW, maxH * W / H);
    if (!isRot() && window.innerWidth <= 720) w = maxW;
    E.S = w / W;
    room.style.width = w + "px"; room.style.height = (w * H / W) + "px";
    itemsById.forEach(placeObj);
    hotspots.forEach(placeHot);
  }
  new ResizeObserver(layout).observe(stageWrap);

  /* ---------- Vùng bấm cố định (cửa sổ, lò sưởi, kệ sách, đèn ngủ) ---------- */
  let hotspots: HotButton[] = [];
  function buildHotspots(): void {
    hotspots.forEach(b => b.remove()); hotspots = [];
    Object.entries(E.ROOMCFG[E.ROOM.cur].fixed).forEach(([key, d]) => {
      const b = document.createElement("button") as HotButton;
      b.type = "button"; b.className = "hot"; b.setAttribute("aria-label", d.label);
      b.innerHTML = `<span class="tag">${d.label}</span>`;
      b._d = d; b._key = key;
      b.addEventListener("click", e => { e.stopPropagation(); E.pop.openPop(key, b); });
      itemsEl.appendChild(b); hotspots.push(b);
    });
  }
  function placeHot(b: HotButton): void { const d = b._d, S = E.S; Object.assign(b.style, { left: d.x * S + "px", top: d.y * S + "px", width: d.w * S + "px", height: d.h * S + "px" }); }

  /* ---------- Đồ vật di động ---------- */
  function emCenter(d: ItemData): [number, number] { const t = TYPES[d.type]; return [d.x + t.w / 2, d.y + t.h / 2]; }
  /* Quy tắc đặt đồ:
     - Đèn, ly cà phê (phòng học): chỉ trượt dọc mặt bàn.
     - Đồ khác: thả lên một mặt phẳng (mặt bàn, mặt tủ đầu giường, mặt chăn) thì tự đặt sát mặt đó;
       thả phía trước thì đứng trên sàn; chỗ khác đứng trên sàn. */
  function clampPos(d: ItemData): void {   // quy tắc đặt đồ BR-03→06: areas/items-audio/engine/placement.ts
    const cfg = E.ROOMCFG[E.ROOM.cur];
    Object.assign(d, Placement.clampPos(d, TYPES[d.type], E.ROOM.cur, cfg, cfg.list(), TYPES.catbed));
  }
  function syncCats(bedObj: ItemObj): void {   // kéo giường mèo thì mèo đang nằm trên đó đi theo
    const b = bedObj.data; if (b.type !== "catbed") return;
    E.ROOMCFG[E.ROOM.cur].list().forEach(d => {
      if (d.type !== "cat" || d.bedId !== b.id) return;
      d.x = b.x + 3; d.y = b.y + 8 - TYPES.cat.h;
      const o = itemsById.get(d.id); if (o) { placeObj(o); if (o.em) o.em.setPos(...emCenter(d)); }
    });
  }
  function drawItemSprite(o: ItemObj): void { paintSprite(o.ctx, o.data.type, o.data, E.frame, E.sprite); }
  function spawn(d: ItemData): ItemObj {
    clampPos(d);
    const t = TYPES[d.type];
    const el = document.createElement("button");
    el.type = "button"; el.className = "obj"; el.setAttribute("aria-label", t.name + " — kéo để di chuyển, Enter để mở bảng điều khiển");
    const cv = document.createElement("canvas"); cv.width = t.w; cv.height = t.h; el.appendChild(cv);
    itemsEl.appendChild(el);
    const em = E.sounds.itemEmitter(d.type, ...emCenter(d));
    const o: ItemObj = { data: d, el, ctx: cv.getContext("2d")!, em };
    itemsById.set(d.id, o);
    if (d.type === "lamp") E.lampObj = o;
    placeObj(o); drawItemSprite(o);
    E.sounds.applyItemAudio(o);
    bindDrag(o);
    return o;
  }
  function placeObj(o: ItemObj): void {
    const t = TYPES[o.data.type], S = E.S;
    o.el.style.width = t.w * S + "px"; o.el.style.height = t.h * S + "px";
    o.el.style.transform = `translate3d(${o.data.x * S}px,${o.data.y * S}px,0)`;
    o.el.style.zIndex = String(10 + Math.round(o.data.y + t.h) + (o.data.type === "cat" && o.data.bedId ? 3 : 0)); // Auto Z-index theo trục Y; mèo đang nằm trong giường mèo luôn nằm trên giường
  }
  function removeItem(id: string): void {
    const o = itemsById.get(id); if (!o || TYPES[o.data.type].fixed) return;
    if (o.em) o.em.destroy();
    o.el.remove(); itemsById.delete(id);
    const cfg = E.ROOMCFG[E.ROOM.cur]; cfg.setList(cfg.list().filter(i => i.id !== id));
    E.pop.closePop(); E.save();
  }
  /** Thông báo ngắn cho người dùng (ví dụ phòng đã đủ đồ): trang Căn phòng (Room.tsx) hiện ở ô role="status" dưới màn hình */
  function notify(msg: string): void { window.dispatchEvent(new CustomEvent("focuspace:notice", { detail: msg })); }
  function addItem(type: string, x: number, y: number): void {
    if (!Placement.canAdd(E.ROOMCFG[E.ROOM.cur].list().length)) { notify(Placement.ROOM_FULL_MESSAGE); return; }   // BR-06 / AC-04.2: phòng đủ 25 đồ thì không thêm, chỉ thông báo
    if (!Placement.canPlaceIn(type, E.ROOM.cur)) return;   // BR-05: giường mèo chỉ ở Phòng ngủ
    const t = TYPES[type];
    const d: ItemData = { id: uid(), type, x: x - t.w / 2, y: y - t.h / 2, on: type !== "clock", vol: t.vol ?? 0.5, track: 0 };   // đồng hồ: tích tắc mặc định tắt
    if (type === "frame") d.art = Math.random() * ART_N | 0;   // mỗi khung ảnh mới nhận một tranh ngẫu nhiên
    clampPos(d); E.ROOMCFG[E.ROOM.cur].list().push(d); spawn(d); E.save();
  }
  /** Bấm mèo: mở mắt, nhìn người dùng, kêu "meo", rồi ngủ tiếp */
  function wakeCat(o: ItemObj): void {
    const catWake = E.sprite.catWake;
    if (catWake.has(o.data.id)) return;
    catWake.set(o.data.id, E.frame);
    const purr = (v: number) => { if (o.em && o.em.cur) E.sounds.graph.ramp(o.em.cur.g.gain, v, v ? 2.5 : 0.15); };   // tắt tiếng rù rù khi mèo thức; ngủ tiếp thì rù rù trở lại thật chậm (2,5 giây), không bật lên đột ngột ngay sau tiếng meo
    purr(0);
    setTimeout(() => {   // ngủ tiếp: rù rù luôn một lượt rồi mới quay lại lịch "im 3–5 phút" (PRD v5.18)
      purr(1);
      if (o.data.on && itemsById.get(o.data.id) === o) E.sounds.catPurrStart(o.em);
    }, CAT_WAKE_END * 100);
    setTimeout(() => {
      if (o.em) o.em.oneShot(E.sounds.SHOT.meow, 1.2);
      const b = document.createElement("span"); b.className = "meow"; b.textContent = "Meow!";
      o.el.appendChild(b); setTimeout(() => b.remove(), 1400);
    }, CAT_MEOW_AT * 100);
  }

  /* ---------- Kéo thả ---------- */
  const meter = document.createElement("div"); meter.className = "drag-meter"; meter.hidden = true;
  meter.innerHTML = `<div class="meter-row"><span>Trái</span><span id="mtxt"></span><span>Phải</span></div><div class="meter"><i id="mdot"></i></div>`;
  document.body.appendChild(meter);
  function toLogical(e: PointerEvent): [number, number] { const r = box(room), p = pt(e); return [(p.x - r.left) / E.S, (p.y - r.top) / E.S]; }
  function inRect(el: HTMLElement, e: PointerEvent): boolean { if (el.hidden) return false; const r = box(el), p = pt(e); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; }
  function overTrash(e: PointerEvent): boolean { return inRect(toolbar, e) || inRect(tray, e); }   // thả đồ lên thanh công cụ = xóa
  function panLabel(p: number): string { return Math.abs(p) < 0.05 ? "Chính giữa" : (p < 0 ? "Trái " : "Phải ") + Math.round(Math.abs(p) * 100) + "%"; }
  function showMeter(e: PointerEvent, sp: Spatial): void {
    meter.hidden = false;
    const p = pt(e), v = vp();
    meter.style.left = clamp(p.x + 16, 8, v.w - 170) + "px";
    meter.style.top = clamp(p.y + 20, 8, v.h - 50) + "px";
    $("mdot").style.left = ((sp.pan + 1) / 2 * 100) + "%";
    $("mtxt").textContent = sp.bg ? "Âm nền · nghe đều hai tai" : panLabel(sp.pan) + " · gain " + sp.gain.toFixed(2);
  }
  function hideMeter(): void { meter.hidden = true; }
  function bindDrag(o: ItemObj): void {
    const t = TYPES[o.data.type];
    let start: [number, number] | null = null, off = [0, 0], moved = false;
    o.el.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      e.preventDefault(); o.el.setPointerCapture(e.pointerId); o.el.focus({ preventScroll: true });
      const [lx, ly] = toLogical(e); start = [e.clientX, e.clientY]; off = [lx - o.data.x, ly - o.data.y]; moved = false;
    });
    o.el.addEventListener("pointermove", e => {
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 4) return;
      if (!moved) { moved = true; o.el.classList.add("dragging"); E.pop.closePop(); }
      const [lx, ly] = toLogical(e);
      o.data.x = lx - off[0]; o.data.y = ly - off[1]; clampPos(o.data); placeObj(o); syncCats(o);
      toolbar.classList.toggle("is-drop", !t.fixed && overTrash(e));
      if (o.em) { o.em.setPos(...emCenter(o.data)); showMeter(e, o.em.sp); }
    });
    const end = (e: PointerEvent) => {
      if (!start) return;
      start = null; o.el.classList.remove("dragging"); meter.hidden = true;
      if (!moved) { if (o.data.type === "cat") wakeCat(o); E.pop.openPop(o.data.id, o.el); return; }
      const del = !t.fixed && overTrash(e); toolbar.classList.remove("is-drop");
      if (del) removeItem(o.data.id); else E.save(); // tự lưu mỗi khi thả chuột
    };
    o.el.addEventListener("pointerup", end);
    o.el.addEventListener("pointercancel", end);
    o.el.addEventListener("click", e => { if (e.detail === 0) E.pop.openPop(o.data.id, o.el); }); // kích hoạt bằng bàn phím
    o.el.addEventListener("keydown", e => {
      const step = e.shiftKey ? 8 : 2, k = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, number[]>)[e.key];
      if (k) { e.preventDefault(); o.data.x += k[0]; o.data.y += k[1]; clampPos(o.data); placeObj(o); syncCats(o); if (o.em) o.em.setPos(...emCenter(o.data)); E.save(); }
      if ((e.key === "Delete" || e.key === "Backspace") && !t.fixed) removeItem(o.data.id);
    });
  }

  /** Dọn đồ vật của phòng đang rời */
  function clear(): void {
    itemsById.forEach(o => { o.el.remove(); if (o.em) o.em.destroy(); });
    itemsById.clear(); E.lampObj = null;
  }

  return { layout, buildHotspots, spawn, addItem, removeItem, drawItemSprite, clear, toLogical, showMeter, hideMeter };
}
export type Items = ReturnType<typeof createItems>;
