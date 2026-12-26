import { useEffect, useRef, useState } from "react";
import { useTitle } from "../lib/useTitle";
import { drawOutForeground, drawOutLight, drawOutStatic, type TreeShadow } from "../engine/data/rooms/out";
import { treeSilhouette } from "../engine/data/rooms/outTree";
import { drawOutAnim } from "../engine/data/rooms/outAnim";
import { createParticles } from "../engine/systems/particles";
import type { TreeScene } from "../engine/data/rooms/treeShadow";

/**
 * /design — chỉ có ở bản dev (import.meta.env.DEV). So sánh phương án vẽ cây lớn ở Sân vườn bằng đúng hàm của engine
 * (lớp tĩnh, tiền cảnh, hoạt hoạ, ánh sáng). Thêm phương án: thêm mục vào OPTIONS với fg = hàm vẽ bóng thay bóng
 * mặc định, tree = hàm tạo hình cây thay hình mặc định.
 */
const W = 320, H = 180;
const SCENES: [TreeScene, string][] = [["forest", "Khu rừng"], ["hill", "Đồi ven biển"], ["glacier", "Núi băng"], ["city", "Thành phố"]];
const VIEWS = {
  tan: { name: "Phóng tán lá", x: 66, y: 0, w: 248, h: 76 },
  goc: { name: "Phóng gốc cây", x: 92, y: 40, w: 216, h: 140 },
  full: { name: "Cả cảnh", x: 0, y: 0, w: W, h: H },
};
type View = keyof typeof VIEWS;

interface Option {
  id: string; name: string; desc: string;
  fg?: TreeShadow;                   // bóng vẽ sẵn vào tiền cảnh thay bóng mặc định; bỏ trống = bóng của engine
  tree?: (sc: TreeScene) => HTMLCanvasElement;   // hình cây thay hình mặc định; bỏ trống = cây của engine
}

const OPTIONS: Option[] = [
  { id: "A", name: "Trước v6.18", desc: "Tán ghép từ nhiều chùm nhỏ, nhiều chấm lẻ; phần lớn tán là một màu xanh đậm.", tree: () => treeSilhouette().cv },
  {
    id: "B", name: "Mới (v6.18)",
    desc: "Cả tán là một khối, ánh sáng chung, texture nhúm lá rủ ở chỗ chuyển tông. Màu theo cảnh: Khu rừng, Núi băng xanh dịu; Đồi ven biển màu cũ; Thành phố màu đêm, đỉnh tán bắt ánh trăng (engine/data/rooms/canopyShade.ts).",
  },
];

interface Slot { bg: HTMLCanvasElement; fg: HTMLCanvasElement; an: HTMLCanvasElement; li: HTMLCanvasElement; P: ReturnType<typeof createParticles> }
const mk = (w = W, h = H) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };

export default function DesignPage() {
  useTitle("Thử cây lớn (dev) — FocuSpace", "Trang dev: so sánh phương án vẽ cây lớn ở Sân vườn.");
  const [scene, setScene] = useState<TreeScene>("forest");
  const [view, setView] = useState<View>("tan");
  const [playing, setPlaying] = useState(true);
  const views = useRef(new Map<string, HTMLCanvasElement>());
  const slots = useRef(new Map<string, Slot>());
  const frame = useRef(0);

  // Dựng lớp tĩnh + tiền cảnh khi đổi cảnh
  useEffect(() => {
    OPTIONS.forEach(o => {
      const s = slots.current.get(o.id) ?? { bg: mk(), fg: mk(), an: mk(), li: mk(160, 90), P: createParticles() };
      slots.current.set(o.id, s);
      const b = s.bg.getContext("2d")!, g = s.fg.getContext("2d")!;
      b.clearRect(0, 0, W, H); drawOutStatic(b, { scene });
      g.clearRect(0, 0, W, H); drawOutForeground(g, { scene, treeShadow: o.fg, treeArt: o.tree?.(scene) });
    });
  }, [scene]);

  // Vẽ 10 khung/giây như engine
  useEffect(() => {
    const draw = () => {
      const f = frame.current;
      OPTIONS.forEach(o => {
        const s = slots.current.get(o.id), out = views.current.get(o.id);
        if (!s || !out) return;
        const an = s.an.getContext("2d")!;
        an.clearRect(0, 0, W, H);
        drawOutAnim(an, f, { scene, headphoneOn: false, flipFrame: -1, blink: false, foreground: s.fg, particles: s.P });
        drawOutLight(s.li.getContext("2d")!, { scene, frame: f });
        const v = out.getContext("2d")!;
        v.imageSmoothingEnabled = false;
        const { x: sx, y: sy, w: sw, h: sh } = VIEWS[view];
        v.clearRect(0, 0, out.width, out.height);
        v.drawImage(s.bg, sx, sy, sw, sh, 0, 0, sw, sh);
        v.drawImage(s.an, sx, sy, sw, sh, 0, 0, sw, sh);
        v.drawImage(s.li, sx / 2, sy / 2, sw / 2, sh / 2, 0, 0, sw, sh);
      });
    };
    draw();
    if (!playing) return;
    const id = window.setInterval(() => { frame.current++; draw(); }, 100);
    return () => window.clearInterval(id);
  }, [scene, view, playing]);

  const btn = (active: boolean) => `border px-3 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;
  const { w: vw, h: vh } = VIEWS[view];

  return (
    <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Thử tán lá cây lớn ở Sân vườn (chỉ bản dev)</h1>
        <p className="mt-1 text-sm text-muted">
          Các phương án chỉ tô lại màu lá; hình tán, cành, thân, táo, tuyết trên tán (Núi băng) và bóng đổ (v6.17) giữ nguyên. Bãi biển không có cây lớn nên không có ở đây.
        </p>
      </header>

      <section aria-label="Tuỳ chọn" className="card grid gap-3 p-4 text-sm">
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Khung cảnh</span>
          {SCENES.map(([id, n]) => <button key={id} type="button" className={btn(scene === id)} onClick={() => setScene(id)}>{n}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Khung nhìn</span>
          {(Object.keys(VIEWS) as View[]).map(k => <button key={k} type="button" className={btn(view === k)} onClick={() => setView(k)}>{VIEWS[k].name}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><span className="w-28 text-muted">Hoạt hoạ</span>
          <button type="button" className={btn(playing)} onClick={() => setPlaying(p => !p)}>{playing ? "Đang chạy" : "Đang dừng"}</button></div>
      </section>

      <section aria-label="Phương án" className={`grid gap-6 ${view === "tan" ? "" : "lg:grid-cols-2"}`}>
        {OPTIONS.map(o => (
          <figure key={o.id} className="card grid gap-2 p-3" data-option={o.id}>
            <canvas
              ref={el => { if (el) views.current.set(o.id, el); }}
              width={vw} height={vh}
              className="w-full border border-line"
              style={{ imageRendering: "pixelated", aspectRatio: `${vw} / ${vh}` }}
            />
            <figcaption>
              <p className="font-bold">{o.name}</p>
              <p className="text-sm text-muted">{o.desc}</p>
            </figcaption>
          </figure>
        ))}
      </section>
    </main>
  );
}
