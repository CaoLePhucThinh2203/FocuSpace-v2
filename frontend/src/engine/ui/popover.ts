/**
 * Popover (FEAT-04; UC.02–UC.06): bảng điều khiển khi bấm vùng cố định (cửa sổ, lò sưởi, thảm, tai nghe, đèn ngủ, đồng hồ treo tường)
 * hoặc bấm đồ vật. File này lo mở / đóng, đặt vị trí và gắn các nút chung; nội dung từng bảng ở popoverPanels.ts.
 */
import { clamp } from "../core/config";
import type { Engine } from "../core/engine";
import { box, vp } from "../core/viewport";
import { FIXED_PANELS, itemPanelOf, type Panel, type PanelCtx } from "./popoverPanels";

export function createPopover(E: Engine) {
  let pop: HTMLDivElement | null = null, popKey: string | null = null;
  function closePop(): void { if (pop) { pop.remove(); pop = null; popKey = null; } }
  document.addEventListener("pointerdown", e => { const t = e.target as HTMLElement; if (pop && !pop.contains(t) && !t.closest(".obj,.hot")) closePop(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closePop(); E.tray.closeTray(); } });

  function panelCtx(el: HTMLElement, key: string, anchor: HTMLElement): PanelCtx {
    const q = <T extends Element = HTMLElement>(sel: string) => el.querySelector<T>(sel)!;
    return {
      E, el, q, close: closePop,
      reopen: () => { closePop(); openPop(key, anchor); },
      bindSwitch(id, get, set) {
        const b = q("#" + id);
        b.addEventListener("click", () => { set(!get()); b.setAttribute("aria-checked", String(get())); E.save(); });
      },
      bindVol(id, set) {
        const b = q<HTMLInputElement>("#" + id), lab = q("#" + id + "Val");
        b.addEventListener("input", () => { set(+b.value / 100); lab.textContent = b.value + "%"; });
        b.addEventListener("change", () => E.save());
      },
      bindPick(attr, set) {
        const all = el.querySelectorAll<HTMLElement>(`[data-${attr}]`);
        all.forEach(b => b.addEventListener("click", () => {
          set(b.dataset[attr]!); E.save();
          all.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
          E.sounds.renderTrackBusy();
        }));
      },
    };
  }
  /** Nội dung bảng của vùng cố định hoặc đồ vật `key`; null = không có bảng */
  function panelFor(key: string, c: PanelCtx): Panel | null {
    if (FIXED_PANELS[key]) return FIXED_PANELS[key](c);
    const o = E.itemsById.get(key), panel = o && itemPanelOf(o.data.type);
    return panel ? panel(c, o) : null;
  }
  /** Đặt bảng bên phải `anchor`; hết chỗ thì bên trái, vẫn hết chỗ thì giữa, luôn nằm trong màn hình */
  function place(p: HTMLElement, anchor: HTMLElement): void {
    const a = box(anchor), pb = box(p), { w: vw, h: vh } = vp();
    let x = a.right + 12; if (x + pb.width > vw - 8) x = a.left - pb.width - 12; if (x < 8) x = clamp(a.left + a.width / 2 - pb.width / 2, 8, vw - pb.width - 8);
    const y = clamp(a.top + a.height / 2 - pb.height / 2, 8, Math.max(8, vh - pb.height - 8));
    p.style.left = x + "px"; p.style.top = y + "px";
  }

  function openPop(key: string, anchor: HTMLElement): void {
    if (popKey === key) { closePop(); return; }
    closePop(); E.tray.closeTray();
    const p = document.createElement("div"); p.className = "pop"; p.setAttribute("role", "dialog");
    const panel = panelFor(key, panelCtx(p, key, anchor));
    if (!panel) return;
    pop = p; popKey = key;
    p.innerHTML = panel.html;
    document.body.appendChild(p);
    E.sounds.renderTrackBusy();
    p.querySelector(".x")!.addEventListener("click", closePop);
    panel.bind();
    place(p, anchor);
  }

  return { openPop, closePop };
}
export type Popover = ReturnType<typeof createPopover>;
