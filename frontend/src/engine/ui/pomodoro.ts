/**
 * Pomodoro theo vòng (UC.05, Phòng học + Sân vườn): Focus → nghỉ ngắn, lặp lại; đủ số phiên của nhịp thì nghỉ dài.
 * Quy tắc ở areas/study/engine/pomodoro.ts; nhịp đã chọn lưu riêng ở POMO_KEY. Header có số giờ + nút, bảng Nhịp học mở từ số giờ.
 * Chép từ engine cũ, khối "POMODORO" (Bước 4d).
 */
import { shouldTick } from "../../lib/time";
import { RHYTHMS, RHYTHM_IDS, nextPhase, parseConfig, phaseSeconds, rhythmOf, setCustom, type Phase, type PomoConfig, type RhythmId } from "../../areas/study/engine/pomodoro";
import { POMO_KEY } from "../core/config";
import type { Engine, Pomo } from "../core/engine";
import { $, fmt } from "../core/viewport";

const PHASE_LABEL: Record<Phase, string> = { focus: "Focus", short: "Nghỉ ngắn", long: "Nghỉ dài" };
export const CHEV_X = `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const CUSTOM_ROWS: [Phase, string, number][] = [["focus", "Focus", 5], ["short", "Nghỉ ngắn", 1], ["long", "Nghỉ dài", 5]];

/** Nhịp đã lưu + trạng thái phiên lúc mở trang (mode: focus | short | long; done: số phiên Focus đã xong trong vòng) */
export function loadPomo(): { cfg: PomoConfig; pomo: Pomo } {
  const cfg = (() => { try { return parseConfig(localStorage.getItem(POMO_KEY)); } catch { return parseConfig(null); } })();
  return { cfg, pomo: { mode: "focus", done: 0, remaining: phaseSeconds(cfg, "focus"), running: false, endAt: 0 } };
}

export function createPomodoroUI(E: Engine) {
  const { tel, pomo } = E;
  function savePomoCfg(): void { try { localStorage.setItem(POMO_KEY, JSON.stringify(E.pomoCfg)); } catch { /* trình duyệt chặn lưu: vẫn dùng trong phiên */ } }
  function pomoToggle(): void {
    if (pomo.running) { pomo.running = false; pomo.remaining = Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000)); }
    else { pomo.running = true; pomo.endAt = Date.now() + pomo.remaining * 1000; tel.pomodoroStart(pomo.mode, phaseSeconds(E.pomoCfg, pomo.mode)); }   // phiên đã mở (tiếp tục sau Tạm dừng) thì telemetry bỏ qua
    renderPomo();
  }
  function pomoPause(): void { if (pomo.running) pomoToggle(); }
  function pomoSetPhase(phase: Phase): void { pomo.mode = phase; pomo.running = false; pomo.remaining = phaseSeconds(E.pomoCfg, phase); renderPomo(); }
  function pomoReset(): void { tel.pomodoroEnd("reset"); pomo.done = 0; pomoSetPhase("focus"); }   // Đặt lại vòng: về phiên Focus đầu tiên (AC-05.4)
  function pomoSkip(): void { if (pomo.mode === "focus") return; tel.pomodoroEnd("reset"); if (pomo.mode === "long") pomo.done = 0; pomoSetPhase("focus"); }
  /* Đổi nhịp: đang dừng thì áp dụng ngay; đang chạy thì phiên hiện tại giữ nguyên, nhịp mới dùng từ phiên sau (AC-05.5) */
  function pomoSetRhythm(id: RhythmId): void {
    E.pomoCfg = { ...E.pomoCfg, rhythm: id }; savePomoCfg();
    if (!pomo.running) { if (pomo.done >= rhythmOf(E.pomoCfg).rounds) pomo.done = 0; pomo.remaining = phaseSeconds(E.pomoCfg, pomo.mode); }
    renderPomo();
  }
  function pomoSetCustom(key: Phase, minutes: number): void {
    E.pomoCfg = setCustom(E.pomoCfg, key, minutes); savePomoCfg();
    if (!pomo.running && E.pomoCfg.rhythm === "custom" && key === pomo.mode) pomo.remaining = phaseSeconds(E.pomoCfg, pomo.mode);
    renderPomo();
  }
  function pomoPhaseLine(): string {
    const n = rhythmOf(E.pomoCfg).rounds;
    return pomo.mode === "focus" ? `Focus · phiên ${Math.min(pomo.done + 1, n)} / ${n}` : PHASE_LABEL[pomo.mode];
  }
  function tickClocks(): void {   // một tiếng tích tắc mỗi khi số giây giảm; tiếng "tích" và "tắc" xen kẽ
    pomo.tk = !pomo.tk;
    const B = E.sounds.SHOT;
    E.itemsById.forEach(o => { if (o.data.type === "clock" && o.em) o.em.oneShot(pomo.tk ? B.tick : B.tock, 1, true); });
  }
  function renderPomoTime(): void {   // mỗi nhịp đếm chỉ cập nhật số giờ, không dựng lại bảng Nhịp học
    $("pomoMiniTime").textContent = fmt(pomo.remaining);
    const big = document.getElementById("pomoBig"); if (big) big.textContent = fmt(pomo.remaining);
  }
  function renderPomo(): void {
    const n = rhythmOf(E.pomoCfg).rounds, done = Math.min(pomo.done, n);
    $("pomoMiniMode").textContent = PHASE_LABEL[pomo.mode];
    $("pomoMiniBtn").textContent = pomo.running ? "Tạm dừng" : "Bắt đầu";
    const dots = $("pomoDots");
    dots.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < done ? "done" : pomo.mode === "focus" && i === done ? "cur" : ""}"></i>`).join("");
    dots.setAttribute("aria-label", `Vòng này: ${done} / ${n} phiên Focus`);
    const pb = document.getElementById("pomoPlay"); if (pb) pb.textContent = pomo.running ? "Tạm dừng" : "Bắt đầu";
    const ph = document.getElementById("pomoPhase"); if (ph) ph.textContent = pomoPhaseLine();
    renderPomoTime();
    if (!$("pomoPanel").hidden) renderPomoPanel();
  }

  /* Bảng Nhịp học: bấm số giờ trên header để mở / đóng; điện thoại hiện thành bảng trượt từ dưới lên (room.css) */
  function renderPomoPanel(): void {
    const panel = $("pomoPanel"), cfg = E.pomoCfg, r = rhythmOf(cfg), n = r.rounds, done = Math.min(pomo.done, n);
    const a = document.activeElement as HTMLElement | null, keep = a && panel.contains(a) ? ["data-rh", "data-cu", "data-pp"].map(k => a.getAttribute(k) && `[${k}="${a.getAttribute(k)}"]${a.dataset.d ? `[data-d="${a.dataset.d}"]` : ""}`).find(Boolean) : null;
    const list = RHYTHM_IDS.map(id => {
      const x = id === "custom" ? null : RHYTHMS[id], on = cfg.rhythm === id;
      const desc = x ? `${x.focus} / ${x.short} phút · nghỉ dài ${x.long} sau ${x.rounds} phiên` : "Tự đặt 3 thời lượng, nghỉ dài sau 4 phiên";
      return `<button type="button" role="radio" aria-checked="${on}" data-rh="${id}"><span class="pp-dot"></span><span><b>${x ? x.name : "Tùy chỉnh"}</b><small>${desc}</small></span></button>`;
    }).join("");
    const custom = cfg.rhythm !== "custom" ? "" : `<div class="pp-custom">${CUSTOM_ROWS.map(([k, l, s]) => `<div class="pp-row"><span>${l}</span><span class="stp"><button type="button" data-cu="${k}" data-d="-${s}" aria-label="Giảm ${s} phút ${l.toLowerCase()}">−</button><output>${cfg.custom[k]} phút</output><button type="button" data-cu="${k}" data-d="${s}" aria-label="Tăng ${s} phút ${l.toLowerCase()}">+</button></span></div>`).join("")}</div>`;
    let bar = "";
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, bp = last ? "long" : "short";
      bar += `<i class="f${i < done ? " done" : ""}${pomo.mode === "focus" && i === done ? " cur" : ""}" style="flex:${r.focus}"></i>`;
      bar += `<i class="b${i < done - 1 || (pomo.mode === "focus" && i < done) ? " done" : ""}${pomo.mode === bp && i === done - 1 ? " cur" : ""}" style="flex:${last ? r.long : r.short}"></i>`;
    }
    panel.innerHTML = `<div class="pp-head"><span>Nhịp học</span><button type="button" class="pp-x" data-pp="close" aria-label="Đóng">${CHEV_X}</button></div>
    <div class="pp-list" role="radiogroup" aria-label="Chọn nhịp học">${list}</div>${custom}
    <div class="pp-track"><small>Vòng này: ${done} / ${n} phiên Focus</small><div class="pp-bar" aria-hidden="true">${bar}</div></div>
    ${pomo.running ? `<p class="pp-note" role="status">Phiên đang chạy giữ nguyên; nhịp mới áp dụng từ phiên sau.</p>` : ""}
    <div class="pp-actions">${pomo.mode !== "focus" ? `<button type="button" class="btn" data-pp="skip">Bỏ qua lượt nghỉ</button>` : ""}<button type="button" class="btn" data-pp="reset">Đặt lại vòng</button></div>`;
    if (keep) { const el = panel.querySelector<HTMLElement>(keep); if (el) el.focus(); }
  }
  function openPomoPanel(open?: boolean): void {
    const panel = $("pomoPanel"), trig = $("pomoTrig");
    if (open === undefined) open = panel.hidden;
    panel.hidden = !open; trig.setAttribute("aria-expanded", String(open));
    if (open) { E.pop.closePop(); E.tray.closeTray(); renderPomoPanel(); const c = panel.querySelector<HTMLElement>('[aria-checked="true"]'); if (c) c.focus(); }
  }
  $("pomoTrig").addEventListener("click", () => openPomoPanel());
  $("pomoPanel").addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest("button"); if (!b) return;
    if (b.dataset.rh) pomoSetRhythm(b.dataset.rh as RhythmId);
    else if (b.dataset.cu) { const k = b.dataset.cu as Phase; pomoSetCustom(k, E.pomoCfg.custom[k] + +b.dataset.d!); }
    else if (b.dataset.pp === "skip") pomoSkip();
    else if (b.dataset.pp === "reset") pomoReset();
    else if (b.dataset.pp === "close") { openPomoPanel(false); $("pomoTrig").focus(); }
  });
  $("pomoPanel").addEventListener("keydown", e => { if (e.key === "Escape") { openPomoPanel(false); $("pomoTrig").focus(); } });
  document.addEventListener("pointerdown", e => { if (!$("pomoPanel").hidden && !(e.target as HTMLElement).closest(".pomo-mini")) openPomoPanel(false); });
  $("pomoMiniBtn").addEventListener("click", pomoToggle);
  setInterval(() => {
    if (!pomo.running) return;
    const prev = pomo.remaining;
    pomo.remaining = Math.max(0, Math.ceil((pomo.endAt - Date.now()) / 1000));
    if (shouldTick(pomo.running, prev, pomo.remaining)) tickClocks();
    if (pomo.remaining <= 0) {   // hết giờ: chuông, sang giai đoạn kế tiếp của vòng và dừng chờ bấm Bắt đầu (AC-05.3, AC-05.7)
      E.sounds.playBell();
      tel.pomodoroEnd("completed");   // AC-05.3
      if (pomo.mode === "focus") void tel.flush().then(() => window.dispatchEvent(new Event("focuspace:focus-saved")));   // gửi ngay để có coin (BR-15); Room.tsx báo số coin
      const nx = nextPhase(pomo.mode, pomo.done, rhythmOf(E.pomoCfg).rounds);
      pomo.done = nx.done; pomoSetPhase(nx.phase);
      return;
    }
    renderPomoTime();
  }, 250);

  /** Hộp Pomodoro trong popover đồ vật Đồng hồ Pomodoro: chỉ điều khiển phiên; đổi nhịp ở bảng Nhịp học trên header */
  const pomoBox = () => `<div class="pomo-box"><div class="pp-phase" id="pomoPhase">${pomoPhaseLine()}</div><div class="big" id="pomoBig">${fmt(pomo.remaining)}</div><div class="actions"><button type="button" class="btn primary" id="pomoPlay">${pomo.running ? "Tạm dừng" : "Bắt đầu"}</button><button type="button" class="btn" id="pomoReset">Đặt lại vòng</button></div></div>`;
  function bindPomoBox(pop: HTMLElement): void {
    const pp = pop.querySelector("#pomoPlay"); if (pp) { pp.addEventListener("click", pomoToggle); pop.querySelector("#pomoReset")!.addEventListener("click", pomoReset); }
  }

  return { renderPomo, pomoPause, pomoReset, pomoSkip, pomoSetRhythm, pomoSetCustom, openPomoPanel, pomoBox, bindPomoBox };
}
export type PomodoroUI = ReturnType<typeof createPomodoroUI>;
