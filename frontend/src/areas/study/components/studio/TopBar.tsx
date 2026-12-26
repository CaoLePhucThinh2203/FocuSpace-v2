import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { SpriteCanvas } from "../pixel/canvases";
import type { Editor } from "../pixel/usePixelEditor";
import type { Studio, StudioActions } from "../useStudioCharacter";
import { Menu, menuItem } from "./Controls";

/** Thanh trên của Xưởng vẽ (tab 3 hình, phần lưu, hộp thoại code) và thông báo sau khi lưu. */

const shortLabel = (label: string) => label.split(/[(,]/)[0].trim();

/** Ba hình nhân vật thành tab, kèm hình thu nhỏ và dấu nháp. */
function PartTabs({ ed }: { ed: Editor }) {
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

/** Hộp thoại dán / chép code nhân vật. */
function CodeDialog({ code, setCode, errors, onImport, onClose }: { code: string; setCode: (v: string) => void; errors: string[]; onImport: () => void; onClose: () => void }) {
  /** Esc đóng hộp thoại; Tab, Shift+Tab chỉ đi vòng trong hộp thoại. */
  const onDialogKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
    if (e.key !== "Tab") return;
    const f = [...e.currentTarget.querySelectorAll<HTMLElement>("textarea, button:not(:disabled)")];
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="code-title" className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onKeyDown={onDialogKey} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="card grid w-full max-w-lg gap-3 p-5 text-sm" onSubmit={(e) => { e.preventDefault(); onImport(); }}>
        <h2 id="code-title" className="font-display text-lg font-bold">Code nhân vật</h2>
        <p className="text-muted">Dán code đã chép từ Xưởng vẽ (cả 3 hình và độ dài thân trên giường). Trang chỉ đọc dữ liệu, không chạy code.</p>
        <textarea aria-label="Nhập code nhân vật" className="field h-40 font-mono text-xs" value={code} spellCheck={false} autoFocus
          onChange={(e) => setCode(e.target.value)} placeholder={'export const character: CharacterSet = { "study": … };'} />
        {errors.length > 0 && <ul role="alert" className="list-disc pl-5 text-danger">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Đóng</button>
          <button className="btn btn-primary" disabled={!code.trim()}>Nhập code</button>
        </div>
      </form>
    </div>
  );
}

/** Trạng thái + Dùng cho phòng + Bỏ thay đổi + menu (Chép code, Nhập code, Về mặc định); mở hộp thoại nhập code. */
function SaveBar({ studio, act, compact = false }: { studio: Studio; act: StudioActions; compact?: boolean }) {
  const [dialog, setDialog] = useState<string | null>(null);   // nội dung ô code khi hộp thoại mở
  const wrap = useRef<HTMLDivElement>(null);
  /** Đóng hộp thoại, trả focus về nút ⋯ đã mở nó (mục menu đã bấm không còn trên trang). */
  const closeDialog = () => {
    setDialog(null);
    requestAnimationFrame(() => wrap.current?.querySelector<HTMLButtonElement>('button[aria-label="Thêm tuỳ chọn"]')?.focus());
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
      {dialog !== null && <CodeDialog code={dialog} setCode={setDialog} errors={studio.codeErrors} onImport={() => { if (act.importCode(dialog)) closeDialog(); }} onClose={closeDialog} />}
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
