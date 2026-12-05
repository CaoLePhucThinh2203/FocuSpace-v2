import { useEffect, useMemo, useRef, useState } from "react";
import { ITEM_TYPES } from "@focuspace/shared";
import { useTitle } from "../lib/useTitle";
import { ITEM_ART } from "../engine/data/items";
import type { ItemArt } from "../engine/data/types";
import { decodeFrame, frameIndex, parseColor, validateArt } from "../engine/core/pixelRenderer";
import { BACKGROUNDS } from "./backgrounds";
import { addColor, colorsUsed, setPixel, toSource } from "./pixelEdit";

/**
 * /dev/pixel — chỉ có ở bản dev (import.meta.env.DEV). Vẽ / sửa hình đồ vật (ItemArt) ô theo ô bằng đúng bảng màu và
 * hàm giải mã của engine, rồi chép file TS dán đè vào engine/data/items/<mã>.ts (docs/ART-UPGRADE.md).
 * Bản nháp lưu ở LocalStorage khóa "focuspace.dev.pixel"; không ghi thẳng vào file.
 */
const DRAFT_KEY = "focuspace.dev.pixel";
const CELLS = [8, 12, 16, 24, 32];
const MAX_COLORS = 16;   // docs/ART-STYLE.md mục 1
const FX_NOTE: Record<string, string> = {
  tv: "nhiễu sóng trên màn hình", clock: "chữ số Pomodoro", fan: "cánh quạt quay", vinyl: "chấm sáng và cần đĩa",
};
type Tool = "pen" | "erase" | "pick";
type Drafts = Record<string, ItemArt>;

function loadDrafts(): Drafts {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as Drafts; } catch { return {}; }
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

export default function PixelEditorPage() {
  useTitle("Vẽ đồ vật (dev) — FocuSpace", "Trang dev: vẽ và sửa hình đồ vật theo từng pixel.");
  const [type, setType] = useState("cat");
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
  const [drafts, setDrafts] = useState<Drafts>(loadDrafts);
  const [newColor, setNewColor] = useState("#c4895d");
  const [msg, setMsg] = useState("");
  const undo = useRef<{ type: string; art: ItemArt }[]>([]);
  const grid = useRef<HTMLCanvasElement>(null);
  const prev1 = useRef<HTMLCanvasElement>(null);
  const prev4 = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<string | null>(null);   // ký tự đang tô trong một lần kéo chuột

  const spec = ITEM_TYPES.find((t) => t.code === type)!;
  const art = drafts[type] ?? ITEM_ART[type];
  const stateNames = Object.keys(art.states);
  const stateName = art.states[stateSel] ? stateSel : stateNames[0];
  const st = art.states[stateName];
  const fi = Math.min(frameSel, st.frames.length - 1);
  const variants = ["", ...Object.keys(art.variants ?? {})];
  const v = variants.includes(variant) ? variant : "";
  const pal = useMemo(() => ({ ...art.palette, ...art.variants?.[v] }), [art, v]);
  const errors = useMemo(() => validateArt(art, { width: spec.width, height: spec.height }), [art, spec]);
  const source = useMemo(() => toSource(art), [art]);

  useEffect(() => {
    if (Object.keys(drafts).length) localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
    else localStorage.removeItem(DRAFT_KEY);
  }, [drafts]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 100);
    return () => window.clearInterval(id);
  }, [playing]);

  /** Ghi bản mới của đồ đang sửa; `snapshot` = lưu bản cũ để hoàn tác. */
  function commit(next: ItemArt, snapshot = true) {
    if (snapshot) { undo.current.push({ type, art }); if (undo.current.length > 100) undo.current.shift(); }
    setDrafts((d) => ({ ...d, [type]: next }));
  }
  function withFrames(frames: string[][], extra: Partial<ItemArt["states"][string]> = {}): ItemArt {
    return { ...art, states: { ...art.states, [stateName]: { ...st, ...extra, frames } } };
  }
  function doUndo() {
    const u = undo.current.pop();
    if (!u) return;
    setDrafts((d) => ({ ...d, [u.type]: u.art }));
    setType(u.type);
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
    for (let y = 0; y < spec.height; y++) for (let x = 0; x < spec.width; x++) {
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
    for (let x = 0; x <= spec.width; x++) { c.moveTo(x * cell + 0.5, 0); c.lineTo(x * cell + 0.5, spec.height * cell); }
    for (let y = 0; y <= spec.height; y++) { c.moveTo(0, y * cell + 0.5); c.lineTo(spec.width * cell, y * cell + 0.5); }
    c.stroke();
    if (hover) { c.strokeStyle = "#f2d58a"; c.strokeRect(hover[0] * cell + 0.5, hover[1] * cell + 0.5, cell - 1, cell - 1); }
  });

  // Xem trước 1× và 4×, chạy theo ticks như engine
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
    if (x < 0 || y < 0 || x >= spec.width || y >= spec.height) return;
    if (tool === "pick" || e.altKey) { setCh(st.frames[fi][y][x]); setTool("pen"); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    undo.current.push({ type, art });
    stroke.current = e.button === 2 || tool === "erase" ? "." : ch;
    paintAt(x, y, stroke.current);
  }
  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const [x, y] = cellAt(e);
    setHover(x >= 0 && y >= 0 && x < spec.width && y < spec.height ? [x, y] : null);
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
  async function copySource() {
    try { await navigator.clipboard.writeText(source); setMsg(`Đã chép. Dán đè vào frontend/src/engine/data/items/${type}.ts`); }
    catch { setMsg("Trình duyệt chặn chép tự động: bôi đen ô bên dưới rồi Ctrl+C."); }
  }
  function resetDraft() {
    undo.current.push({ type, art });
    setDrafts((d) => { const n = { ...d }; delete n[type]; return n; });
  }

  const btn = (active: boolean) => `border px-3 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;
  const row = "flex flex-wrap items-center gap-2";
  const label = "w-28 text-muted";
  const curColor = pal[ch] ?? null;

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Vẽ đồ vật (chỉ bản dev)</h1>
        <p className="mt-1 text-sm text-muted">
          Sửa hình đồ vật từng pixel bằng bảng màu và hàm giải mã của engine, rồi chép file TS dán đè vào
          {" "}<code>frontend/src/engine/data/items/&lt;mã&gt;.ts</code>. Bản nháp tự lưu trong trình duyệt.
          Chuột trái tô, chuột phải xoá, Alt + bấm hút màu; phím B bút, E tẩy, I hút màu, Ctrl+Z hoàn tác.
          {" "}<a className="underline hover:text-amber" href="/dev/sprites">Xem tất cả ở /dev/sprites</a>
        </p>
      </header>

      <section aria-label="Chọn hình" className="card grid gap-3 p-4 text-sm">
        <div className={row}><label htmlFor="px-type" className={label}>Đồ vật</label>
          <select id="px-type" className="border border-line bg-transparent px-2 py-1" value={type}
            onChange={(e) => { setType(e.target.value); setStateSel(""); setFrameSel(0); setVariant(""); }}>
            {ITEM_TYPES.filter((t) => ITEM_ART[t.code]).map((t) => (
              <option key={t.code} value={t.code}>{t.name} ({t.code}, {t.width}×{t.height}){drafts[t.code] ? " · nháp" : ""}</option>
            ))}
          </select></div>
        <div className={row}><span className={label}>Trạng thái</span>
          {stateNames.map((n) => <button key={n} type="button" className={btn(n === stateName)} onClick={() => { setStateSel(n); setFrameSel(0); }}>{n}</button>)}</div>
        <div className={row}><span className={label}>Khung</span>
          {st.frames.map((_, i) => <button key={i} type="button" className={btn(i === fi)} onClick={() => { setFrameSel(i); setPlaying(false); }}>{i + 1}</button>)}
          <button type="button" className={btn(false)} disabled={fi === 0} onClick={() => { const f = st.frames.slice(); f[fi] = f[fi - 1]; commit(withFrames(f)); }}>Chép khung trước sang</button>
          <button type="button" className={btn(false)} onClick={() => { const f = st.frames.slice(); f.splice(fi + 1, 0, f[fi]); commit(withFrames(f)); setFrameSel(fi + 1); }}>Thêm khung (chép khung này)</button>
          <button type="button" className={btn(false)} disabled={st.frames.length < 2} onClick={() => { const f = st.frames.filter((_, i) => i !== fi); commit(withFrames(f)); setFrameSel(Math.max(0, fi - 1)); }}>Xoá khung</button>
          <label className="flex items-center gap-1 text-muted">ticks
            <input type="number" min={0} className="w-16 border border-line bg-transparent px-1" value={st.ticks}
              onChange={(e) => { const n = Math.max(0, Math.round(+e.target.value)); commit(withFrames(st.frames, { ticks: n })); }} /></label></div>
        {variants.length > 1 && <div className={row}><span className={label}>Biến thể</span>
          {variants.map((x) => <button key={x || "goc"} type="button" className={btn(x === v)} onClick={() => setVariant(x)}>{x ? `Biến thể ${x}` : "Gốc"}</button>)}</div>}
        {FX_NOTE[type] && <p className="text-muted">Phần {FX_NOTE[type]} do code vẽ đè (ITEM_FX, engine/systems/sprites.ts), không có ở đây; xem đủ ở /dev/sprites.</p>}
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
          <div className="overflow-auto">
            <canvas ref={grid} data-testid="grid" width={spec.width * cell} height={spec.height * cell}
              className="cursor-crosshair touch-none" onPointerDown={onDown} onPointerMove={onMove}
              onPointerUp={() => { stroke.current = null; }} onPointerCancel={() => { stroke.current = null; }}
              onPointerLeave={() => setHover(null)} onContextMenu={(e) => e.preventDefault()} />
          </div>
          <p className="text-muted" data-testid="hover">{hover ? `x ${hover[0]}, y ${hover[1]} · ký tự "${st.frames[fi][hover[1]][hover[0]]}"` : " "}</p>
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
                <input key={`${type}${v}${ch}${curColor}`} aria-label="Mã màu đang chọn" className="w-24 border border-line bg-transparent px-1" defaultValue={curColor}
                  onBlur={(e) => setColor(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") setColor(e.currentTarget.value); }} />
              </>}
            </div>
            <div className={row}>
              <input type="color" aria-label="Màu mới" value={newColor.slice(0, 7)} onChange={(e) => setNewColor(e.target.value)} />
              <input aria-label="Mã màu mới" className="w-24 border border-line bg-transparent px-1" value={newColor} onChange={(e) => setNewColor(e.target.value)} />
              <button type="button" className={btn(false)} disabled={!isColor(newColor)} onClick={onAddColor}>Thêm màu</button>
            </div>
            <p className="text-muted" data-testid="color-count">
              Số màu dùng: {variants.map((x) => `${x ? `biến thể ${x}` : "gốc"} ${colorsUsed(art, x)}`).join(" · ")} (tối đa {MAX_COLORS})
            </p>
          </section>

          <section aria-label="Xem trước" className="card grid gap-3 p-4 text-sm">
            <h2 className="font-display font-bold">Xem trước</h2>
            <div className="flex items-end gap-4 p-3" style={{ background: BACKGROUNDS[bg][1] }}>
              <canvas ref={prev1} width={spec.width} height={spec.height} style={{ imageRendering: "pixelated" }} />
              <canvas ref={prev4} width={spec.width * 4} height={spec.height * 4} style={{ imageRendering: "pixelated" }} />
            </div>
            <div className="flex flex-wrap gap-1">
              {BACKGROUNDS.map(([n], i) => <button key={n} type="button" className={btn(bg === i)} onClick={() => setBg(i)}>{n}</button>)}
            </div>
            <button type="button" className={btn(playing)} onClick={() => setPlaying((p) => !p)}>{playing ? "Đang chạy hoạt hoạ" : "Đang dừng (hiện khung đang sửa)"}</button>
          </section>
        </aside>
      </div>

      <section aria-label="Xuất file" className="card grid gap-3 p-4 text-sm">
        <div className={row}>
          <h2 className="font-display font-bold">File {type}.ts</h2>
          <button type="button" className={btn(false)} disabled={errors.length > 0} onClick={copySource}>Copy ItemArt TS</button>
          <button type="button" className={btn(false)} disabled={!drafts[type]} onClick={resetDraft}>Bỏ bản nháp (về hình trong code)</button>
          {msg && <span role="status">{msg}</span>}
        </div>
        {errors.length > 0 && <ul role="alert" className="list-disc pl-5 text-danger">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        <textarea readOnly aria-label="Nội dung file TS" data-testid="source" className="h-48 w-full border border-line bg-transparent p-2 font-mono text-xs" value={source} />
      </section>
    </main>
  );
}
