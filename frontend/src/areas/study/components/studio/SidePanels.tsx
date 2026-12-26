import { useState } from "react";
import { RoomCanvas, SpriteCanvas, shownFrame } from "../pixel/canvases";
import { isColor, type Editor } from "../pixel/usePixelEditor";
import { BACKGROUNDS, CHECKER } from "../backgrounds";
import { BED_LENGTHS, type BedLength, type Studio } from "../useStudioCharacter";
import { IconBtn } from "./Controls";

/** Cột bên phải của Xưởng vẽ: bảng màu, xem trước, độ dài thân trên giường. */

/** Bảng màu: ô màu không chữ, màu đang chọn to, sửa mã ngay, thêm màu. */
export function Palette({ ed }: { ed: Editor }) {
  const [newColor, setNewColor] = useState("#c4895d");
  const keys = Object.keys(ed.art.palette);
  const cur = ed.pal[ed.ch] ?? null;
  const swatches = keys.map((k) => (
    <button key={k} type="button" aria-label={`Màu ${k}`} aria-pressed={k === ed.ch} title={ed.pal[k] ?? "Trong suốt"} onClick={() => ed.pickChar(k)}
      className={`aspect-square w-full shrink-0 border-2 ${k === ed.ch ? "border-amber outline-1 outline-amber" : "border-deep hover:border-muted"}`}
      style={{ background: ed.pal[k] ?? CHECKER }} />
  ));
  return (
    <div className="grid gap-3 text-sm">
      <div className="flex items-center gap-3">
        <label className="relative h-12 w-12 shrink-0 border-2 border-amber" style={{ background: cur ?? CHECKER }} title="Đổi màu đang chọn">
          {cur && <input type="color" aria-label="Đổi màu đang chọn" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={cur.slice(0, 7)}
            onChange={(e) => ed.setColor(e.target.value + cur.slice(7))} />}
        </label>
        <div className="grid min-w-0 gap-1">
          {cur ? <input key={`${ed.entry.key}${ed.v}${ed.ch}${cur}`} aria-label="Mã màu đang chọn" className="w-28 border border-line bg-deep px-2 py-1 font-mono text-xs" defaultValue={cur}
            onBlur={(e) => ed.setColor(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") ed.setColor(e.currentTarget.value); }} />
            : <span className="text-muted">Trong suốt</span>}
          <span className={`text-xs ${ed.used > ed.maxColors ? "text-danger" : "text-muted"}`}>{ed.usedText} / {ed.maxColors} màu</span>
        </div>
      </div>
      <div className="grid grid-cols-8 gap-1" role="group" aria-label="Bảng màu">{swatches}</div>
      <div className="flex items-center gap-2">
        <input type="color" aria-label="Màu mới" className="h-8 w-8 shrink-0 cursor-pointer border border-line bg-transparent" value={newColor.slice(0, 7)} onChange={(e) => setNewColor(e.target.value)} />
        <input aria-label="Mã màu mới" className="w-24 border border-line bg-deep px-2 py-1 font-mono text-xs" value={newColor} onChange={(e) => setNewColor(e.target.value)} />
        <button type="button" className="btn px-3 py-1" disabled={!isColor(newColor)} onClick={() => ed.addNewColor(newColor)}>Thêm màu</button>
      </div>
    </div>
  );
}

/** Xem trước: hình chạy hoạt hoạ phóng to, cỡ thật, khung "Như trong phòng"; nền thử và chạy / dừng. */
export function Preview({ ed, maxH = 220 }: { ed: Editor; maxH?: number }) {
  const [bg, setBg] = useState(0);
  const { entry, pal } = ed;
  const z = Math.max(2, Math.min(5, Math.floor(maxH / entry.height)));
  const rows = shownFrame(ed);
  return (
    <div className="grid gap-3 text-sm">
      <div className="flex items-end justify-center gap-4 p-3" style={{ background: BACKGROUNDS[bg][1] }}>
        <SpriteCanvas rows={rows} pal={pal} w={entry.width} h={entry.height} zoom={z} label="Hình phóng to" />
        <SpriteCanvas rows={rows} pal={pal} w={entry.width} h={entry.height} zoom={1} label="Cỡ thật trong phòng" />
      </div>
      {ed.view && <figure className="grid gap-1">
        <div className="grid place-items-center p-3" style={{ background: BACKGROUNDS[bg][1] }}><RoomCanvas ed={ed} zoom={4} /></div>
        <figcaption className="text-xs text-muted">Như trong phòng (đã xoay), mốc phòng nét đứt</figcaption>
      </figure>}
      <div className="flex items-center gap-2">
        <IconBtn icon={ed.playing ? "pause" : "play"} label={ed.playing ? "Dừng hoạt hoạ" : "Chạy hoạt hoạ"} onClick={() => ed.setPlaying((p) => !p)} />
        <span className="flex-1 text-xs text-muted">{ed.playing ? "Đang chạy" : `Khung ${ed.fi + 1}`}</span>
        <div className="flex gap-1" role="group" aria-label="Nền thử">
          {BACKGROUNDS.map(([n, b], i) => <button key={n} type="button" aria-label={`Nền ${n}`} aria-pressed={bg === i} title={n} onClick={() => setBg(i)}
            className={`h-6 w-6 rounded-full border-2 ${bg === i ? "border-amber" : "border-line"}`} style={{ background: b }} />)}
        </div>
      </div>
    </div>
  );
}

/** Độ dài thân trên giường — chỉ khi đang vẽ hình Phòng ngủ. */
export function BedLengthPicker({ studio }: { studio: Studio }) {
  return (
    <div role="group" aria-label="Độ dài thân trên giường" className="grid gap-2 text-sm">
      <span className="text-muted">Độ dài thân dưới chăn</span>
      <div className="flex border border-line">
        {(Object.keys(BED_LENGTHS) as BedLength[]).map((l) => (
          <button key={l} type="button" aria-pressed={l === studio.len} onClick={() => studio.setLen(l)}
            className={`flex-1 px-3 py-1.5 ${l === studio.len ? "bg-panel-2 text-amber" : "text-muted hover:text-ink"}`}>{BED_LENGTHS[l].label}</button>
        ))}
      </div>
    </div>
  );
}
