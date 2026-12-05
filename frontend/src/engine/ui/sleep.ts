/**
 * Hẹn giờ ngủ (UC.06, chỉ Phòng ngủ): chọn Tắt/15/30/60 phút ở bảng mở từ header hoặc popover đồng hồ treo tường, chờ bấm Bắt đầu như Pomodoro.
 * Hai phút cuối, toàn bộ âm thanh nhỏ dần đều về 0 rồi dừng hẳn. Quy tắc ở areas/bedroom/engine/sleepTimer.ts.
 * Chép từ engine cũ, khối "HẸN GIỜ NGỦ" (Bước 4d).
 */
import * as SleepTimer from "../../areas/bedroom/engine/sleepTimer";
import type { Engine } from "../core/engine";
import { $, fmt } from "../core/viewport";
import { CHEV_X } from "./pomodoro";

const SLEEP_OPTS: [number, string, string][] = SleepTimer.SLEEP_OPTIONS.map(m => m ? [m, m + " phút", "Nhỏ dần trong 2 phút cuối rồi tắt"] : [0, "Tắt", "Âm thanh phát liên tục"]);

export function createSleepUI(E: Engine) {
  const { sleep, tel } = E;
  function sleepRem(): number { return SleepTimer.sleepRemaining(sleep, Date.now()); }
  function renderSleep(): void {
    const el = $("sleepMini"), rem = sleepRem();
    document.querySelectorAll<HTMLElement>("[data-sl]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.sl! === sleep.min)));
    document.querySelectorAll("[data-sleep-time]").forEach(t => { t.textContent = sleep.min ? fmt(rem) : "--:--"; });
    document.querySelectorAll<HTMLElement>("[data-sleep-play]").forEach(b => { b.hidden = !sleep.min; b.textContent = sleep.running ? "Tạm dừng" : "Bắt đầu"; });
    el.classList.toggle("fading", sleep.running && rem <= SleepTimer.FADE_SEC);
  }
  function sleepSet(min: number): void {   // chọn mức: hiện số phút, chờ bấm Bắt đầu
    Object.assign(sleep, SleepTimer.sleepSet(min));
    E.sounds.fadeTo(1, 0.2);
    renderSleep(); if (!$("sleepPanel").hidden) renderSleepPanel();
  }
  function sleepToggle(): void {   // Bắt đầu / Tạm dừng; tạm dừng trong 2 phút cuối thì âm thanh trở lại mức bình thường
    if (!sleep.min) return;
    const wasRunning = sleep.running;
    Object.assign(sleep, SleepTimer.sleepToggle(sleep, Date.now()));
    if (wasRunning) E.sounds.fadeTo(1, 0.2);
    if (!wasRunning && sleep.running) tel.track("sleep_timer_set");
    renderSleep();
  }
  /* Bảng Hẹn giờ ngủ: cùng kiểu bảng Nhịp học của Pomodoro, bấm số giờ trên header để mở */
  function renderSleepPanel(): void {
    const panel = $("sleepPanel"), a = document.activeElement as HTMLElement | null, keep = a && panel.contains(a) && a.dataset.slp;
    panel.innerHTML = `<div class="pp-head"><span>Hẹn giờ ngủ</span><button type="button" class="pp-x" data-pp="close" aria-label="Đóng">${CHEV_X}</button></div>
    <div class="pp-list" role="radiogroup" aria-label="Chọn hẹn giờ ngủ">${SLEEP_OPTS.map(([m, l, d]) => `<button type="button" role="radio" aria-checked="${sleep.min === m}" data-slp="${m}"><span class="pp-dot"></span><span><b>${l}</b><small>${d}</small></span></button>`).join("")}</div>`;
    if (keep) { const el = panel.querySelector<HTMLElement>(`[data-slp="${keep}"]`); if (el) el.focus(); }
  }
  function openSleepPanel(open?: boolean): void {
    const panel = $("sleepPanel"), trig = $("sleepTrig");
    if (open === undefined) open = panel.hidden;
    panel.hidden = !open; trig.setAttribute("aria-expanded", String(open));
    if (open) { E.pop.closePop(); E.tray.closeTray(); renderSleepPanel(); const c = panel.querySelector<HTMLElement>('[aria-checked="true"]'); if (c) c.focus(); }
  }
  $("sleepTrig").addEventListener("click", () => openSleepPanel());
  $("sleepPlay").addEventListener("click", sleepToggle);
  document.addEventListener("click", e => { const t = e.target as HTMLElement, b = t.closest && t.closest("[data-sleep-play]"); if (b && b.id !== "sleepPlay") sleepToggle(); });
  $("sleepPanel").addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest("button"); if (!b) return;
    if (b.dataset.slp !== undefined) { sleepSet(+b.dataset.slp); openSleepPanel(false); $("sleepTrig").focus(); }
    else if (b.dataset.pp === "close") { openSleepPanel(false); $("sleepTrig").focus(); }
  });
  $("sleepPanel").addEventListener("keydown", e => { if (e.key === "Escape") { openSleepPanel(false); $("sleepTrig").focus(); } });
  document.addEventListener("pointerdown", e => { if (!$("sleepPanel").hidden && !(e.target as HTMLElement).closest(".sleep-mini")) openSleepPanel(false); });
  function sleepCancel(): void { if (sleep.min) sleepSet(0); }
  document.addEventListener("click", e => {
    const t = e.target as HTMLElement, b = t.closest && t.closest<HTMLElement>("[data-sl]"); if (b) sleepSet(+b.dataset.sl!);
  });
  setInterval(() => {
    if (!sleep.running) return;
    const now = Date.now(), rem = (sleep.endAt - now) / 1000;
    if (SleepTimer.sleepFinished(sleep, now)) {
      Object.assign(sleep, SleepTimer.SLEEP_OFF);
      tel.track("sleep_timer_completed");
      E.sounds.sleepEnd();
      renderSleep(); return;
    }
    if (rem <= SleepTimer.FADE_SEC) E.sounds.fadeTo(SleepTimer.sleepGain(rem), 0.25);   // 2 phút cuối âm tổng giảm dần
    renderSleep();
  }, 250);

  /** Hộp Hẹn giờ ngủ trong popover đồng hồ treo tường */
  const sleepBox = () => `<div class="pomo-box"><div class="seg" role="group" aria-label="Hẹn giờ ngủ">${[0, 15, 30, 60].map(m => `<button type="button" data-sl="${m}" aria-pressed="${sleep.min === m}">${m ? m + "p" : "Tắt"}</button>`).join("")}</div><div class="big" data-sleep-time>${sleep.min ? fmt(sleepRem()) : "--:--"}</div><button type="button" class="btn primary" data-sleep-play${sleep.min ? "" : " hidden"}>${sleep.running ? "Tạm dừng" : "Bắt đầu"}</button></div>`;

  return { renderSleep, openSleepPanel, sleepCancel, sleepBox };
}
export type SleepUI = ReturnType<typeof createSleepUI>;
