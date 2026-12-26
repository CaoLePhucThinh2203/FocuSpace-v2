/**
 * Kéo thả đồ vật trong phòng (UC.04): chuột, cảm ứng, phím mũi tên; thả lên thanh công cụ thì xoá; bấm không kéo thì mở popover.
 * Đặt đồ vào đúng chỗ, dời giường mèo kèm mèo, đánh thức mèo là việc của systems/interaction.ts, truyền vào qua `Moves`.
 */
import { TYPES } from "../core/config";
import type { Engine, ItemObj } from "../core/engine";
import { $, box, pt } from "../core/viewport";
import { createDragMeter } from "../ui/dragMeter";

/** Việc kéo thả cần ở hệ thống đồ vật */
interface Moves {
  /** Dời đồ tới (x, y) theo quy tắc đặt đồ, cập nhật hình và vị trí âm thanh */
  moveTo(o: ItemObj, x: number, y: number): void;
  wakeCat(o: ItemObj): void;
  removeItem(id: string): void;
}

export function createDrag(E: Engine, { moveTo, wakeCat, removeItem }: Moves) {
  const room = $("room"), toolbar = $("toolbar"), tray = $("tray"), meter = createDragMeter();
  function toLogical(e: PointerEvent): [number, number] { const r = box(room), p = pt(e); return [(p.x - r.left) / E.S, (p.y - r.top) / E.S]; }
  function inRect(el: HTMLElement, e: PointerEvent): boolean { if (el.hidden) return false; const r = box(el), p = pt(e); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; }
  function overTrash(e: PointerEvent): boolean { return inRect(toolbar, e) || inRect(tray, e); }   // thả đồ lên thanh công cụ = xóa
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
      moveTo(o, lx - off[0], ly - off[1]);
      toolbar.classList.toggle("is-drop", !t.fixed && overTrash(e));
      if (o.em) meter.show(e, o.em.sp);
    });
    const end = (e: PointerEvent) => {
      if (!start) return;
      start = null; o.el.classList.remove("dragging"); meter.hide();
      if (!moved) { if (o.data.type === "cat") wakeCat(o); E.pop.openPop(o.data.id, o.el); return; }
      const del = !t.fixed && overTrash(e); toolbar.classList.remove("is-drop");
      if (del) removeItem(o.data.id); else E.save(); // tự lưu mỗi khi thả chuột
    };
    o.el.addEventListener("pointerup", end);
    o.el.addEventListener("pointercancel", end);
    o.el.addEventListener("click", e => { if (e.detail === 0) E.pop.openPop(o.data.id, o.el); }); // kích hoạt bằng bàn phím
    o.el.addEventListener("keydown", e => {
      const step = e.shiftKey ? 8 : 2, k = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, number[]>)[e.key];
      if (k) { e.preventDefault(); moveTo(o, o.data.x + k[0], o.data.y + k[1]); E.save(); }
      if ((e.key === "Delete" || e.key === "Backspace") && !t.fixed) removeItem(o.data.id);
    });
  }

  return { bindDrag, toLogical, showMeter: meter.show, hideMeter: meter.hide };
}
