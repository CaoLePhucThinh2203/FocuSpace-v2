/** Đồng hồ đo Trái / Phải hiện cạnh con trỏ khi kéo đồ phát âm thanh (UC.03): thanh vị trí và dòng "Trái 40% · gain 0.80". */
import { clamp, type Spatial } from "../core/config";
import { $, pt, vp } from "../core/viewport";

function panLabel(p: number): string { return Math.abs(p) < 0.05 ? "Chính giữa" : (p < 0 ? "Trái " : "Phải ") + Math.round(Math.abs(p) * 100) + "%"; }

export function createDragMeter() {
  const meter = document.createElement("div"); meter.className = "drag-meter"; meter.hidden = true;
  meter.innerHTML = `<div class="meter-row"><span>Trái</span><span id="mtxt"></span><span>Phải</span></div><div class="meter"><i id="mdot"></i></div>`;
  document.body.appendChild(meter);
  function show(e: PointerEvent, sp: Spatial): void {
    meter.hidden = false;
    const p = pt(e), v = vp();
    meter.style.left = clamp(p.x + 16, 8, v.w - 170) + "px";
    meter.style.top = clamp(p.y + 20, 8, v.h - 50) + "px";
    $("mdot").style.left = ((sp.pan + 1) / 2 * 100) + "%";
    $("mtxt").textContent = sp.bg ? "Âm nền · nghe đều hai tai" : panLabel(sp.pan) + " · gain " + sp.gain.toFixed(2);
  }
  function hide(): void { meter.hidden = true; }

  return { show, hide };
}
