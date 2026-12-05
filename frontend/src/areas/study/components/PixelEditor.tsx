import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ItemArt } from "../../../engine/data/types";
import { decodeFrame, frameIndex, parseColor, validateArt } from "../../../engine/core/pixelRenderer";
import { BACKGROUNDS } from "./backgrounds";
import { addColor, colorsUsed, setPixel } from "../engine/pixelEdit";

/**
 * Trình vẽ pixel dùng chung: /dev/pixel (vẽ đồ vật, chỉ bản dev) và /studio (Xưởng vẽ nhân vật, FR-PAGE-09).
 * Sửa dữ liệu ItemArt ô theo ô bằng đúng bảng màu và hàm giải mã của engine. Bản nháp lưu ở LocalStorage khoá `draftKey`;
 * phần lưu / xuất bên dưới do trang truyền vào qua `children`.
 */
export interface PixelEntry { key: string; label: string; art: ItemArt; width: number; height: number; note?: string }
export interface EditorCtx {
  entry: PixelEntry;
  art: ItemArt;          // bản đang vẽ (nháp nếu có, không thì entry.art)
  errors: string[];
  hasDraft: boolean;
  setArt(next: ItemArt): void;   // thay cả hình (hoàn tác được)
  resetDraft(): void;            // bỏ nháp, về entry.art
}
interface Props {
  entries: PixelEntry[];
  draftKey: string;
  pickerLabel?: string;
  stateLabels?: Record<string, string>;
  validate?: (art: ItemArt, entry: PixelEntry) => string[];
  children: (ctx: EditorCtx) => ReactNode;
}

const CELLS = [8, 12, 16, 24, 32];
const MAX_COLORS = 16;   // docs/ART-STYLE.md mục 1
type Tool = "pen" | "erase" | "pick";
type Drafts = Record<string, ItemArt>;

function loadDrafts(key: string): Drafts {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as Drafts; } catch { return {}; }
}
const isColor = (s: string) => { try { parseColor(s); return true; } catch { return false; } };

/** Vẽ một khung lên canvas, mỗi pixel thành ô `cell`×`cell`. */
function paintFrame(c: CanvasRenderingContext2D, rows: string[], pal: ItemArt["palette"], cell: number, alpha = 1) {
  const img = decodeFrame(rows, pal);
  const tmp = document.createElement("canvas");
  tmp.width = img.width; tmp.height = img.height;
  tmp.getContext("2d")!.putImageData(new ImageData(img.data, img.width, img.height), 0, 0);
  c.imageSmoothingEnabled = false;
  c.globalAlpha = alpha;
  c.drawImage(tmp, 0, 0, img.width * cell, img.height * cell);
  c.globalAlpha = 1;
}

export function PixelEditor({ entries, draftKey, pickerLabel = "Hình", stateLabels = {}, validate, children }: Props) {
  const [key, setKey] = useState(entries[0].key);
  const [stateSel, setStateSel] = useState("");
  const [frameSel, setFrameSel] = useState(0);
  const [variant, setVariant] = useState("");
  const [ch, setCh] = useState("a");
  const [tool, setTool] = useState<Tool>("pen");
  const [cell, setCell] = useState(24);
  const [onion, setOnion] = useState(true);
  const [bg, setBg] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [drafts, setDrafts] = useState<Drafts>(() => loadDrafts(draftKey));
  const [newColor, setNewColor] = useState("#c4895d");
  const undo = useRef<{ key: string; art: ItemArt | undefined }[]>([]);
  const grid = useRef<HTMLCanvasElement>(null);
  const prev1 = useRef<HTMLCanvasElement>(null);
  const prev4 = useRef<HTMLCanvasElement>(null);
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
  const errors = useMemo(() => (validate ? validate(art, entry) : validateArt(art, entry)), [art, entry, validate]);

  useEffect(() => {
    if (Object.keys(drafts).length) localStorage.setItem(draftKey, JSON.stringify(drafts));
    else localStorage.removeItem(draftKey);
  }, [drafts, draftKey]);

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
            {entries.map((x) => <option key={x.key} value={x.key}>{x.label}{drafts[x.key] ? " · nháp" : ""}</option>)}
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
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <section aria-label="Lưới vẽ" className="card grid gap-3 p-4 text-sm">
          <div className={row}>
            <button type="button" className={btn(tool === "pen")} onClick={() => setTool("pen")}>Bút (B)</button>
            <button type="button" className={btn(tool === "erase")} onClick={() => setTool("erase")}>Tẩy (E)</button>
            <button type="button" className={btn(tool === "pick")} onClick={() => setTool("pick")}>Hút màu (I)</button>
            <button type="button" className={btn(false)} onClick={doUndo}>Hoàn tác</button>
            <button type="button" className={btn(onion)} onClick={() => setOnion((o) => !o)}>Lớp mờ khung trước</button>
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
            <p className={used > MAX_COLORS ? "text-danger" : "text-muted"} data-testid="color-count">
              Số màu đang dùng: {variants.length > 1 ? variants.map((x) => `${x ? `biến thể ${x}` : "gốc"} ${colorsUsed(art, x)}`).join(" · ") : used} (tối đa {MAX_COLORS})
            </p>
          </section>

          <section aria-label="Xem trước" className="card grid gap-3 p-4 text-sm">
            <h2 className="font-display font-bold">Xem trước</h2>
            <div className="flex items-end gap-4 p-3" style={{ background: BACKGROUNDS[bg][1] }}>
              <canvas ref={prev1} width={entry.width} height={entry.height} style={{ imageRendering: "pixelated" }} />
              <canvas ref={prev4} width={entry.width * 4} height={entry.height * 4} style={{ imageRendering: "pixelated" }} />
            </div>
            <div className="flex flex-wrap gap-1">
              {BACKGROUNDS.map(([n], i) => <button key={n} type="button" className={btn(bg === i)} onClick={() => setBg(i)}>{n}</button>)}
            </div>
            <button type="button" className={btn(playing)} onClick={() => setPlaying((p) => !p)}>{playing ? "Đang chạy hoạt hoạ" : "Đang dừng (hiện khung đang sửa)"}</button>
          </section>
        </aside>
      </div>

      {children({ entry, art, errors, hasDraft: !!drafts[entry.key], setArt: (a) => commit(a), resetDraft })}
    </>
  );
}
