import { useState, type ReactNode } from "react";
import type { ItemArt } from "../../../engine/data/types";
import { BACKGROUNDS } from "./backgrounds";
import { GridCanvas, RoomCanvas, SpriteCanvas, shownFrame } from "./pixel/canvases";
import { GUIDE_COLORS, isColor, usePixelEditor, type EditorOptions, type PixelEntry } from "./pixel/usePixelEditor";

export type { GridGuide, PixelEntry, RoomView } from "./pixel/usePixelEditor";

/**
 * Trình vẽ pixel bố cục cổ điển, dùng chung: /dev/pixel (vẽ đồ vật, chỉ bản dev) và /studio (Xưởng vẽ nhân vật, FR-PAGE-09).
 * Sửa dữ liệu ItemArt ô theo ô bằng đúng bảng màu và hàm giải mã của engine; trạng thái, bản nháp, hoàn tác ở usePixelEditor.
 * Phần lưu / xuất bên dưới do trang truyền vào qua `children`.
 */
export interface EditorCtx {
  entry: PixelEntry;
  art: ItemArt;          // bản đang vẽ (nháp nếu có, không thì entry.art)
  errors: string[];
  hasDraft: boolean;
  setArt(next: ItemArt): void;   // thay cả hình (hoàn tác được)
  resetDraft(): void;            // bỏ nháp, về entry.art
  artOf(key: string): ItemArt;   // bản đang vẽ của hình bất kỳ (nháp nếu có)
  setArtOf(key: string, next: ItemArt): void;
  resetAll(): void;              // bỏ nháp mọi hình
}
interface Props extends EditorOptions {
  pickerLabel?: string;
  stateLabels?: Record<string, string>;
  children: (ctx: EditorCtx) => ReactNode;
}

const CELLS = [8, 12, 16, 24, 32];
const RZ = 4;   // phóng to khung "Như trong phòng"

export function PixelEditor({ pickerLabel = "Hình", stateLabels = {}, children, ...opts }: Props) {
  const ed = usePixelEditor(opts);
  const [cell, setCell] = useState(24);
  const [bg, setBg] = useState(0);
  const [newColor, setNewColor] = useState("#c4895d");
  const { entries, entry, art, st, fi, pal, v, variants, ch, tool, stateNames, stateName, gridGuides, view, hover } = ed;
  const btn = (active: boolean) => `border px-3 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;
  const row = "flex flex-wrap items-center gap-2";
  const label = "w-28 text-muted";
  const curColor = pal[ch] ?? null;

  return (
    <>
      <section aria-label="Chọn hình" className="card grid gap-3 p-4 text-sm">
        {entries.length > 1 && <div className={row}><label htmlFor="px-type" className={label}>{pickerLabel}</label>
          <select id="px-type" className="border border-line bg-transparent px-2 py-1" value={entry.key}
            onChange={(e) => ed.selectEntry(e.target.value)}>
            {entries.map((x) => <option key={x.key} value={x.key}>{x.label}{ed.draftState(x.key) && ` · ${ed.draftState(x.key)}`}</option>)}
          </select></div>}
        <div className={row}><span className={label}>Trạng thái</span>
          {stateNames.map((n) => <button key={n} type="button" className={btn(n === stateName)} onClick={() => ed.selectState(n)}>{stateLabels[n] ?? n}</button>)}</div>
        <div className={row}><span className={label}>Khung</span>
          {st.frames.map((_, i) => <button key={i} type="button" className={btn(i === fi)} onClick={() => ed.selectFrame(i)}>{i + 1}</button>)}
          <button type="button" className={btn(false)} disabled={fi === 0} onClick={ed.copyPrevFrame}>Chép khung trước sang</button>
          <button type="button" className={btn(false)} onClick={ed.addFrame}>Thêm khung (chép khung này)</button>
          <button type="button" className={btn(false)} disabled={st.frames.length < 2} onClick={ed.deleteFrame}>Xoá khung</button>
          <label className="flex items-center gap-1 text-muted">Mỗi khung (× 0,1 giây)
            <input type="number" min={0} className="w-16 border border-line bg-transparent px-1" value={st.ticks}
              onChange={(e) => ed.setTicks(+e.target.value)} /></label></div>
        {variants.length > 1 && <div className={row}><span className={label}>Biến thể</span>
          {variants.map((x) => <button key={x || "goc"} type="button" className={btn(x === v)} onClick={() => ed.setVariant(x)}>{x ? `Biến thể ${x}` : "Gốc"}</button>)}</div>}
        {entry.note && <p className="text-muted">{entry.note}</p>}
        {ed.stale && <div data-testid="stale-draft" className={`${row} border border-amber p-2`}>
          <span>Bản nháp này vẽ từ hình cũ: hình gốc đã đổi sau khi bạn bắt đầu vẽ. Nét vẽ vẫn giữ nguyên; bỏ nháp để vẽ tiếp trên hình gốc mới.</span>
          <button type="button" className={btn(false)} onClick={ed.resetDraft}>Bỏ bản nháp này</button></div>}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <section aria-label="Lưới vẽ" className="card grid gap-3 p-4 text-sm">
          <div className={row}>
            <button type="button" className={btn(tool === "pen")} onClick={() => ed.setTool("pen")}>Bút (B)</button>
            <button type="button" className={btn(tool === "erase")} onClick={() => ed.setTool("erase")}>Tẩy (E)</button>
            <button type="button" className={btn(tool === "pick")} onClick={() => ed.setTool("pick")}>Hút màu (I)</button>
            <button type="button" className={btn(false)} onClick={ed.undo}>Hoàn tác</button>
            <button type="button" className={btn(ed.onion)} onClick={() => ed.setOnion((o) => !o)}>Lớp mờ khung trước</button>
            {opts.guides && <button type="button" className={btn(ed.showGuides)} onClick={() => ed.setShowGuides((o) => !o)}>Đường mốc phòng</button>}
            <span className="text-muted">Ô</span>
            {CELLS.map((z) => <button key={z} type="button" className={btn(cell === z)} onClick={() => setCell(z)}>{z}px</button>)}
          </div>
          <p className="text-muted">Chuột trái (hoặc chạm) để tô, kéo để vẽ liền; chuột phải xoá; Alt + bấm hút màu. Phím B bút, E tẩy, I hút màu, Ctrl+Z hoàn tác.</p>
          <div className="overflow-auto">
            <GridCanvas ed={ed} cell={cell} />
          </div>
          {gridGuides.length > 0 && <ul aria-label="Đường mốc phòng" className="flex flex-wrap gap-x-4 gap-y-1 text-muted">
            {gridGuides.map((g, i) => <li key={g.label}><span aria-hidden style={{ color: GUIDE_COLORS[i % GUIDE_COLORS.length] }}>▭ </span>{g.label}</li>)}
            <li>(nét đứt chỉ để căn hình, không có trong hình)</li>
          </ul>}
          <p className="text-muted" data-testid="hover">{hover ? `x ${hover[0]}, y ${hover[1]}` : " "}</p>
        </section>

        <aside className="grid content-start gap-6">
          <section aria-label="Bảng màu" className="card grid gap-3 p-4 text-sm">
            <h2 className="font-display font-bold">Bảng màu</h2>
            <div className="flex flex-wrap gap-1">
              {Object.keys(art.palette).map((k) => (
                <button key={k} type="button" aria-label={`Màu ${k}`} aria-pressed={k === ch} title={`${k}: ${pal[k] ?? "trong suốt"}`}
                  onClick={() => { ed.pickChar(k); ed.setTool("pen"); }}
                  className={`grid h-8 w-8 place-items-center border-2 text-xs ${k === ch ? "border-amber" : "border-line"}`}
                  style={{ background: pal[k] ?? BACKGROUNDS[0][1], color: "#fff", textShadow: "0 0 2px #000" }}>{k}</button>
              ))}
            </div>
            <div className={row}>
              <span>Đang chọn <b>{ch}</b>{v && art.variants?.[v]?.[ch] ? ` (biến thể ${v})` : ""}</span>
              {curColor && <>
                <input type="color" aria-label="Đổi màu đang chọn" value={curColor.slice(0, 7)} onChange={(e) => ed.setColor(e.target.value + curColor.slice(7))} />
                <input key={`${entry.key}${v}${ch}${curColor}`} aria-label="Mã màu đang chọn" className="w-24 border border-line bg-transparent px-1" defaultValue={curColor}
                  onBlur={(e) => ed.setColor(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") ed.setColor(e.currentTarget.value); }} />
              </>}
            </div>
            <div className={row}>
              <input type="color" aria-label="Màu mới" value={newColor.slice(0, 7)} onChange={(e) => setNewColor(e.target.value)} />
              <input aria-label="Mã màu mới" className="w-24 border border-line bg-transparent px-1" value={newColor} onChange={(e) => setNewColor(e.target.value)} />
              <button type="button" className={btn(false)} disabled={!isColor(newColor)} onClick={() => ed.addNewColor(newColor)}>Thêm màu</button>
            </div>
            <p className={ed.used > ed.maxColors ? "text-danger" : "text-muted"} data-testid="color-count">
              Số màu đang dùng: {ed.usedText} (tối đa {ed.maxColors})
            </p>
          </section>

          <section aria-label="Xem trước" className="card grid gap-3 p-4 text-sm">
            <h2 className="font-display font-bold">Xem trước</h2>
            <div className="flex items-end gap-4 p-3" style={{ background: BACKGROUNDS[bg][1] }}>
              <SpriteCanvas rows={shownFrame(ed)} pal={pal} w={entry.width} h={entry.height} zoom={1} />
              <SpriteCanvas rows={shownFrame(ed)} pal={pal} w={entry.width} h={entry.height} zoom={4} />
            </div>
            {view && <figure className="grid gap-1">
              <div className="p-3" style={{ background: BACKGROUNDS[bg][1] }}>
                <RoomCanvas ed={ed} zoom={RZ} />
              </div>
              <figcaption className="text-muted">Như trong phòng (đã xoay), kèm mốc phòng nét đứt</figcaption>
            </figure>}
            <div className="flex flex-wrap gap-1">
              {BACKGROUNDS.map(([n], i) => <button key={n} type="button" className={btn(bg === i)} onClick={() => setBg(i)}>{n}</button>)}
            </div>
            <button type="button" className={btn(ed.playing)} onClick={() => ed.setPlaying((p) => !p)}>{ed.playing ? "Đang chạy hoạt hoạ" : "Đang dừng (hiện khung đang sửa)"}</button>
          </section>
        </aside>
      </div>

      {children({ entry, art, errors: ed.errors, hasDraft: ed.hasDraft, setArt: ed.setArt, resetDraft: ed.resetDraft, artOf: ed.artOf, setArtOf: ed.setArtOf, resetAll: ed.resetAll })}
    </>
  );
}
