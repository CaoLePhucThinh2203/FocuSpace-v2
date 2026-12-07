import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ItemArt } from "../../../engine/data/types";
import { decodeFrame, frameIndex, parseColor, validateArt } from "../../../engine/core/pixelRenderer";
import { BACKGROUNDS } from "./backgrounds";
import { addColor, artStamp, colorsUsed, isStaleDraft, setPixel } from "../engine/pixelEdit";

/**
 * Trình vẽ pixel dùng chung: /dev/pixel (vẽ đồ vật, chỉ bản dev) và /studio (Xưởng vẽ nhân vật, FR-PAGE-09).
 * Sửa dữ liệu ItemArt ô theo ô bằng đúng bảng màu và hàm giải mã của engine. Bản nháp lưu ở LocalStorage khoá `draftKey`;
 * kèm dấu hình gốc ở khoá `<draftKey>.base` để báo khi nháp vẽ từ hình gốc đã đổi (không tự xoá nháp).
 * Phần lưu / xuất bên dưới do trang truyền vào qua `children`.
 */
export interface PixelEntry { key: string; label: string; art: ItemArt; width: number; height: number; note?: string }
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
/** Đường mốc nét đứt trên lưới vẽ (ô lưới), chỉ để căn hình, không xuất ra. */
export interface GridGuide { label: string; x: number; y: number; w: number; h: number }
/**
 * Khung "Như trong phòng": vùng phòng (x, y, w, h, pixel logic) quanh hình; `place` vẽ hình lên đúng chỗ (đã dời gốc về góc vùng,
 * vd. xoay 90° cho đầu ngủ); `guides` là mốc phòng (toạ độ phòng) vẽ nét đứt, cùng màu với mốc trên lưới.
 */
export interface RoomView { x: number; y: number; w: number; h: number; guides: GridGuide[]; place(c: CanvasRenderingContext2D, sprite: HTMLCanvasElement): void }
interface Props {
  entries: PixelEntry[];
  draftKey: string;
  pickerLabel?: string;
  stateLabels?: Record<string, string>;
  validate?: (art: ItemArt, entry: PixelEntry) => string[];
  maxColors?: number;
  guides?: (entry: PixelEntry) => GridGuide[];
  roomView?: (entry: PixelEntry) => RoomView | null;
  children: (ctx: EditorCtx) => ReactNode;
}

const CELLS = [8, 12, 16, 24, 32];
const GUIDE_COLORS = ["#5ec8ff", "#ff7ab8", "#b6f06a", "#ffd25e"];
type Tool = "pen" | "erase" | "pick";
type Drafts = Record<string, ItemArt>;
type Bases = Record<string, string>;   // mã hình → dấu hình gốc lúc bắt đầu nháp (artStamp)

function loadJson<T>(key: string): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as T; } catch { return {} as T; }
}
const isColor = (s: string) => { try { parseColor(s); return true; } catch { return false; } };

/** Một khung hình thành canvas cỡ thật (1 pixel logic = 1 pixel). */
function frameCanvas(rows: string[], pal: ItemArt["palette"]): HTMLCanvasElement {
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

export function PixelEditor({ entries, draftKey, pickerLabel = "Hình", stateLabels = {}, validate, maxColors = 16 /* docs/ART-STYLE.md mục 1 */, guides, roomView, children }: Props) {
  const [key, setKey] = useState(entries[0].key);
  const [stateSel, setStateSel] = useState("");
  const [frameSel, setFrameSel] = useState(0);
  const [variant, setVariant] = useState("");
  const [ch, setCh] = useState("a");
  const [tool, setTool] = useState<Tool>("pen");
  const [cell, setCell] = useState(24);
  const [onion, setOnion] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [bg, setBg] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [drafts, setDrafts] = useState<Drafts>(() => loadJson<Drafts>(draftKey));
  const [bases, setBases] = useState<Bases>(() => loadJson<Bases>(`${draftKey}.base`));
  const [newColor, setNewColor] = useState("#c4895d");
  const undo = useRef<{ key: string; art: ItemArt | undefined }[]>([]);
  const grid = useRef<HTMLCanvasElement>(null);
  const prev1 = useRef<HTMLCanvasElement>(null);
  const prev4 = useRef<HTMLCanvasElement>(null);
  const prevRoom = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<string | null>(null);   // ký tự đang tô trong một lần kéo chuột

  const entry = entries.find((e) => e.key === key) ?? entries[0];
  const art = drafts[entry.key] ?? entry.art;
  const stateNames = Object.keys(art.states);
  const stateName = art.states[stateSel] ? stateSel : stateNames[0];
  const st = art.states[stateName];
  const fi = Math.min(frameSel, st.frames.length - 1);
  const variants = ["", ...Object.keys(art.variants ?? {})];
  const v = variants.includes(variant) ? variant : "";
  const pal = useMemo(() => ({ ...art.palette, ...art.variants?.[v] }), [art, v]);
  const stale = !!drafts[entry.key] && isStaleDraft(bases[entry.key], entry.art);
  const errors = useMemo(() => (validate ? validate(art, entry) : validateArt(art, entry)), [art, entry, validate]);

  useEffect(() => {
    if (Object.keys(drafts).length) localStorage.setItem(draftKey, JSON.stringify(drafts));
    else localStorage.removeItem(draftKey);
    const kept = Object.fromEntries(Object.entries(bases).filter(([k]) => drafts[k]));
    if (Object.keys(kept).length) localStorage.setItem(`${draftKey}.base`, JSON.stringify(kept));
    else localStorage.removeItem(`${draftKey}.base`);
  }, [drafts, bases, draftKey]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 100);
    return () => window.clearInterval(id);
  }, [playing]);

  function snapshot() {
    undo.current.push({ key: entry.key, art: drafts[entry.key] });
    if (undo.current.length > 100) undo.current.shift();
  }
  /** Ghi bản mới của hình đang sửa; `snap` = lưu bản cũ để hoàn tác. */
  function commit(next: ItemArt, snap = true) {
    if (snap) snapshot();
    markBase(entry.key);
    setDrafts((d) => ({ ...d, [entry.key]: next }));
  }
  function withFrames(frames: string[][], extra: Partial<ItemArt["states"][string]> = {}): ItemArt {
    return { ...art, states: { ...art.states, [stateName]: { ...st, ...extra, frames } } };
  }
  function doUndo() {
    const u = undo.current.pop();
    if (!u) return;
    setDrafts((d) => { const n = { ...d }; if (u.art) n[u.key] = u.art; else delete n[u.key]; return n; });
    setKey(u.key);
  }
  function resetDraft() {
    snapshot();
    setDrafts((d) => { const n = { ...d }; delete n[entry.key]; return n; });
  }
  /** Bắt đầu nháp mới cho hình `k` thì ghi dấu hình gốc hiện tại. */
  function markBase(k: string) {
    if (drafts[k]) return;
    const base = artStamp(entries.find((e) => e.key === k)!.art);
    setBases((b) => ({ ...b, [k]: base }));
  }
  function setArtOf(k: string, next: ItemArt) {
    undo.current.push({ key: k, art: drafts[k] });
    markBase(k);
    setDrafts((d) => ({ ...d, [k]: next }));
  }
  function resetAll() {
    undo.current.length = 0;
    setDrafts({});
  }
  const artOf = (k: string) => drafts[k] ?? entries.find((e) => e.key === k)!.art;
  const gridGuides = guides && showGuides ? guides(entry) : [];
  const view = roomView?.(entry) ?? null;
  const RZ = 4;   // phóng to khung "Như trong phòng"
  const guideColor = (label: string, i: number) => GUIDE_COLORS[Math.max(0, gridGuides.findIndex((g) => g.label === label)) % GUIDE_COLORS.length] ?? GUIDE_COLORS[i];

  // Phím tắt: B bút, E tẩy, I hút màu, Ctrl+Z hoàn tác (bỏ qua khi đang gõ trong ô nhập)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "b") setTool("pen"); else if (k === "e") setTool("erase"); else if (k === "i") setTool("pick");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Lưới vẽ: nền caro, lớp mờ khung trước, khung hiện tại, đường lưới
  useEffect(() => {
    const cv = grid.current;
    if (!cv) return;
    const c = cv.getContext("2d")!;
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
    c.lineWidth = 2;
    c.setLineDash([Math.max(3, cell / 4), Math.max(3, cell / 4)]);
    gridGuides.forEach((g, i) => { c.strokeStyle = GUIDE_COLORS[i % GUIDE_COLORS.length]; c.strokeRect(g.x * cell + 1, g.y * cell + 1, g.w * cell - 2, g.h * cell - 2); });
    c.setLineDash([]);
    c.lineWidth = 1;
    if (hover) { c.strokeStyle = "#f2d58a"; c.strokeRect(hover[0] * cell + 0.5, hover[1] * cell + 0.5, cell - 1, cell - 1); }
  });

  // Xem trước 1× và 4×, chạy theo nhịp như engine
  useEffect(() => {
    for (const [ref, z] of [[prev1, 1], [prev4, 4]] as const) {
      const cv = ref.current;
      if (!cv) continue;
      const c = cv.getContext("2d")!;
      c.clearRect(0, 0, cv.width, cv.height);
      try { paintFrame(c, st.frames[playing ? frameIndex(st, tick) : fi], pal, z); } catch { /* như trên */ }
    }
    const cv = prevRoom.current;
    if (!cv || !view) return;
    const c = cv.getContext("2d")!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = false;
    c.setTransform(RZ, 0, 0, RZ, 0, 0);
    try { view.place(c, frameCanvas(st.frames[playing ? frameIndex(st, tick) : fi], pal)); } catch { /* như trên */ }
    if (showGuides) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.lineWidth = 2;
      c.setLineDash([4, 4]);
      view.guides.forEach((g, i) => {
        c.strokeStyle = guideColor(g.label, i);
        c.strokeRect((g.x - view.x) * RZ + 1, (g.y - view.y) * RZ + 1, g.w * RZ - 2, g.h * RZ - 2);
      });
      c.setLineDash([]);
    }
  });

  function cellAt(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const r = e.currentTarget.getBoundingClientRect();
    return [Math.floor((e.clientX - r.left) / cell), Math.floor((e.clientY - r.top) / cell)];
  }
  function paintAt(x: number, y: number, c: string) {
    const rows = setPixel(st.frames[fi], x, y, c);
    if (rows === st.frames[fi]) return;
    const frames = st.frames.slice(); frames[fi] = rows;
    commit(withFrames(frames), false);
  }
  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const [x, y] = cellAt(e);
    if (x < 0 || y < 0 || x >= entry.width || y >= entry.height) return;
    if (tool === "pick" || e.altKey) { setCh(st.frames[fi][y][x]); setTool("pen"); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    snapshot();
    stroke.current = e.button === 2 || tool === "erase" ? "." : ch;
    paintAt(x, y, stroke.current);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const [x, y] = cellAt(e);
    setHover(x >= 0 && y >= 0 && x < entry.width && y < entry.height ? [x, y] : null);
    if (stroke.current) paintAt(x, y, stroke.current);
  }

  function setColor(c: string) {
    if (!isColor(c) || ch === ".") return;
    if (v) commit({ ...art, variants: { ...art.variants, [v]: { ...art.variants![v], [ch]: c } } });
    else commit({ ...art, palette: { ...art.palette, [ch]: c } });
  }
  function onAddColor() {
    if (!isColor(newColor)) return;
    const r = addColor(art, newColor);
    commit(r.art); setCh(r.ch); setTool("pen");
  }

  const btn = (active: boolean) => `border px-3 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;
  const row = "flex flex-wrap items-center gap-2";
  const label = "w-28 text-muted";
  const curColor = pal[ch] ?? null;
  const used = colorsUsed(art, v);

  return (
    <>
      <section aria-label="Chọn hình" className="card grid gap-3 p-4 text-sm">
        {entries.length > 1 && <div className={row}><label htmlFor="px-type" className={label}>{pickerLabel}</label>
          <select id="px-type" className="border border-line bg-transparent px-2 py-1" value={entry.key}
            onChange={(e) => { setKey(e.target.value); setStateSel(""); setFrameSel(0); setVariant(""); }}>
            {entries.map((x) => <option key={x.key} value={x.key}>{x.label}{drafts[x.key] ? (isStaleDraft(bases[x.key], x.art) ? " · nháp cũ" : " · nháp") : ""}</option>)}
          </select></div>}
        <div className={row}><span className={label}>Trạng thái</span>
          {stateNames.map((n) => <button key={n} type="button" className={btn(n === stateName)} onClick={() => { setStateSel(n); setFrameSel(0); }}>{stateLabels[n] ?? n}</button>)}</div>
        <div className={row}><span className={label}>Khung</span>
          {st.frames.map((_, i) => <button key={i} type="button" className={btn(i === fi)} onClick={() => { setFrameSel(i); setPlaying(false); }}>{i + 1}</button>)}
          <button type="button" className={btn(false)} disabled={fi === 0} onClick={() => { const f = st.frames.slice(); f[fi] = f[fi - 1]; commit(withFrames(f)); }}>Chép khung trước sang</button>
          <button type="button" className={btn(false)} onClick={() => { const f = st.frames.slice(); f.splice(fi + 1, 0, f[fi]); commit(withFrames(f)); setFrameSel(fi + 1); }}>Thêm khung (chép khung này)</button>
          <button type="button" className={btn(false)} disabled={st.frames.length < 2} onClick={() => { const f = st.frames.filter((_, i) => i !== fi); commit(withFrames(f)); setFrameSel(Math.max(0, fi - 1)); }}>Xoá khung</button>
          <label className="flex items-center gap-1 text-muted">Mỗi khung (× 0,1 giây)
            <input type="number" min={0} className="w-16 border border-line bg-transparent px-1" value={st.ticks}
              onChange={(e) => { const n = Math.max(0, Math.round(+e.target.value)); commit(withFrames(st.frames, { ticks: n })); }} /></label></div>
        {variants.length > 1 && <div className={row}><span className={label}>Biến thể</span>
          {variants.map((x) => <button key={x || "goc"} type="button" className={btn(x === v)} onClick={() => setVariant(x)}>{x ? `Biến thể ${x}` : "Gốc"}</button>)}</div>}
        {entry.note && <p className="text-muted">{entry.note}</p>}
        {stale && <div data-testid="stale-draft" className={`${row} border border-amber p-2`}>
          <span>Bản nháp này vẽ từ hình cũ: hình gốc đã đổi sau khi bạn bắt đầu vẽ. Nét vẽ vẫn giữ nguyên; bỏ nháp để vẽ tiếp trên hình gốc mới.</span>
          <button type="button" className={btn(false)} onClick={resetDraft}>Bỏ bản nháp này</button></div>}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <section aria-label="Lưới vẽ" className="card grid gap-3 p-4 text-sm">
          <div className={row}>
            <button type="button" className={btn(tool === "pen")} onClick={() => setTool("pen")}>Bút (B)</button>
            <button type="button" className={btn(tool === "erase")} onClick={() => setTool("erase")}>Tẩy (E)</button>
            <button type="button" className={btn(tool === "pick")} onClick={() => setTool("pick")}>Hút màu (I)</button>
            <button type="button" className={btn(false)} onClick={doUndo}>Hoàn tác</button>
            <button type="button" className={btn(onion)} onClick={() => setOnion((o) => !o)}>Lớp mờ khung trước</button>
            {guides && <button type="button" className={btn(showGuides)} onClick={() => setShowGuides((o) => !o)}>Đường mốc phòng</button>}
            <span className="text-muted">Ô</span>
            {CELLS.map((z) => <button key={z} type="button" className={btn(cell === z)} onClick={() => setCell(z)}>{z}px</button>)}
          </div>
          <p className="text-muted">Chuột trái (hoặc chạm) để tô, kéo để vẽ liền; chuột phải xoá; Alt + bấm hút màu. Phím B bút, E tẩy, I hút màu, Ctrl+Z hoàn tác.</p>
          <div className="overflow-auto">
            <canvas ref={grid} data-testid="grid" width={entry.width * cell} height={entry.height * cell}
              className="cursor-crosshair touch-none" onPointerDown={onDown} onPointerMove={onMove}
              onPointerUp={() => { stroke.current = null; }} onPointerCancel={() => { stroke.current = null; }}
              onPointerLeave={() => setHover(null)} onContextMenu={(e) => e.preventDefault()} />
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
                  onClick={() => { setCh(k); setTool("pen"); }}
                  className={`grid h-8 w-8 place-items-center border-2 text-xs ${k === ch ? "border-amber" : "border-line"}`}
                  style={{ background: pal[k] ?? BACKGROUNDS[0][1], color: "#fff", textShadow: "0 0 2px #000" }}>{k}</button>
              ))}
            </div>
            <div className={row}>
              <span>Đang chọn <b>{ch}</b>{v && art.variants?.[v]?.[ch] ? ` (biến thể ${v})` : ""}</span>
              {curColor && <>
                <input type="color" aria-label="Đổi màu đang chọn" value={curColor.slice(0, 7)} onChange={(e) => setColor(e.target.value + curColor.slice(7))} />
                <input key={`${entry.key}${v}${ch}${curColor}`} aria-label="Mã màu đang chọn" className="w-24 border border-line bg-transparent px-1" defaultValue={curColor}
                  onBlur={(e) => setColor(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setColor(e.currentTarget.value); }} />
              </>}
            </div>
            <div className={row}>
              <input type="color" aria-label="Màu mới" value={newColor.slice(0, 7)} onChange={(e) => setNewColor(e.target.value)} />
              <input aria-label="Mã màu mới" className="w-24 border border-line bg-transparent px-1" value={newColor} onChange={(e) => setNewColor(e.target.value)} />
              <button type="button" className={btn(false)} disabled={!isColor(newColor)} onClick={onAddColor}>Thêm màu</button>
            </div>
            <p className={used > maxColors ? "text-danger" : "text-muted"} data-testid="color-count">
              Số màu đang dùng: {variants.length > 1 ? variants.map((x) => `${x ? `biến thể ${x}` : "gốc"} ${colorsUsed(art, x)}`).join(" · ") : used} (tối đa {maxColors})
            </p>
          </section>

          <section aria-label="Xem trước" className="card grid gap-3 p-4 text-sm">
            <h2 className="font-display font-bold">Xem trước</h2>
            <div className="flex items-end gap-4 p-3" style={{ background: BACKGROUNDS[bg][1] }}>
              <canvas ref={prev1} width={entry.width} height={entry.height} style={{ imageRendering: "pixelated" }} />
              <canvas ref={prev4} width={entry.width * 4} height={entry.height * 4} style={{ imageRendering: "pixelated" }} />
            </div>
            {view && <figure className="grid gap-1">
              <div className="p-3" style={{ background: BACKGROUNDS[bg][1] }}>
                <canvas ref={prevRoom} data-testid="room-preview" width={view.w * RZ} height={view.h * RZ} style={{ imageRendering: "pixelated" }} />
              </div>
              <figcaption className="text-muted">Như trong phòng (đã xoay), kèm mốc phòng nét đứt</figcaption>
            </figure>}
            <div className="flex flex-wrap gap-1">
              {BACKGROUNDS.map(([n], i) => <button key={n} type="button" className={btn(bg === i)} onClick={() => setBg(i)}>{n}</button>)}
            </div>
            <button type="button" className={btn(playing)} onClick={() => setPlaying((p) => !p)}>{playing ? "Đang chạy hoạt hoạ" : "Đang dừng (hiện khung đang sửa)"}</button>
          </section>
        </aside>
      </div>

      {children({ entry, art, errors, hasDraft: !!drafts[entry.key], setArt: (a) => commit(a), resetDraft, artOf, setArtOf, resetAll })}
    </>
  );
}
