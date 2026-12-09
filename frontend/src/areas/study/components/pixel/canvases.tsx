import { useEffect, useRef } from "react";
import type { ItemArt } from "../../../../engine/data/types";
import { decodeFrame, frameIndex } from "../../../../engine/core/pixelRenderer";
import { GUIDE_COLORS, type Editor } from "./usePixelEditor";

/** Canvas dùng chung cho các bố cục trình vẽ pixel: lưới vẽ, hình xem trước, khung "Như trong phòng". */

/** Một khung hình thành canvas cỡ thật (1 pixel logic = 1 pixel). */
export function frameCanvas(rows: string[], pal: ItemArt["palette"]): HTMLCanvasElement {
  const img = decodeFrame(rows, pal);
  const tmp = document.createElement("canvas");
  tmp.width = img.width; tmp.height = img.height;
  tmp.getContext("2d")!.putImageData(new ImageData(img.data, img.width, img.height), 0, 0);
  return tmp;
}
/** Vẽ một khung lên canvas, mỗi pixel thành ô `cell`×`cell`. */
function paintFrame(c: CanvasRenderingContext2D, rows: string[], pal: ItemArt["palette"], cell: number, alpha = 1) {
  const tmp = frameCanvas(rows, pal);
  c.imageSmoothingEnabled = false;
  c.globalAlpha = alpha;
  c.drawImage(tmp, 0, 0, tmp.width * cell, tmp.height * cell);
  c.globalAlpha = 1;
}
/** Khung đang hiện ở phần xem trước: chạy theo nhịp như engine, hoặc khung đang sửa khi dừng. */
export const shownFrame = (ed: Editor) => ed.st.frames[ed.playing ? frameIndex(ed.st, ed.tick) : ed.fi];

/** Lưới vẽ: nền caro, lớp mờ khung trước, khung đang sửa, đường lưới, mốc phòng; nhận chuột / chạm để vẽ. */
export function GridCanvas({ ed, cell, className = "" }: { ed: Editor; cell: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { entry, st, fi, pal, onion, gridGuides, hover } = ed;
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    for (let y = 0; y < entry.height; y++) for (let x = 0; x < entry.width; x++) {
      c.fillStyle = (x + y) % 2 ? "#2a2420" : "#3a3330";
      c.fillRect(x * cell, y * cell, cell, cell);
    }
    try {
      if (onion && st.frames.length > 1) paintFrame(c, st.frames[(fi + st.frames.length - 1) % st.frames.length], pal, cell, 0.3);
      paintFrame(c, st.frames[fi], pal, cell);
    } catch { /* lỗi dữ liệu hiện ở danh sách lỗi */ }
    c.strokeStyle = "rgba(255,255,255,.12)";
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0; x <= entry.width; x++) { c.moveTo(x * cell + 0.5, 0); c.lineTo(x * cell + 0.5, entry.height * cell); }
    for (let y = 0; y <= entry.height; y++) { c.moveTo(0, y * cell + 0.5); c.lineTo(entry.width * cell, y * cell + 0.5); }
    c.stroke();
    if (ed.mirror) {   // trục đối xứng
      c.strokeStyle = "rgba(242,213,138,.6)";
      c.beginPath(); c.moveTo(entry.width * cell / 2, 0); c.lineTo(entry.width * cell / 2, entry.height * cell); c.stroke();
    }
    c.lineWidth = 2;
    c.setLineDash([Math.max(3, cell / 4), Math.max(3, cell / 4)]);
    gridGuides.forEach((g, i) => { c.strokeStyle = GUIDE_COLORS[i % GUIDE_COLORS.length]; c.strokeRect(g.x * cell + 1, g.y * cell + 1, g.w * cell - 2, g.h * cell - 2); });
    c.setLineDash([]);
    c.lineWidth = 1;
    if (hover) { c.strokeStyle = "#f2d58a"; c.strokeRect(hover[0] * cell + 0.5, hover[1] * cell + 0.5, cell - 1, cell - 1); }
  });

  function cellAt(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / cell), Math.floor((e.clientY - r.top) / cell)];
  }
  return (
    <canvas ref={ref} data-testid="grid" width={entry.width * cell} height={entry.height * cell}
      className={`cursor-crosshair touch-none ${className}`}
      onPointerDown={(e) => {
        e.preventDefault();
        const [x, y] = cellAt(e);
        if (ed.pointerDown(x, y, e.button === 2, e.altKey)) e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => { const [x, y] = cellAt(e); ed.pointerMove(x, y); }}
      onPointerUp={ed.pointerUp} onPointerCancel={ed.pointerUp}
      onPointerLeave={() => ed.setHover(null)} onContextMenu={(e) => e.preventDefault()} />
  );
}

/** Một khung hình phóng `zoom` lần (hình nét, không làm mờ). */
export function SpriteCanvas({ rows, pal, w, h, zoom, className = "", label }: { rows: string[]; pal: ItemArt["palette"]; w: number; h: number; zoom: number; className?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c) return;
    c.clearRect(0, 0, cv.width, cv.height);
    try { paintFrame(c, rows, pal, zoom); } catch { /* như trên */ }
  });
  return <canvas ref={ref} width={w * zoom} height={h * zoom} className={className} aria-label={label} role={label ? "img" : undefined} style={{ imageRendering: "pixelated" }} />;
}

/** Khung "Như trong phòng" (vd. đầu ngủ xoay 90° trên gối), kèm mốc phòng nét đứt. */
export function RoomCanvas({ ed, zoom = 4, className = "" }: { ed: Editor; zoom?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { view, pal, showGuides, gridGuides } = ed;
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c || !view) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = false;
    c.setTransform(zoom, 0, 0, zoom, 0, 0);
    try { view.place(c, frameCanvas(shownFrame(ed), pal)); } catch { /* như trên */ }
    if (!showGuides) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.lineWidth = 2;
    c.setLineDash([4, 4]);
    view.guides.forEach((g, i) => {
      c.strokeStyle = GUIDE_COLORS[Math.max(0, gridGuides.findIndex((x) => x.label === g.label)) % GUIDE_COLORS.length] ?? GUIDE_COLORS[i];
      c.strokeRect((g.x - view.x) * zoom + 1, (g.y - view.y) * zoom + 1, g.w * zoom - 2, g.h * zoom - 2);
    });
    c.setLineDash([]);
  });
  if (!view) return null;
  return <canvas ref={ref} data-testid="room-preview" width={view.w * zoom} height={view.h * zoom} className={className} style={{ imageRendering: "pixelated" }} />;
}
