/**
 * Chuyển phòng (UC.01): nút phòng trên thanh công cụ, mũi tên đi giữa các phòng (Phòng ngủ ← Phòng học → Sân vườn; bấm cửa nhà để vào),
 * đổi khung cảnh Sân vườn. Quy tắc ở areas/study/engine/rooms.ts. Chép từ engine cũ, khối "CHUYỂN PHÒNG" (Bước 4d).
 */
import { NAVS, canSwitch, lastIndoorAfter, pausesPomodoro } from "../../areas/study/engine/rooms";
import { SCENES, SCENE_IDS, type RoomId } from "../core/config";
import type { Engine } from "../core/engine";
import { $ } from "../core/viewport";
import type { OutScene } from "../data/rooms/out";

const ICON_MOON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/><rect x="16" y="3" width="2" height="2"/><rect x="19" y="7" width="1" height="1"/></svg>`;
const ICON_BOOK = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H3z"/><path d="M21 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/></svg>`;
const ICON_TREE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a6 6 0 0 0-5.6 8.1A4.5 4.5 0 0 0 7.5 19H11v3h2v-3h3.5a4.5 4.5 0 0 0 1.1-8.9A6 6 0 0 0 12 2z"/></svg>`;
const NAV: [RoomId, string, string][] = [["bed", "Phòng ngủ", ICON_MOON], ["study", "Phòng học", ICON_BOOK], ["out", "Sân vườn", ICON_TREE]];

/** setupRoom / teardownRoom: dựng / dọn phòng (core/roomEngine.ts); outBackdrop: vẽ lại nền + tiền cảnh Sân vườn */
export function createRoomNav(E: Engine, room: { setupRoom(): void; teardownRoom(): void; outBackdrop(): void }) {
  const { state, ROOM } = E;
  const roomNav = $("roomNav"), fadeEl = $("fade"), roomEl = $("room");
  roomNav.innerHTML = NAV.map(([k, l, ic]) => `<button type="button" class="tb-btn" data-go="${k}" aria-label="${l}" aria-pressed="false">${ic}<span class="tb-tip">${l}</span></button>`).join("");
  roomNav.querySelectorAll<HTMLElement>("[data-go]").forEach(b => b.addEventListener("click", () => switchRoom(b.dataset.go as RoomId)));

  function renderRoomUI(): void {
    const cur = ROOM.cur;
    document.body.dataset.room = cur;
    $("roomName").textContent = E.ROOMCFG[cur].name;
    document.querySelector<HTMLElement>(".pomo-mini")!.hidden = cur === "bed";   // Phòng học + Sân vườn dùng chung Pomodoro; Phòng ngủ chỉ có Hẹn giờ ngủ
    $("sleepMini").hidden = cur !== "bed";
    E.tray.showFor(cur === "out");
    roomNav.querySelectorAll<HTMLElement>("[data-go]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.go === cur)));
    E.tray.closeTray(); E.tray.updateMix();
  }
  function renderSceneMini(): void { document.querySelectorAll<HTMLElement>("[data-sc]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.sc === state.out.scene))); }
  function setScene(id: string): void {
    if (!SCENE_IDS.includes(id as OutScene) || id === state.out.scene) return;
    state.out.scene = id as OutScene;
    room.outBackdrop(); E.sounds.applyScene(); renderSceneMini();
    const sub = document.getElementById("scSub"); if (sub) sub.textContent = SCENES.find(s => s.id === id)!.sub;
    E.save();
  }

  /* ---------- Mũi tên đi giữa các phòng — bảng NAVS ở areas/study/engine/rooms.ts ---------- */
  function buildNav(): void {
    document.querySelectorAll(".nav-arrow,.nav-door").forEach(n => n.remove());
    (NAVS[ROOM.cur] || []).forEach(n => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", n.label);
      if (n.door) { b.className = "nav-door"; b.innerHTML = `<span class="tag">${n.label}</span>`; }
      else { b.className = "nav-arrow " + n.d; b.innerHTML = `<svg viewBox="0 0 6 10" fill="currentColor" shape-rendering="crispEdges">${n.d === "l" ? '<path d="M4 0h2v2H4zM2 2h2v2H2zM0 4h2v2H0zM2 6h2v2H2zM4 8h2v2H4z"/>' : '<path d="M0 0h2v2H0zM2 2h2v2H2zM4 4h2v2H4zM2 6h2v2H2zM0 8h2v2H0z"/>'}</svg><span class="tag">${n.label}</span>`; }
      b.addEventListener("click", e => { e.stopPropagation(); switchRoom(n.to); });
      (n.door ? roomEl : document.querySelector(".main")!).appendChild(b);
    });
  }
  function switchRoom(to: RoomId): void {
    if (!canSwitch(ROOM.cur, to, ROOM.busy)) return;   // đang chuyển thì bỏ qua lệnh mới (AC-01.2)
    ROOM.busy = true; E.pop.closePop(); E.tray.closeTray(); E.sleepUI.sleepCancel(); E.pomoUI.openPomoPanel(false); E.sleepUI.openSleepPanel(false);
    if (pausesPomodoro(to)) E.pomoUI.pomoPause();   // vào Phòng ngủ: Pomodoro tự tạm dừng, giữ số giờ còn lại (AC-05.8)
    state.lastIndoor = lastIndoorAfter(ROOM.cur, to, state.lastIndoor);   // nhớ phòng trong nhà gần nhất để vào lại
    E.sounds.crossfadeRoom(ROOM.cur, to);                                                 // cross-fade âm thanh nền
    fadeEl.classList.add("on");                                                          // mờ tối 0.3s
    setTimeout(() => {
      room.teardownRoom(); ROOM.cur = to; state.room = to; room.setupRoom(); buildNav(); E.save(false);   // chuyển phòng không tính là tương tác đồ vật
      fadeEl.classList.remove("on");
      setTimeout(() => { ROOM.busy = false; }, 320);
    }, 320);
  }

  return { renderRoomUI, setScene, buildNav, switchRoom };
}
export type RoomNav = ReturnType<typeof createRoomNav>;
