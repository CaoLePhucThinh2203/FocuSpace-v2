import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import type { ItemArt } from "../../../../engine/data/types";
import { parseColor, validateArt } from "../../../../engine/core/pixelRenderer";
import { addColor, artStamp, colorsUsed, floodFill, isStaleDraft, paintPixel } from "../../engine/pixelEdit";

/**
 * Trạng thái và thao tác của trình vẽ pixel, tách khỏi bố cục để nhiều giao diện dùng chung (PixelEditor cổ điển ở /dev/pixel,
 * /studio; các bố cục thử ở /design). Bản nháp lưu ở LocalStorage khoá `draftKey`, kèm dấu hình gốc ở `<draftKey>.base`
 * để báo khi nháp vẽ từ hình gốc đã đổi (không tự xoá nháp).
 */
export interface PixelEntry { key: string; label: string; art: ItemArt; width: number; height: number; note?: string }
/** Đường mốc nét đứt trên lưới vẽ (ô lưới), chỉ để căn hình, không xuất ra. */
export interface GridGuide { label: string; x: number; y: number; w: number; h: number }
/**
 * Khung "Như trong phòng": vùng phòng (x, y, w, h, pixel logic) quanh hình; `place` vẽ hình lên đúng chỗ (đã dời gốc về góc vùng,
 * vd. xoay 90° cho đầu ngủ); `guides` là mốc phòng (toạ độ phòng) vẽ nét đứt, cùng màu với mốc trên lưới.
 */
export interface RoomView { x: number; y: number; w: number; h: number; guides: GridGuide[]; place(c: CanvasRenderingContext2D, sprite: HTMLCanvasElement): void }
export interface EditorOptions {
  entries: PixelEntry[];
  draftKey: string;
  validate?: (art: ItemArt, entry: PixelEntry) => string[];
  maxColors?: number;
  guides?: (entry: PixelEntry) => GridGuide[];
  roomView?: (entry: PixelEntry) => RoomView | null;
}
export type Tool = "pen" | "erase" | "fill" | "pick";
type Drafts = Record<string, ItemArt>;
type Bases = Record<string, string>;   // mã hình → dấu hình gốc lúc bắt đầu nháp (artStamp)
type Snap = { key: string; art: ItemArt | undefined };

export const GUIDE_COLORS = ["#5ec8ff", "#ff7ab8", "#b6f06a", "#ffd25e"];
export const TRANSPARENT = ".";

function loadJson<T>(key: string): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as T; } catch { return {} as T; }
}
export const isColor = (s: string) => { try { parseColor(s); return true; } catch { return false; } };

export function usePixelEditor({ entries, draftKey, validate, maxColors = 16 /* docs/ART-STYLE.md mục 1 */, guides, roomView }: EditorOptions) {
  const [key, setKey] = useState(entries[0].key);
  const [stateSel, setStateSel] = useState("");
  const [frameSel, setFrameSel] = useState(0);
  const [variant, setVariant] = useState("");
  const [ch, setCh] = useState("a");
  const [tool, setTool] = useState<Tool>("pen");
  const [mirror, setMirror] = useState(false);
  const [onion, setOnion] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [drafts, setDrafts] = useState<Drafts>(() => loadJson<Drafts>(draftKey));
  const [bases, setBases] = useState<Bases>(() => loadJson<Bases>(`${draftKey}.base`));
  const [, setVer] = useState(0);   // vẽ lại khi ngăn hoàn tác / làm lại đổi
  const undoStack = useRef<Snap[]>([]);
  const redoStack = useRef<Snap[]>([]);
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
  const gridGuides = guides && showGuides ? guides(entry) : [];
  const view = roomView?.(entry) ?? null;
  const used = colorsUsed(art, v);
  const usedText = variants.length > 1 ? variants.map((x) => `${x ? `biến thể ${x}` : "gốc"} ${colorsUsed(art, x)}`).join(" · ") : String(used);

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

  const bump = () => setVer((n) => n + 1);
  function pushUndo(s: Snap) {
    undoStack.current.push(s);
    if (undoStack.current.length > 100) undoStack.current.shift();
    redoStack.current.length = 0;
    bump();
  }
  /** Bắt đầu nháp mới cho hình `k` thì ghi dấu hình gốc hiện tại. */
  function markBase(k: string) {
    if (drafts[k]) return;
    const base = artStamp(entries.find((e) => e.key === k)!.art);
    setBases((b) => ({ ...b, [k]: base }));
  }
  /** Ghi bản mới của hình đang sửa; `snap` = lưu bản cũ để hoàn tác. */
  function commit(next: ItemArt, snap = true) {
    if (snap) pushUndo({ key: entry.key, art: drafts[entry.key] });
    markBase(entry.key);
    setDrafts((d) => ({ ...d, [entry.key]: next }));
  }
  function withFrames(frames: string[][], extra: Partial<ItemArt["states"][string]> = {}): ItemArt {
    return { ...art, states: { ...art.states, [stateName]: { ...st, ...extra, frames } } };
  }
  function restore(from: MutableRefObject<Snap[]>, to: MutableRefObject<Snap[]>) {
    const s = from.current.pop();
    if (!s) return;
    to.current.push({ key: s.key, art: drafts[s.key] });
    setDrafts((d) => { const n = { ...d }; if (s.art) n[s.key] = s.art; else delete n[s.key]; return n; });
    setKey(s.key);
    bump();
  }
  const undo = () => restore(undoStack, redoStack);
  const redo = () => restore(redoStack, undoStack);
  function resetDraft() {
    pushUndo({ key: entry.key, art: drafts[entry.key] });
    setDrafts((d) => { const n = { ...d }; delete n[entry.key]; return n; });
  }
  function setArtOf(k: string, next: ItemArt) {
    pushUndo({ key: k, art: drafts[k] });
    markBase(k);
    setDrafts((d) => ({ ...d, [k]: next }));
  }
  function resetAll() {
    undoStack.current.length = 0;
    redoStack.current.length = 0;
    setDrafts({});
    bump();
  }
  const artOf = (k: string) => drafts[k] ?? entries.find((e) => e.key === k)!.art;
  const draftState = (k: string): "" | "nháp" | "nháp cũ" => !drafts[k] ? "" : isStaleDraft(bases[k], entries.find((e) => e.key === k)!.art) ? "nháp cũ" : "nháp";

  function selectEntry(k: string) { setKey(k); setStateSel(""); setFrameSel(0); setVariant(""); }
  function selectState(n: string) { setStateSel(n); setFrameSel(0); }
  function selectFrame(i: number) { setFrameSel(i); setPlaying(false); }

  // Thao tác khung hình
  function copyPrevFrame() { if (fi === 0) return; const f = st.frames.slice(); f[fi] = f[fi - 1]; commit(withFrames(f)); }
  function addFrame() { const f = st.frames.slice(); f.splice(fi + 1, 0, f[fi]); commit(withFrames(f)); setFrameSel(fi + 1); }
  function deleteFrame() { if (st.frames.length < 2) return; commit(withFrames(st.frames.filter((_, i) => i !== fi))); setFrameSel(Math.max(0, fi - 1)); }
  function setTicks(n: number) { commit(withFrames(st.frames, { ticks: Math.max(0, Math.round(n)) })); }

  // Màu
  function pickChar(k: string) { setCh(k); if (tool === "erase" || tool === "pick") setTool("pen"); }
  function setColor(c: string) {
    if (!isColor(c) || ch === TRANSPARENT) return;
    if (v) commit({ ...art, variants: { ...art.variants, [v]: { ...art.variants![v], [ch]: c } } });
    else commit({ ...art, palette: { ...art.palette, [ch]: c } });
  }
  function addNewColor(c: string) {
    if (!isColor(c)) return;
    const r = addColor(art, c);
    commit(r.art); setCh(r.ch); setTool("pen");
  }

  // Vẽ trên lưới (toạ độ ô)
  function paintAt(x: number, y: number, c: string) {
    const rows = paintPixel(st.frames[fi], x, y, c, mirror);
    if (rows === st.frames[fi]) return;
    const frames = st.frames.slice(); frames[fi] = rows;
    commit(withFrames(frames), false);
  }
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < entry.width && y < entry.height;
  /** Bấm xuống ô (x, y); `secondary` = chuột phải (xoá), `alt` = hút màu. Trả về true nếu bắt đầu một nét kéo. */
  function pointerDown(x: number, y: number, secondary = false, alt = false): boolean {
    if (!inside(x, y)) return false;
    if (tool === "pick" || alt) { setCh(st.frames[fi][y][x]); setTool("pen"); return false; }
    if (tool === "fill" && !secondary) {
      const rows = floodFill(st.frames[fi], x, y, ch);
      if (rows !== st.frames[fi]) { const f = st.frames.slice(); f[fi] = rows; commit(withFrames(f)); }
      return false;
    }
    pushUndo({ key: entry.key, art: drafts[entry.key] });
    stroke.current = secondary || tool === "erase" ? TRANSPARENT : ch;
    paintAt(x, y, stroke.current);
    return true;
  }
  function pointerMove(x: number, y: number) {
    setHover(inside(x, y) ? [x, y] : null);
    if (stroke.current) paintAt(x, y, stroke.current);
  }
  function pointerUp() { stroke.current = null; }

  // Phím tắt: B bút, E tẩy, G đổ màu, I hút màu, M đối xứng, Ctrl+Z hoàn tác, Ctrl+Y / Ctrl+Shift+Z làm lại (bỏ qua khi đang gõ)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); redo(); return; }
      if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === "b") setTool("pen"); else if (k === "e") setTool("erase"); else if (k === "g") setTool("fill");
      else if (k === "i") setTool("pick"); else if (k === "m") setMirror((m) => !m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return {
    entries, entry, art, errors, stale, hasDraft: !!drafts[entry.key], draftState, maxColors, used, usedText,
    stateNames, stateName, st, fi, variants, v, pal, tick, playing, hover, gridGuides, view,
    ch, tool, mirror, onion, showGuides,
    canUndo: undoStack.current.length > 0, canRedo: redoStack.current.length > 0,
    selectEntry, selectState, selectFrame, setVariant, setTool, setMirror, setOnion, setShowGuides, setPlaying, setHover,
    pickChar, setColor, addNewColor, copyPrevFrame, addFrame, deleteFrame, setTicks,
    pointerDown, pointerMove, pointerUp, undo, redo,
    setArt: (a: ItemArt) => commit(a), resetDraft, artOf, setArtOf, resetAll,
  };
}
export type Editor = ReturnType<typeof usePixelEditor>;
