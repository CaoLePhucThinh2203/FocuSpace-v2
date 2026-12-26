import { SpriteCanvas } from "../pixel/canvases";
import { GUIDE_COLORS, type Editor, type Tool } from "../pixel/usePixelEditor";
import { CHECKER } from "../backgrounds";
import { STATE_LABELS } from "../useStudioCharacter";
import { IconBtn, Menu, menuItem } from "./Controls";
import type { Fit } from "./hooks";
import type { IconName } from "./icons";

/** Khối quanh lưới vẽ của Xưởng vẽ: công cụ, phóng to, trạng thái, khung hình, chú thích đường mốc. */

const TOOLS: [Tool, IconName, string, string][] = [["pen", "pen", "Bút", "B"], ["erase", "erase", "Tẩy", "E"], ["fill", "fill", "Đổ màu", "G"], ["pick", "pick", "Hút màu", "I"]];
/** Công cụ vẽ, bật / tắt và hoàn tác; `vertical` cho cột bên trái. */
export function Tools({ ed, vertical = false, guides = true }: { ed: Editor; vertical?: boolean; guides?: boolean }) {
  const sep = vertical ? "my-1 h-px w-full bg-line" : "mx-0.5 h-6 w-px shrink-0 bg-line";
  return (
    <div role="toolbar" aria-label="Công cụ vẽ" aria-orientation={vertical ? "vertical" : "horizontal"} className={`flex items-center ${vertical ? "flex-col gap-1" : "gap-0.5"}`}>
      {TOOLS.map(([t, icon, label, key]) => <IconBtn key={t} icon={icon} label={label} keyHint={key} active={ed.tool === t} onClick={() => ed.setTool(t)} />)}
      <span className={sep} />
      <IconBtn icon="mirror" label="Vẽ đối xứng" keyHint="M" active={ed.mirror} onClick={() => ed.setMirror((m) => !m)} />
      <IconBtn icon="onion" label="Lớp mờ khung trước" active={ed.onion} onClick={() => ed.setOnion((o) => !o)} />
      {guides && <IconBtn icon="guides" label="Đường mốc phòng" active={ed.showGuides} onClick={() => ed.setShowGuides((o) => !o)} />}
      <span className={sep} />
      <IconBtn icon="undo" label="Hoàn tác" keyHint="Ctrl+Z" disabled={!ed.canUndo} onClick={ed.undo} />
      <IconBtn icon="redo" label="Làm lại" keyHint="Ctrl+Y" disabled={!ed.canRedo} onClick={ed.redo} />
    </div>
  );
}

export function Zoom({ fit }: { fit: Fit }) {
  return (
    <div className="flex items-center gap-1" aria-label="Phóng to, thu nhỏ" role="group">
      <IconBtn icon="minus" label="Thu nhỏ" onClick={fit.zoomOut} />
      <span className="w-12 text-center font-digit text-xs text-muted">{fit.cell}px</span>
      <IconBtn icon="plus" label="Phóng to" onClick={fit.zoomIn} />
      <IconBtn icon="fit" label="Vừa khung" active={fit.isFit} onClick={fit.fit} />
    </div>
  );
}

/** Chọn trạng thái (Mắt mở, Chớp mắt, Ngủ). */
export function StatePicker({ ed }: { ed: Editor }) {
  if (ed.stateNames.length < 2) return null;
  return (
    <div role="group" aria-label="Trạng thái" className="flex border border-line">
      {ed.stateNames.map((n) => (
        <button key={n} type="button" aria-pressed={n === ed.stateName} onClick={() => ed.selectState(n)}
          className={`px-3 py-1.5 text-sm ${n === ed.stateName ? "bg-panel-2 text-amber" : "text-muted hover:text-ink"}`}>
          {STATE_LABELS[n as keyof typeof STATE_LABELS] ?? n}
        </button>
      ))}
    </div>
  );
}

/** Dải khung hình: hình thu nhỏ từng khung, thêm khung, menu chép / xoá / tốc độ. */
export function FrameStrip({ ed, up = false }: { ed: Editor; up?: boolean }) {
  const { st, fi, pal, entry } = ed;
  return (
    <div className="flex min-w-0 items-center gap-2" aria-label="Khung hình" role="group">
      <div className="flex min-w-0 gap-1 overflow-x-auto py-1">
        {st.frames.map((rows, i) => (
          <button key={i} type="button" aria-label={`Khung ${i + 1}`} aria-pressed={i === fi} onClick={() => ed.selectFrame(i)}
            className={`relative grid h-14 w-12 shrink-0 place-items-center border-2 ${i === fi ? "border-amber" : "border-line hover:border-muted"}`} style={{ background: CHECKER }}>
            <SpriteCanvas rows={rows} pal={pal} w={entry.width} h={entry.height} zoom={1} className="max-h-12 max-w-10" />
            <span className="absolute bottom-0 right-0.5 font-digit text-[10px] text-muted">{i + 1}</span>
          </button>
        ))}
      </div>
      <IconBtn icon="plus" label="Thêm khung (chép khung này)" onClick={ed.addFrame} />
      <Menu label="Tuỳ chọn khung hình" up={up}>
        {(close) => <>
          <button type="button" role="menuitem" className={menuItem} disabled={fi === 0} onClick={() => { ed.copyPrevFrame(); close(); }}>Chép khung trước sang khung này</button>
          <button type="button" role="menuitem" className={`${menuItem} text-danger`} disabled={st.frames.length < 2} onClick={() => { ed.deleteFrame(); close(); }}>Xoá khung {fi + 1}</button>
          <label className="flex items-center justify-between gap-2 px-3 py-2 text-muted">Mỗi khung
            <span className="flex items-center gap-1"><input type="number" min={0} className="w-14 border border-line bg-deep px-1 text-ink" value={st.ticks}
              onChange={(e) => ed.setTicks(+e.target.value)} /> × 0,1 giây</span></label>
        </>}
      </Menu>
    </div>
  );
}

/** Chú thích màu các đường mốc phòng trên lưới. */
export function GuideLegend({ ed }: { ed: Editor }) {
  if (!ed.gridGuides.length) return null;
  return (
    <ul aria-label="Đường mốc phòng" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {ed.gridGuides.map((g, i) => <li key={g.label}><span aria-hidden style={{ color: GUIDE_COLORS[i % GUIDE_COLORS.length] }}>▭ </span>{g.label}</li>)}
    </ul>
  );
}
