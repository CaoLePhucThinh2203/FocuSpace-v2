import { useEffect, useRef, useState } from "react";
import { useTitle } from "../lib/useTitle";
import { rng } from "../engine/core/pixel";
import { ambience } from "../engine/systems/audio/ambience";
import { mixBed, renderLoop, type BedSpec } from "../engine/systems/audio/bed";
import { peak, repetition, rmsDb, seamJump, spectralCentroid } from "../engine/systems/audio/metrics";
import { createSynth } from "../engine/systems/audio/synth";
import { ambienceBefore } from "./audio/before";
import { encodeWav } from "./audio/wav";

/**
 * /dev/audio — chỉ có ở bản dev. Nghe A/B âm nền trước và sau một thay đổi (kế hoạch nâng âm thanh, GĐ0), kèm số đo:
 * độ to, đỉnh, cú nhảy ở chỗ nối vòng lặp, mức lặp lộ, trọng tâm phổ. Bản "Trước" lấy từ dev/audio/before.ts (bản chụp synth cũ).
 * Âm được trộn sẵn N giây đúng như lúc chạy (các vòng lặp nối nhau + tiếng lẻ ngẫu nhiên), hai bản phát cùng lúc, bấm A/B chỉ đổi bản đang nghe.
 */
const LABELS: [string, string][] = [
  ["clear", "Phòng học · Trời quang"], ["sunset", "Phòng học · Hoàng hôn"], ["rain", "Phòng học · Mưa"], ["storm", "Phòng học · Giông"],
  ["fire", "Phòng học · Lò sưởi"], ["tv", "Đồ vật · Tivi cũ"], ["cat", "Đồ vật · Mèo rù rù"], ["fan", "Đồ vật · Quạt bàn"], ["bubble", "Đồ vật · Máy xông"],
  ["musicbox", "Đồ vật · Hộp nhạc"], ["stars", "Phòng ngủ · Đêm sao"], ["roof", "Phòng ngủ · Mưa trên mái"], ["wind", "Phòng ngủ · Gió tuyết"],
  ["city", "Sân vườn · Thành phố"], ["forest", "Sân vườn · Rừng"], ["beach", "Sân vườn · Bãi biển"], ["glacier", "Sân vườn · Núi băng"], ["hill", "Sân vườn · Đồi biển"],
];
const LENGTHS = [30, 60, 120];
type Ver = "before" | "after";
interface Measure { db: number; peak: number; seam: number; rep: number; lag: number; cen: number; ms: number }
interface Mixed { chs: Float32Array[]; m: Measure }

function measure(spec: BedSpec, SR: number, sec: number): Mixed {
  const t0 = performance.now(), chs = mixBed(spec, SR, sec, rng(1)), ms = performance.now() - t0;
  const db = 10 * Math.log10(chs.reduce((s, x) => s + Math.pow(10, rmsDb(x) / 10), 0) / chs.length);
  const seam = Math.max(0, ...spec.loops.map(l => Math.max(...renderLoop(l, SR).map(seamJump))));
  const r = repetition(chs[0], SR);
  return { chs, m: { db, peak: Math.max(...chs.map(peak)), seam, rep: r.score, lag: r.lagSec, cen: spectralCentroid(chs[0], SR), ms } };
}

export default function AudioLabPage() {
  useTitle("Nghe thử âm thanh (dev) — FocuSpace", "Trang dev: nghe A/B và đo âm nền.");
  const ctxRef = useRef<AudioContext | null>(null);
  const play = useRef<{ key: string; src: Record<Ver, AudioBufferSourceNode>; g: Record<Ver, GainNode> } | null>(null);
  const cache = useRef(new Map<string, Record<Ver, Mixed>>());
  const [sec, setSec] = useState(60);
  const [busy, setBusy] = useState("");
  const [cur, setCur] = useState<{ key: string; ver: Ver } | null>(null);
  const [rows, setRows] = useState<Record<string, Record<Ver, Measure>>>({});

  const ctx = () => (ctxRef.current ??= new AudioContext());
  const specs = (SR: number) => {
    const a = ambience(createSynth(SR));
    return { before: ambienceBefore(SR), after: { ...a.beds, ...a.scenes } as Record<string, BedSpec> };
  };
  useEffect(() => () => { void ctxRef.current?.close(); }, []);

  /** Trộn (lần đầu) rồi trả hai bản của một âm */
  async function get(key: string): Promise<Record<Ver, Mixed>> {
    const hit = cache.current.get(key);
    if (hit) return hit;
    setBusy(key);
    await new Promise(r => setTimeout(r, 30));   // cho giao diện kịp hiện "Đang trộn…"
    const SR = ctx().sampleRate, s = specs(SR), v = { before: measure(s.before[key], SR, sec), after: measure(s.after[key], SR, sec) };
    cache.current.set(key, v); setRows(r => ({ ...r, [key]: { before: v.before.m, after: v.after.m } })); setBusy("");
    return v;
  }
  function stop(): void {
    const p = play.current; play.current = null; setCur(null);
    if (p) (["before", "after"] as const).forEach(k => { try { p.src[k].stop(); } catch { /* đã dừng */ } });
  }
  async function listen(key: string, ver: Ver): Promise<void> {
    const c = ctx(); await c.resume();
    const p = play.current;
    if (p && p.key === key) {   // cùng âm: chỉ đổi bản đang nghe, giữ vị trí
      (["before", "after"] as const).forEach(k => p.g[k].gain.setTargetAtTime(k === ver ? 0.6 : 0, c.currentTime, 0.02));
      setCur({ key, ver }); return;
    }
    const v = await get(key);
    stop();
    const src = {} as Record<Ver, AudioBufferSourceNode>, g = {} as Record<Ver, GainNode>, at = c.currentTime + 0.05;
    (["before", "after"] as const).forEach(k => {
      const b = c.createBuffer(2, v[k].chs[0].length, c.sampleRate); v[k].chs.forEach((d, i) => b.getChannelData(i).set(d));
      src[k] = c.createBufferSource(); src[k].buffer = b; src[k].loop = true;
      g[k] = c.createGain(); g[k].gain.value = k === ver ? 0.6 : 0;
      src[k].connect(g[k]); g[k].connect(c.destination); src[k].start(at);
    });
    play.current = { key, src, g }; setCur({ key, ver });
  }
  async function download(key: string, ver: Ver): Promise<void> {
    const v = await get(key), a = document.createElement("a");
    a.href = URL.createObjectURL(encodeWav(v[ver].chs, ctx().sampleRate)); a.download = `${key}-${ver === "before" ? "truoc" : "sau"}.wav`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const btn = (active: boolean) => `border px-2 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;
  const fmt = (m: Measure | undefined, f: (m: Measure) => string) => (m ? f(m) : "—");
  const COLS: [string, string, (m: Measure) => string][] = [
    ["dB", "Độ to trung bình (dBFS, hai kênh)", m => m.db.toFixed(1)],
    ["Đỉnh", "Biên độ lớn nhất", m => m.peak.toFixed(2)],
    ["Nối", "Cú nhảy ở chỗ nối vòng lặp (≲ 3: không nghe tiếng tách)", m => m.seam.toFixed(1)],
    ["Lặp", "Mức lặp lộ của đường bao độ to (1 = lặp y hệt) @ độ trễ", m => `${m.rep.toFixed(2)} @${m.lag.toFixed(1)}s`],
    ["Phổ", "Trọng tâm phổ (Hz): cao = sáng/chói", m => m.cen.toFixed(0)],
    ["ms", "Thời gian trộn trên luồng chính", m => m.ms.toFixed(0)],
  ];

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Nghe thử âm thanh (chỉ bản dev)</h1>
        <p className="mt-1 text-sm text-muted">
          Mỗi âm trộn sẵn đúng như lúc chạy. Bấm <b>Trước</b>/<b>Sau</b> để đổi bản đang nghe mà không mất vị trí; nên đeo tai nghe.
          Số đo chỉ để bắt lỗi rõ ràng, tai bạn quyết định.
        </p>
      </header>
      <section aria-label="Tuỳ chọn" className="card flex flex-wrap items-center gap-2 p-4 text-sm">
        <span className="w-28 text-muted">Độ dài trộn</span>
        {LENGTHS.map(n => <button key={n} type="button" className={btn(sec === n)} onClick={() => { stop(); cache.current.clear(); setRows({}); setSec(n); }}>{n} giây</button>)}
        <button type="button" className={`${btn(false)} ml-auto`} onClick={stop} disabled={!cur}>Dừng</button>
      </section>
      <section aria-label="Danh sách âm" className="card overflow-x-auto p-2">
        <table className="w-full text-left text-sm">
          <thead className="text-muted">
            <tr>
              <th className="p-2">Âm</th><th className="p-2">Nghe</th><th className="p-2">Bản</th>
              {COLS.map(([h, t]) => <th key={h} className="p-2" title={t}>{h}</th>)}
              <th className="p-2">WAV</th>
            </tr>
          </thead>
          <tbody>
            {LABELS.flatMap(([key, label]) => (["before", "after"] as const).map(ver => (
              <tr key={key + ver} className={ver === "after" ? "border-b border-line" : ""}>
                {ver === "before" && <th rowSpan={2} className="p-2 font-normal">{label}</th>}
                {ver === "before" && (
                  <td rowSpan={2} className="p-2">
                    <div className="flex gap-1" role="group" aria-label={`Nghe ${label}`}>
                      <button type="button" className={btn(cur?.key === key && cur.ver === "before")} aria-pressed={cur?.key === key && cur.ver === "before"} onClick={() => void listen(key, "before")}>Trước</button>
                      <button type="button" className={btn(cur?.key === key && cur.ver === "after")} aria-pressed={cur?.key === key && cur.ver === "after"} onClick={() => void listen(key, "after")}>Sau</button>
                    </div>
                    {busy === key && <span className="text-xs text-muted" role="status">Đang trộn…</span>}
                  </td>
                )}
                <td className="p-2 text-muted">{ver === "before" ? "Trước" : "Sau"}</td>
                {COLS.map(([h, , f]) => <td key={h} className="p-2 tabular-nums">{fmt(rows[key]?.[ver], f)}</td>)}
                <td className="p-2"><button type="button" className={btn(false)} onClick={() => void download(key, ver)} aria-label={`Tải WAV ${label} bản ${ver === "before" ? "trước" : "sau"}`}>Tải</button></td>
              </tr>
            )))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
