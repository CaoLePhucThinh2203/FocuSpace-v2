import { useEffect, useRef, useState } from "react";
import { useTitle } from "../lib/useTitle";

/**
 * /dev/sprites — chỉ có ở bản dev (import.meta.env.DEV). Xem 17 đồ vật ở mọi trạng thái, phóng to, xuất PNG
 * (docs/ENGINE-REFACTOR.md, Bước 1). Hình vẽ bằng đúng hàm vẽ của engine: trang mở /room trong iframe ẩn và gọi
 * window.__focuspace.paintItem, nên bấm trên trang này không bật âm thanh căn phòng.
 */
interface ItemType { type: string; name: string; group: string; w: number; h: number; sound: boolean; animated: boolean }
interface EngineHook {
  itemTypes(): ItemType[];
  paintItem(cv: HTMLCanvasElement, type: string, data?: Record<string, unknown>, frame?: number): void;
}

const GROUPS: [string, string][] = [["sound", "Phát âm thanh"], ["decor", "Trang trí"], ["desk", "Trên bàn"]];
const ZOOMS = [1, 2, 4, 8];
const BACKGROUNDS: [string, string][] = [
  ["Ô caro (trong suốt)", "repeating-conic-gradient(#3a3330 0 25%, #2a2420 0 50%) 0 0 / 16px 16px"],
  ["Phòng học", "#3a2418"],
  ["Phòng ngủ", "#1f1838"],
  ["Sân vườn", "#3f7a3a"],
  ["Sáng", "#e8e0d0"],
];
const COATS = ["Cam", "Xám tro", "Kem"];
const ART_N = 10;

export default function SpritesPage() {
  useTitle("Xem đồ vật (dev) — FocuSpace", "Trang dev: xem và xuất hình 17 đồ vật.");
  const frameEl = useRef<HTMLIFrameElement>(null);
  const [hook, setHook] = useState<EngineHook | null>(null);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(4);
  const [bg, setBg] = useState(0);
  const [on, setOn] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [frame, setFrame] = useState(0);
  const [coat, setCoat] = useState(0);
  const [art, setArt] = useState(0);
  const canvases = useRef(new Map<string, HTMLCanvasElement>());

  // Chờ engine trong iframe sẵn sàng.
  useEffect(() => {
    const t0 = Date.now();
    const id = window.setInterval(() => {
      const h = (frameEl.current?.contentWindow as (Window & { __focuspace?: EngineHook }) | null)?.__focuspace;
      if (h?.paintItem) { setHook(h); window.clearInterval(id); }
      else if (Date.now() - t0 > 20000) {
        setError("Không khởi động được engine trong iframe /room (đang đăng nhập và có hộp thoại hợp nhất phòng?). Mở /room một lần rồi tải lại trang này.");
        window.clearInterval(id);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, []);

  // Hoạt hoạ 10 khung/giây như engine.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setFrame((f) => f + 1), 100);
    return () => window.clearInterval(id);
  }, [playing]);

  const types = hook?.itemTypes() ?? [];
  const data: Record<string, unknown> = { on, coat, art };

  useEffect(() => {
    if (!hook) return;
    for (const t of types) {
      const cv = canvases.current.get(t.type);
      if (cv) hook.paintItem(cv, t.type, data, frame);
    }
  });

  function exportPng(t: ItemType) {
    const src = canvases.current.get(t.type);
    if (!src) return;
    const out = document.createElement("canvas");
    out.width = t.w * zoom; out.height = t.h * zoom;
    const c = out.getContext("2d")!;
    c.imageSmoothingEnabled = false;
    c.drawImage(src, 0, 0, out.width, out.height);
    const a = document.createElement("a");
    a.download = `${t.type}-${on ? "bat" : "tat"}${t.type === "cat" ? `-long${coat}` : ""}${t.type === "frame" ? `-tranh${art}` : ""}-x${zoom}.png`;
    a.href = out.toDataURL("image/png");
    a.click();
  }

  const btn = (active: boolean) => `border px-3 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <iframe ref={frameEl} src="/room" title="Engine Căn phòng (ẩn)" aria-hidden="true" tabIndex={-1}
        className="pointer-events-none fixed left-0 top-0 h-px w-px opacity-0" />
      <header>
        <h1 className="font-display text-2xl font-bold">Xem đồ vật (chỉ bản dev)</h1>
        <p className="mt-1 text-sm text-muted">
          17 đồ vật vẽ bằng hàm vẽ hiện tại của engine. Dùng để so hình trước và sau khi tách engine hoặc khi đưa hình mới vào
          (docs/ENGINE-REFACTOR.md). Ánh sáng thử thêm ở Bước 3.
        </p>
      </header>

      <section aria-label="Tuỳ chọn" className="card grid gap-3 p-4 text-sm">
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Phóng to</span>
          {ZOOMS.map((z) => <button key={z} type="button" className={btn(zoom === z)} onClick={() => setZoom(z)}>{z}×</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Nền</span>
          {BACKGROUNDS.map(([n], i) => <button key={n} type="button" className={btn(bg === i)} onClick={() => setBg(i)}>{n}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Trạng thái</span>
          <button type="button" className={btn(on)} onClick={() => setOn(true)}>Bật</button>
          <button type="button" className={btn(!on)} onClick={() => setOn(false)}>Tắt</button></div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Hoạt hoạ</span>
          <button type="button" className={btn(playing)} onClick={() => setPlaying((p) => !p)}>{playing ? "Đang chạy" : "Đang dừng"}</button>
          <button type="button" className={btn(false)} onClick={() => { setPlaying(false); setFrame((f) => Math.max(0, f - 1)); }} aria-label="Khung trước">◀</button>
          <button type="button" className={btn(false)} onClick={() => { setPlaying(false); setFrame((f) => f + 1); }} aria-label="Khung sau">▶</button>
          <span className="text-muted" data-testid="frame">Khung {frame}</span></div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Màu lông mèo</span>
          {COATS.map((n, i) => <button key={n} type="button" className={btn(coat === i)} onClick={() => setCoat(i)}>{n}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Tranh khung ảnh</span>
          {Array.from({ length: ART_N }, (_, i) => <button key={i} type="button" className={btn(art === i)} onClick={() => setArt(i)}>{i}</button>)}</div>
      </section>

      {error && <p role="alert" className="text-danger">{error}</p>}
      {!hook && !error && <p className="text-muted" aria-busy="true">Đang khởi động engine…</p>}

      {GROUPS.map(([g, label]) => {
        const list = types.filter((t) => t.group === g);
        if (!list.length) return null;
        return (
          <section key={g} aria-label={label}>
            <h2 className="font-display text-lg font-bold">{label} ({list.length})</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((t) => (
                <figure key={t.type} className="card grid gap-2 p-3" data-item={t.type}>
                  <div className="grid min-h-24 place-items-center overflow-auto p-2" style={{ background: BACKGROUNDS[bg][1] }}>
                    <canvas ref={(el) => { if (el) canvases.current.set(t.type, el); else canvases.current.delete(t.type); }}
                      width={t.w} height={t.h} style={{ width: t.w * zoom, height: t.h * zoom, imageRendering: "pixelated" }} />
                  </div>
                  <figcaption className="flex items-center justify-between gap-2 text-sm">
                    <span><b className="font-semibold">{t.name}</b> <span className="text-muted">{t.type} · {t.w}×{t.h}</span></span>
                    <button type="button" className={btn(false)} onClick={() => exportPng(t)}>Xuất PNG</button>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        );
      })}
      {hook && <p className="text-sm text-muted" data-testid="count">{types.length} đồ vật</p>}
    </main>
  );
}
