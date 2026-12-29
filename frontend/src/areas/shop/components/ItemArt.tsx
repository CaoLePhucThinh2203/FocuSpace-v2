import { useEffect, useRef } from "react";
import type { ItemType } from "@focuspace/shared";
import { H, W } from "../../../engine/core/config";
import { paintSprite, type SpriteEnv } from "../../../engine/systems/sprites";
import { SHOW_SPOT, centerX, type ShowRoom } from "../showcase";

/** Hình đồ vật của cửa hàng, vẽ bằng đúng hàm của engine nên chuyển động như trong Căn phòng. */
const ENV: SpriteEnv = { lampOn: true, catWake: new Map(), pomo: { remaining: 1500, running: false, mode: "focus" } };
export const ROOM_NAME: Record<ShowRoom, string> = { study: "Phòng học", bed: "Phòng ngủ" };

/** Gọi draw 10 lần / giây như engine; máy bật giảm chuyển động thì chỉ vẽ khung đứng yên */
function useTick(draw: (f: number) => void) {
  const ref = useRef(draw);
  ref.current = draw;
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let f = 0;
    ref.current(0);
    const id = window.setInterval(() => ref.current(still ? 0 : ++f), still ? 500 : 100);
    return () => window.clearInterval(id);
  }, []);
}
function paint(cv: HTMLCanvasElement, t: ItemType, f: number) {
  if (cv.width !== t.width || cv.height !== t.height) { cv.width = t.width; cv.height = t.height; }
  paintSprite(cv.getContext("2d")!, t.code, { on: true, art: 0 }, f, ENV);
}

/** Đồ vật đứng riêng trên nền trơn; phóng to theo biến CSS --z */
export function ItemSprite({ t }: { t: ItemType }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useTick((f) => cv.current && paint(cv.current, t, f));
  return (
    <canvas ref={cv} aria-hidden="true" className="pixel block"
      style={{ width: `calc(${t.width}px * var(--z))`, height: `calc(${t.height}px * var(--z))`, translate: `calc(${t.width / 2 - centerX(t)}px * var(--z))` }} />
  );
}

/** Đồ vật bày trong phòng mặc định, có khung góc chỉ chỗ */
export function RoomPreview({ t, room }: { t: ItemType; room: ShowRoom }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const item = useRef<HTMLCanvasElement | null>(null), bg = useRef<HTMLImageElement | null>(null);
  useEffect(() => {
    const img = new Image();
    img.src = `/previews/room-${room}.webp`;
    bg.current = img;
  }, [room]);
  useTick((f) => {
    if (!cv.current) return;
    const c = cv.current.getContext("2d")!, [x, y] = SHOW_SPOT[t.code][room]!;
    c.clearRect(0, 0, W, H);
    if (bg.current?.complete && bg.current.naturalWidth) c.drawImage(bg.current, 0, 0, W, H);
    item.current ??= document.createElement("canvas");
    paint(item.current, t, f);
    c.drawImage(item.current, x, y);
    const mid = x + centerX(t), half = Math.max(centerX(t), t.width - centerX(t)) + 4;   // khung cân hai bên, đủ chỗ cho đuôi mèo
    c.fillStyle = "#f3a84b";
    for (const [px, left] of [[mid - half, true], [mid + half - 1, false]] as const) for (const [py, top] of [[y - 4, true], [y + t.height + 3, false]] as const) {
      c.fillRect(left ? px : px - 3, py, 4, 1);
      c.fillRect(px, top ? py : py - 3, 1, 4);
    }
  });
  return <canvas ref={cv} width={W} height={H} role="img" aria-label={`${t.name} đặt trong ${ROOM_NAME[room]}`} className="pixel block h-auto w-full" />;
}
