import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from "react";
import { RoomCanvas, SpriteCanvas, shownFrame } from "../pixel/canvases";
import { GUIDE_COLORS, isColor, type Editor, type Tool } from "../pixel/usePixelEditor";
import { BACKGROUNDS } from "../backgrounds";
import { BED_LENGTHS, STATE_LABELS, type BedLength, type useStudioCharacter } from "../useStudioCharacter";
import { fitCell } from "../../engine/pixelEdit";
import { Icon, type IconName } from "./icons";

/** Các khối giao diện của trang Xưởng vẽ (bố cục ba cột, PRD v6.20). */
export type Studio = ReturnType<typeof useStudioCharacter>;
export type StudioActions = ReturnType<Studio["actions"]>;

const CHECKER = BACKGROUNDS[0][1];
export const shortLabel = (label: string) => label.split(/[(,]/)[0].trim();

/** Cỡ ô lưới vẽ: tự vừa khung `box` (theo dõi đổi cỡ), hoặc cỡ người dùng chọn bằng −/+. */
export function useFitCell(box: RefObject<HTMLElement>, w: number, h: number) {
  const [avail, setAvail] = useState<[number, number]>([600, 600]);
  const [manual, setManual] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail([el.clientWidth - 2, el.clientHeight - 2]));
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  const fit = fitCell(w, h, avail[0], avail[1], 4, 40);
  const cell = manual ?? fit;
  return {
    cell, isFit: manual === null,
    zoomIn: () => setManual(Math.min(48, cell + 2)),
    zoomOut: () => setManual(Math.max(4, cell - 2)),
    fit: () => setManual(null),
  };
}
export type Fit = ReturnType<typeof useFitCell>;

/** Nút biểu tượng vuông; `label` là tên đọc được (kèm phím tắt ở `title`). */
export function IconBtn({ icon, label, keyHint, active, disabled, onClick, className = "" }: {
  icon: IconName; label: string; keyHint?: string; active?: boolean; disabled?: boolean; onClick: () => void; className?: string;
}) {
  return (
    <button type="button" aria-label={label} title={keyHint ? `${label} (${keyHint})` : label} aria-pressed={active} disabled={disabled} onClick={onClick}
      className={`grid h-9 w-9 shrink-0 place-items-center border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${active ? "border-amber bg-amber text-amber-ink" : "border-transparent text-ink hover:border-line hover:bg-panel-2"} ${className}`}>
      <Icon name={icon} />
    </button>
  );
}

/** Menu nhỏ bật ra từ một nút; bấm ra ngoài hoặc Esc thì đóng. */
export function Menu({ icon = "more", label, children, align = "right", up = false }: { icon?: IconName; label: string; children: (close: () => void) => ReactNode; align?: "left" | "right"; up?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <IconBtn icon={icon} label={label} active={open} onClick={() => setOpen((o) => !o)} />
      {open && (
        <div role="menu" className={`absolute z-50 grid min-w-56 gap-1 border border-line bg-panel p-2 text-sm shadow-[3px_3px_0_var(--color-shadow)] ${align === "right" ? "right-0" : "left-0"} ${up ? "bottom-full mb-2" : "top-full mt-2"}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
export const menuItem = "px-3 py-2 text-left hover:bg-panel-2 disabled:opacity-40 disabled:hover:bg-transparent";

/** Ba hình nhân vật thành tab, kèm hình thu nhỏ và dấu nháp. */
export function PartTabs({ ed }: { ed: Editor }) {
  return (
    <div role="tablist" aria-label="Hình nhân vật" className="flex min-w-0 gap-1 overflow-x-auto">
      {ed.entries.map((e) => {
        const on = e.key === ed.entry.key, a = ed.artOf(e.key), st = a.states[Object.keys(a.states)[0]], draft = ed.draftState(e.key);
        return (
          <button key={e.key} type="button" role="tab" aria-selected={on} onClick={() => ed.selectEntry(e.key)} title={e.label}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-2 py-1.5 text-sm ${on ? "border-amber text-ink" : "border-transparent text-muted hover:text-ink"}`}>
            <span className="grid h-8 w-8 place-items-center overflow-hidden bg-deep">
              <SpriteCanvas rows={st.frames[0]} pal={a.palette} w={e.width} h={e.height} zoom={1} className="max-h-8 max-w-8" />
            </span>
            <span className={`font-semibold ${on ? "" : "hidden sm:inline"}`}>{shortLabel(e.label)}</span>
            {draft && <span role="img" aria-label={`(${draft})`} title={`Có ${draft}`} className={`h-1.5 w-1.5 rounded-full ${draft === "nháp cũ" ? "bg-danger" : "bg-amber"}`} />}
          </button>
        );
      })}
    </div>
  );
}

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

/** Chú thích màu các đường mốc phòng trên lưới. */
export function GuideLegend({ ed }: { ed: Editor }) {
  if (!ed.gridGuides.length) return null;
  return (
    <ul aria-label="Đường mốc phòng" className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {ed.gridGuides.map((g, i) => <li key={g.label}><span aria-hidden style={{ color: GUIDE_COLORS[i % GUIDE_COLORS.length] }}>▭ </span>{g.label}</li>)}
    </ul>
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

/** Trạng thái + Dùng cho phòng + Bỏ thay đổi + menu (Chép code, Nhập code, Về mặc định); hộp thoại nhập code. */
export function SaveBar({ studio, act, compact = false }: { studio: Studio; act: StudioActions; compact?: boolean }) {
  const [dialog, setDialog] = useState<string | null>(null);   // nội dung ô code khi hộp thoại mở
  const wrap = useRef<HTMLDivElement>(null);
  /** Đóng hộp thoại, trả focus về nút ⋯ đã mở nó (mục menu đã bấm không còn trên trang). */
  const closeDialog = () => {
    setDialog(null);
    requestAnimationFrame(() => wrap.current?.querySelector<HTMLButtonElement>('button[aria-label="Thêm tuỳ chọn"]')?.focus());
  };
  /** Esc đóng hộp thoại; Tab, Shift+Tab chỉ đi vòng trong hộp thoại. */
  const onDialogKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.preventDefault(); closeDialog(); return; }
    if (e.key !== "Tab") return;
    const f = [...e.currentTarget.querySelectorAll<HTMLElement>("textarea, button:not(:disabled)")];
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const status = act.changed ? "Có thay đổi chưa đưa vào phòng" : act.usingDefault ? "Phòng đang dùng nhân vật mặc định" : "Phòng đang dùng nhân vật của bạn";
  return (
    <div ref={wrap} className="flex shrink-0 items-center gap-2">
      <span data-testid="room-head" className={`hidden items-center gap-1.5 text-xs md:flex ${act.changed ? "text-amber" : "text-muted"}`}>
        <span className={`h-2 w-2 rounded-full ${act.changed ? "bg-amber" : "bg-ok"}`} />{status}
      </span>
      {!compact && <button type="button" className="btn px-3 py-1.5" disabled={!act.changed} onClick={act.discard}>Bỏ thay đổi</button>}
      <button type="button" className="btn btn-primary px-3 py-1.5" disabled={act.errors.length > 0 || !act.changed} onClick={act.apply}>Dùng cho phòng của tôi</button>
      <Menu label="Thêm tuỳ chọn">
        {(close) => <>
          {compact && <button type="button" role="menuitem" className={menuItem} disabled={!act.changed} onClick={() => { act.discard(); close(); }}>Bỏ thay đổi</button>}
          <button type="button" role="menuitem" className={menuItem} disabled={act.errors.length > 0}
            onClick={() => { close(); void act.copyCode().then((c) => { if (c) setDialog(c); }); }}>Chép code nhân vật</button>
          <button type="button" role="menuitem" className={menuItem} onClick={() => { close(); setDialog(""); studio.setCodeErrors([]); }}>Nhập code nhân vật…</button>
          <button type="button" role="menuitem" className={menuItem} onClick={() => { act.toDefault(); close(); }}>Về nhân vật mặc định</button>
        </>}
      </Menu>
      {dialog !== null && (
        <div role="dialog" aria-modal="true" aria-labelledby="code-title" className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onKeyDown={onDialogKey} onClick={(e) => { if (e.target === e.currentTarget) closeDialog(); }}>
          <form className="card grid w-full max-w-lg gap-3 p-5 text-sm" onSubmit={(e) => { e.preventDefault(); if (act.importCode(dialog)) closeDialog(); }}>
            <h2 id="code-title" className="font-display text-lg font-bold">Code nhân vật</h2>
            <p className="text-muted">Dán code đã chép từ Xưởng vẽ (cả 3 hình và độ dài thân trên giường). Trang chỉ đọc dữ liệu, không chạy code.</p>
            <textarea aria-label="Nhập code nhân vật" className="field h-40 font-mono text-xs" value={dialog} spellCheck={false} autoFocus
              onChange={(e) => setDialog(e.target.value)} placeholder={'export const character: CharacterSet = { "study": … };'} />
            {studio.codeErrors.length > 0 && <ul role="alert" className="list-disc pl-5 text-danger">{studio.codeErrors.map((e) => <li key={e}>{e}</li>)}</ul>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn" onClick={closeDialog}>Đóng</button>
              <button className="btn btn-primary" disabled={!dialog.trim()}>Nhập code</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/** Thông báo sau thao tác lưu và lỗi hình (nếu có). */
export function Messages({ studio, act, ed }: { studio: Studio; act: StudioActions; ed: Editor }) {
  const { errors } = act;
  return <>
    {studio.msg && <p role="status" className="text-sm">{studio.msg.text}{studio.msg.room && <> <a className="underline hover:text-amber" href="/room">Mở Căn phòng</a></>}</p>}
    {errors.length > 0 && <ul role="alert" className="list-disc pl-5 text-sm text-danger">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    {ed.stale && <div data-testid="stale-draft" className="flex flex-wrap items-center gap-2 border border-amber p-2 text-sm">
      <span>Bản nháp này vẽ từ hình cũ: hình gốc đã đổi sau khi bạn bắt đầu vẽ.</span>
      <button type="button" className="btn px-3 py-1" onClick={ed.resetDraft}>Bỏ bản nháp này</button></div>}
  </>;
}


/** Màn rộng (từ 1024 px, mốc lg của Tailwind). */
export function useWide(query = "(min-width: 1024px)") {
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query), on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return wide;
}

/** Thanh trên cùng dính đầu trang: tab hình + phần lưu. */
export function TopBar({ ed, studio, act, compact }: { ed: Editor; studio: Studio; act: StudioActions; compact?: boolean }) {
  return (
    <div className="sticky top-14 z-40 border-b border-line bg-panel/95 backdrop-blur-[6px]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 px-4 py-1">
        <PartTabs ed={ed} />
        <SaveBar studio={studio} act={act} compact={compact} />
      </div>
    </div>
  );
}
