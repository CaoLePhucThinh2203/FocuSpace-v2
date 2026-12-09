import { useEffect, useRef, useState } from "react";
import { useTitle } from "../lib/useTitle";
import { rng } from "../engine/core/pixel";
import { ambience } from "../engine/systems/audio/ambience";
import { mixBed, renderLoop, type BedSpec } from "../engine/systems/audio/bed";
import { BELL_SEC } from "../engine/systems/audio/bell";
import { LOFI, SLEEP_LOFI, renderLofi } from "../engine/systems/audio/lofi";
import { peak, profile, repetition, rmsDb, seamJump } from "../engine/systems/audio/metrics";
import { createSynth } from "../engine/systems/audio/synth";
import { candidates, REFERENCE, type Candidate } from "./audio/candidates";
import { encodeWav } from "./audio/wav";

/**
 * /dev/audio — chỉ có ở bản dev. Nghe so sánh âm nền đang dùng ("Hiện tại") với các bản ứng viên (dev/audio/candidates.ts), kèm số đo:
 * độ to, đỉnh, cú nhảy ở chỗ nối vòng lặp, mức lặp lộ, trọng tâm phổ, giọt/tiếng lẻ nổi rõ, độ dao động theo cơn, tương quan hai tai.
 * Âm được trộn sẵn N giây đúng như lúc chạy (các vòng lặp nối nhau + tiếng lẻ ngẫu nhiên), các bản phát cùng lúc, bấm chỉ đổi bản đang nghe.
 * Bài lo-fi (khoá "lofi:i" / "sleep:i") dựng cả bài đúng như lúc chạy (renderLofi), không theo "Độ dài trộn".
 */
const LABELS: [string, string][] = [
  ["clear", "Phòng học · Trời quang"], ["sunset", "Phòng học · Hoàng hôn"], ["rain", "Phòng học · Mưa"], ["storm", "Phòng học · Giông"],
  ["fire", "Phòng học · Lò sưởi"], ["tv", "Đồ vật · Tivi cũ"], ["cat", "Đồ vật · Mèo rù rù"], ["fan", "Đồ vật · Quạt bàn"], ["bubble", "Đồ vật · Máy xông"],
  ["musicbox", "Đồ vật · Hộp nhạc"], ["bell", "Đồ vật · Chuông Pomodoro"], ["stars", "Phòng ngủ · Đêm sao"], ["roof", "Phòng ngủ · Mưa trên mái"], ["wind", "Phòng ngủ · Gió tuyết"],
  ["city", "Sân vườn · Thành phố"], ["forest", "Sân vườn · Rừng"], ["beach", "Sân vườn · Bãi biển"], ["glacier", "Sân vườn · Núi băng"], ["hill", "Sân vườn · Đồi biển"],
  ...LOFI.map((d, i): [string, string] => [`lofi:${i}`, `Lo-fi (radio, tai nghe) · ${d.name}`]),
  ...SLEEP_LOFI.map((d, i): [string, string] => [`sleep:${i}`, `Lo-fi (đĩa than) · ${d.name}`]),
];
const LENGTHS = [30, 60, 120];
const NOW = "now";
interface Measure { db: number; peak: number; seam: number; rep: number; lag: number; cen: number; on6: number; on10: number; swell: number; corr: number; ms: number }
interface Mixed { chs: Float32Array[]; m: Measure }
interface Version { id: string; label: string; note?: string; spec: BedSpec }

function measure(spec: BedSpec, SR: number, sec: number): Mixed {
  const t0 = performance.now(), chs = mixBed(spec, SR, sec, rng(1)), ms = performance.now() - t0;
  const seam = Math.max(0, ...spec.loops.map(l => Math.max(...renderLoop(l, SR).map(seamJump))));
  return measureChs(chs, SR, seam, ms);
}
function measureChs(chs: Float32Array[], SR: number, seam: number, ms: number): Mixed {
  const db = 10 * Math.log10(chs.reduce((s, x) => s + Math.pow(10, rmsDb(x) / 10), 0) / chs.length);
  const r = repetition(chs[0], SR), p = profile(chs[0], chs[1], SR);
  return { chs, m: { db, peak: Math.max(...chs.map(peak)), seam, rep: r.score, lag: r.lagSec, cen: p.centroid, on6: p.onsets6, on10: p.onsets10, swell: p.env2s, corr: p.corrLR, ms } };
}

export default function AudioLabPage() {
  useTitle("Nghe thử âm thanh (dev) — FocuSpace", "Trang dev: nghe so sánh và đo âm nền.");
  const ctxRef = useRef<AudioContext | null>(null);
  const play = useRef<{ key: string; src: Record<string, AudioBufferSourceNode>; g: Record<string, GainNode> } | null>(null);
  const cache = useRef(new Map<string, Record<string, Mixed>>());
  const [sec, setSec] = useState(60);
  const [busy, setBusy] = useState("");
  const [cur, setCur] = useState<{ key: string; ver: string } | null>(null);
  const [rows, setRows] = useState<Record<string, Record<string, Measure>>>({});

  const ctx = () => (ctxRef.current ??= new AudioContext());
  const cands = useRef<Record<string, Candidate[]> | null>(null);
  /** Các bản của một âm: "Hiện tại" (ambience.ts) rồi các ứng viên. */
  const versions = (key: string, SR: number): Version[] => {
    const syn = createSynth(SR), a = ambience(syn);
    const bell: BedSpec = { loops: [{ sec: BELL_SEC, fill: syn.bell.fill, seam: "exact" }] };   // chuông phát một lần: ở đây lặp lại mỗi BELL_SEC giây để nghe
    const now = ({ ...a.beds, ...a.scenes, bell } as Record<string, BedSpec>)[key];
    cands.current ??= candidates(SR);
    return [{ id: NOW, label: "Hiện tại", spec: now }, ...(cands.current[key] ?? [])];
  };
  /** Nhãn các bản để hiển thị (dựng hàm chưa trộn gì nên SR bất kỳ). */
  const [labels] = useState(() => Object.fromEntries(Object.entries(candidates(8000)).map(([k, v]) => [k, v.map(c => ({ id: c.id, label: c.label, note: c.note }))])));
  const versionList = (key: string) => [{ id: NOW, label: "Hiện tại", note: "" }, ...(labels[key] ?? [])];
  useEffect(() => () => { void ctxRef.current?.close(); }, []);

  /** Trộn (lần đầu) rồi trả mọi bản của một âm */
  async function get(key: string): Promise<Record<string, Mixed>> {
    const hit = cache.current.get(key);
    if (hit) return hit;
    setBusy(key);
    await new Promise(r => setTimeout(r, 30));   // cho giao diện kịp hiện "Đang trộn…"
    const SR = ctx().sampleRate, v: Record<string, Mixed> = {}, [kind, i] = key.split(":");
    if (i !== undefined) {   // bài lo-fi: dựng cả bài; "ms" là tổng thời gian dựng (trộn trên luồng chính + OfflineAudioContext)
      const t0 = performance.now(), b = await renderLofi((kind === "sleep" ? SLEEP_LOFI : LOFI)[+i], (kind === "sleep" ? 10 : 0) + +i, kind === "sleep", SR);
      if (b) v[NOW] = measureChs([b.getChannelData(0), b.getChannelData(1)], SR, 0, performance.now() - t0);
    } else for (const ver of versions(key, SR)) v[ver.id] = measure(ver.spec, SR, sec);
    cache.current.set(key, v); setRows(r => ({ ...r, [key]: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.m])) })); setBusy("");
    return v;
  }
  function stop(): void {
    const p = play.current; play.current = null; setCur(null);
    if (p) Object.values(p.src).forEach(s => { try { s.stop(); } catch { /* đã dừng */ } });
  }
  async function listen(key: string, ver: string): Promise<void> {
    const c = ctx(); await c.resume();
    const p = play.current;
    if (p && p.key === key) {   // cùng âm: chỉ đổi bản đang nghe, giữ vị trí
      Object.entries(p.g).forEach(([k, g]) => g.gain.setTargetAtTime(k === ver ? 0.6 : 0, c.currentTime, 0.02));
      setCur({ key, ver }); return;
    }
    const v = await get(key);
    stop();
    const src: Record<string, AudioBufferSourceNode> = {}, g: Record<string, GainNode> = {}, at = c.currentTime + 0.05;
    Object.entries(v).forEach(([k, x]) => {
      const b = c.createBuffer(2, x.chs[0].length, c.sampleRate); x.chs.forEach((d, i) => b.getChannelData(i).set(d));
      src[k] = c.createBufferSource(); src[k].buffer = b; src[k].loop = true;
      g[k] = c.createGain(); g[k].gain.value = k === ver ? 0.6 : 0;
      src[k].connect(g[k]); g[k].connect(c.destination); src[k].start(at);
    });
    play.current = { key, src, g }; setCur({ key, ver });
  }
  async function download(key: string, ver: string): Promise<void> {
    const v = await get(key), a = document.createElement("a");
    a.href = URL.createObjectURL(encodeWav(v[ver].chs, ctx().sampleRate)); a.download = `${key}-${ver === NOW ? "hien-tai" : ver}.wav`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const btn = (active: boolean) => `border px-2 py-1 text-sm ${active ? "border-amber bg-amber text-[#2a1606]" : "border-line hover:border-amber"}`;
  const fmt = (m: Measure | undefined, f: (m: Measure) => string) => (m ? f(m) : "—");
  const COLS: [string, string, (m: Measure) => string][] = [
    ["dB", "Độ to trung bình (dBFS, hai kênh)", m => m.db.toFixed(1)],
    ["Đỉnh", "Biên độ lớn nhất", m => m.peak.toFixed(2)],
    ["Nối", "Cú nhảy ở chỗ nối vòng lặp (≲ 3: không nghe tiếng tách)", m => m.seam.toFixed(1)],
    ["Lặp", "Mức lặp lộ của đường bao độ to (1 = lặp y hệt) @ độ trễ", m => `${m.rep.toFixed(2)} @${m.lag.toFixed(1)}s`],
    ["Phổ", "Trọng tâm phổ theo công suất (Hz): cao = sáng/chói", m => m.cen.toFixed(0)],
    ["Giọt", "Tiếng lẻ nổi rõ trên 2 kHz mỗi giây: vượt nền ≥ 6 dB / ≥ 10 dB", m => `${m.on6.toFixed(1)} / ${m.on10.toFixed(1)}`],
    ["Cơn", "Độ to lên xuống chậm (độ lệch chuẩn dB theo khung 2 giây)", m => m.swell.toFixed(2)],
    ["L/R", "Tương quan hai tai (1 = mono)", m => m.corr.toFixed(2)],
    ["ms", "Thời gian trộn trên luồng chính (bài lo-fi: tổng thời gian dựng cả bài)", m => m.ms.toFixed(0)],
  ];

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Nghe thử âm thanh (chỉ bản dev)</h1>
        <p className="mt-1 text-sm text-muted">
          Mỗi âm trộn sẵn đúng như lúc chạy. Bấm <b>Hiện tại</b> hoặc một bản ứng viên để đổi bản đang nghe mà không mất vị trí; nên đeo tai nghe.
          Số đo chỉ để bắt lỗi rõ ràng và đối chiếu bản ghi thật, tai bạn quyết định.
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
              <th className="p-2">Âm</th><th className="p-2">Nghe</th>
              {COLS.map(([h, t]) => <th key={h} className="p-2" title={t}>{h}</th>)}
              <th className="p-2">WAV</th>
            </tr>
          </thead>
          <tbody>
            {LABELS.flatMap(([key, label]) => {
              const vl = versionList(key);
              return vl.map((ver, i) => (
                <tr key={key + ver.id} className={i === vl.length - 1 ? "border-b border-line" : ""}>
                  {i === 0 && (
                    <th rowSpan={vl.length} className="p-2 align-top font-normal">
                      {label}
                      {busy === key && <span className="block text-xs text-muted" role="status">Đang trộn…</span>}
                      {REFERENCE[key] && <span className="mt-1 block max-w-56 text-xs text-muted">{REFERENCE[key]}</span>}
                    </th>
                  )}
                  <td className="p-2">
                    <button type="button" className={btn(cur?.key === key && cur.ver === ver.id)} aria-pressed={cur?.key === key && cur.ver === ver.id}
                      onClick={() => void listen(key, ver.id)}>{ver.label}</button>
                    {ver.note && <span className="mt-1 block max-w-56 text-xs text-muted">{ver.note}</span>}
                  </td>
                  {COLS.map(([h, , f]) => <td key={h} className="p-2 tabular-nums">{fmt(rows[key]?.[ver.id], f)}</td>)}
                  <td className="p-2"><button type="button" className={btn(false)} onClick={() => void download(key, ver.id)} aria-label={`Tải WAV ${label} bản ${ver.label}`}>Tải</button></td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </section>
    </main>
  );
}
