/**
 * Điện thoại dựng dọc: xoay cả trang 90° để Căn phòng luôn nằm ngang (html.rot, CSS ở room.css).
 * Toạ độ con trỏ và khung chữ nhật đổi sang hệ toạ độ của trang đã xoay qua pt(), box(), vp(). Chép từ engine cũ (roomEngine.js, đã xoá ở Bước 4e) (Bước 4e).
 */
export interface Box { left: number; top: number; width: number; height: number; right: number; bottom: number }

export function isRot(): boolean { return document.documentElement.classList.contains("rot"); }
/** Gắn theo dõi hướng màn hình (gọi một lần khi khởi động engine). */
export function initRotation(): void {
  const ROT_MQ = window.matchMedia("(orientation: portrait) and (max-width: 720px) and (pointer: coarse)");
  const applyRot = (): void => {
    const de = document.documentElement;
    de.classList.toggle("rot", ROT_MQ.matches);
    de.style.setProperty("--rw", innerHeight + "px"); de.style.setProperty("--rh", innerWidth + "px");
  };
  applyRot();
  if (ROT_MQ.addEventListener) ROT_MQ.addEventListener("change", applyRot); else ROT_MQ.addListener(applyRot);
  window.addEventListener("resize", applyRot);
}
export function vp(): { w: number; h: number } { return isRot() ? { w: innerHeight, h: innerWidth } : { w: innerWidth, h: innerHeight }; }
export function pt(e: { clientX: number; clientY: number }): { x: number; y: number } { return isRot() ? { x: e.clientY, y: innerWidth - e.clientX } : { x: e.clientX, y: e.clientY }; }
export function box(el: Element): Box {
  const r = el.getBoundingClientRect();
  if (!isRot()) return r;
  const left = r.top, top = innerWidth - r.right;
  return { left, top, width: r.height, height: r.width, right: left + r.height, bottom: top + r.width };
}
/** Phần tử theo id (khung Căn phòng dựng sẵn bởi ROOM_MARKUP); thiếu thì báo lỗi rõ ràng. */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`FocuSpace: thiếu phần tử #${id}`);
  return el as T;
}
/** mm:ss từ số giây (không âm) */
export function fmt(s: number): string { s = Math.max(0, s); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
