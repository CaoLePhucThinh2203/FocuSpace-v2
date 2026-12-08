/**
 * Sấm theo mô hình vật lý (GĐ2 âm thật, PRD v6.12) — thay tiếng sấm cũ (nhiễu lọc thấp, độ to theo hàm sin, cố định 2 lần mỗi 12 giây).
 *
 * Đối chiếu 7 bản ghi sấm thật (Wikimedia Commons, giấy phép CC; chỉ đo, không chép vào repo) và Few 1969, Ribner & Roy 1982:
 * - kênh sét dài vài km, ngoằn ngoèo; mỗi đoạn ngắn nổ thành một sóng xung kích hình chữ N (dài vài ms). Đoạn càng xa thì tiếng tới càng muộn
 *   (343 m/s) nên một tia sét nghe thành tiếng ì ầm 2–25 giây; đoạn nằm vuông góc với hướng nghe cho các sóng tới cùng lúc → tiếng "đùng" nổi lên
 *   giữa chừng (độ to lên xuống thất thường 5–10 dB mỗi 1/4 giây như bản ghi);
 * - năng lượng dồn ở 20–250 Hz; không khí hút tiếng cao theo quãng đường (≈ 5 dB/km ở 1 kHz, tăng nhanh theo tần số) nên sét gần có tiếng "rắc"
 *   sáng ở đầu, sét xa chỉ còn ù trầm; tiếng dội lại từ nhà cửa, đồi núi kéo dài đuôi;
 * - ánh chớp tới gần như tức thì, tiếng sấm tới sau D / 343 giây (1 km ≈ 3 giây).
 */
import { rng } from "../../core/pixel";
import type { Fill } from "./bed";
import { addNoise, filterInPlace } from "./dsp";

/** Tốc độ âm thanh (m/s) */
const C = 343;
/** Độ dài bộ đệm một tiếng sấm (giây) */
export const THUNDER_SEC = 12;
/** Đỉnh lớn nhất của một tiếng sấm */
const LIMIT = 0.6;

export interface Strike {
  fill: Fill;
  /** Giây từ lúc chớp tới lúc tiếng sấm (đầu bộ đệm) bắt đầu */
  delay: number;
  /** Các lần lóe sáng [bắt đầu, kết thúc] (giây, tính từ lúc chớp) */
  flashes: [number, number][];
}

type V3 = [number, number, number];
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export function createThunder(SR: number) {
  /**
   * Một tia sét cách người nghe D mét (theo mặt đất), hạt seed. gain: độ to chung (sét gần to hơn theo 1/khoảng cách).
   * Bộ đệm mono: tiếng sấm trầm có bước sóng dài hơn đầu người rất nhiều nên hai tai nghe gần như nhau.
   */
  function strike(seed: number, D: number, gain: number): Strike {
    const r = rng(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    /* 1. Kênh sét: đi từ điểm chạm đất lên mây (ngoằn ngoèo theo từng đoạn 2–8 m, đổi hướng lớn mỗi 50–200 m), rồi chạy ngang trong mây; thêm vài nhánh. */
    const segs: { p: V3; d: V3; w: number; tau: number }[] = [];
    const walk = (start: V3, dir0: V3, length: number, w: number, keep: (d: V3) => V3) => {
      let p = start, macro = dir0, d = dir0, kink = 50 + r() * 150;
      for (let s = 0; s < length && p[2] >= 0;) {   // nhánh dừng khi chạm đất
        const l = 2 + r() * 6;
        if ((kink -= l) < 0) { macro = keep(norm([macro[0] + gauss() * 0.7, macro[1] + gauss() * 0.7, macro[2] + gauss() * 0.7])); kink = 50 + r() * 150; }
        d = norm([macro[0] + gauss() * 0.05, macro[1] + gauss() * 0.05, macro[2] + gauss() * 0.05]);
        const q: V3 = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
        segs.push({ p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d: macro, w: w * l / 5, tau: (0.002 + r() * 0.005) * Math.sqrt(w) });
        p = q; s += l;
      }
      return p;
    };
    const phi = r() * 2 * Math.PI, ground: V3 = [D * Math.cos(phi), D * Math.sin(phi), 0], H = 3000 + r() * 2000;
    const up = (d: V3): V3 => norm([d[0], d[1], Math.max(0.7, d[2])]);   // thân chính lệch khỏi phương thẳng đứng tối đa ~45°
    const main: V3[] = [];
    let top = ground;
    for (let h = 0; h < 6; h++) { main.push(top); top = walk(top, [0, 0, 1], H * 1.25 / 6, 1, up); }   // thân chính (dài hơn độ cao ~25% vì ngoằn ngoèo)
    const ang = r() * 2 * Math.PI;
    walk(top, [Math.cos(ang), Math.sin(ang), 0], 1500 + r() * 4000, 0.6, d => norm([d[0], d[1], d[2] * 0.3]));   // trong mây: chạy ngang
    for (let b = 0, nb = 3 + Math.floor(r() * 4); b < nb; b++) {   // nhánh: tỏa xuống, yếu hơn
      const from = main[1 + Math.floor(r() * 4)], a = r() * 2 * Math.PI;
      walk(from, norm([Math.cos(a), Math.sin(a), -0.6]), 200 + r() * 1300, 0.35, d => norm([d[0], d[1], Math.min(0.2, d[2])]));
    }
    /* 2. Mỗi đoạn một sóng chữ N tới lúc r / C, độ to w / r × hướng phát: sóng xung kích của một đoạn kênh tỏa mạnh nhất theo phương vuông góc
          với đoạn đó (Few 1969) — đoạn kênh dài nằm ngang tầm nghe cho tiếng "đùng", đoạn chĩa thẳng về phía người nghe chỉ kêu khẽ. */
    const dist = segs.map(s => Math.hypot(...s.p)), rMin = Math.min(...dist), t0 = rMin / C - 0.05;
    /* 3. Ánh chớp: 1–4 lần lóe (tia sét chính + các tia lặp lại theo cùng kênh), mỗi lần 40–120 ms, cách nhau 40–150 ms. */
    const flashes: [number, number][] = [];
    for (let t = 0, n = 1 + Math.floor(r() * (D < 5000 ? 4 : 2)), k = 0; k < n; k++) {
      const on = 0.04 + r() * 0.08; flashes.push([t, t + on]); t += on + 0.04 + r() * 0.11;
    }
    /** Dựng âm lúc cần (lần đầu phát): bộ đệm 16 giây, không giữ lại sau khi đã chép. */
    const render = (): Float32Array => {
      const len = Math.floor(THUNDER_SEC * SR), x = new Float32Array(len);
      segs.forEach((s, k) => {
        const at = (dist[k] / C - t0) * SR, n = Math.max(4, Math.floor(s.tau * SR)), cos = (s.d[0] * s.p[0] + s.d[1] * s.p[1] + s.d[2] * s.p[2]) / dist[k],
          a = s.w * 1000 / dist[k] * (0.15 + Math.pow(1 - cos * cos, 3)), i0 = Math.floor(at);
        for (let i = 0; i < n && i0 + i < len; i++) x[i0 + i] += a * (1 - 2 * i / n);   // chữ N: nhảy lên +a, giảm đều về −a, rồi nhảy về 0
      });
      /* 4. Không khí hút tiếng cao: lọc thấp hai tầng, tần số cắt giảm dần theo thời gian tới (= khoảng cách r = C·t). */
      let y1 = 0, y2 = 0, k = 0;
      for (let i = 0; i < len; i++) {
        if (!(i & 63)) { const km = (t0 + i / SR) * C / 1000, fc = 2000 * Math.pow(1.2 / Math.max(0.3, km), 0.625); k = 1 - Math.exp(-2 * Math.PI * fc / SR); }
        y1 += k * (x[i] - y1); y2 += k * (y1 - y2); x[i] = y2;
      }
      filterInPlace(x, "hp", 25, 0.7, SR);
      /* 5. Tiếng dội từ nhà cửa, đồi núi: vài bản trễ 0,15–2 giây, đục hơn; thêm chút nhiễu rền theo đường bao để đuôi không "khô". */
      const re = rng(seed + 1), echo = Float32Array.from(x); filterInPlace(echo, "lp", 350, 0.6, SR);
      const out = Float32Array.from(x);
      for (let e = 0; e < 7; e++) {
        const dl = Math.floor((0.15 + re() * 1.85) * SR), g = 0.25 * Math.exp(-dl / SR / 1.2) * (0.6 + 0.4 * re());
        for (let i = dl; i < len; i++) out[i] += echo[i - dl] * g;
      }
      let env = 0; const nz = new Float32Array(len); addNoise(nz, seed * 31 + 7, 1); filterInPlace(nz, "lp", 180, 0.7, SR); filterInPlace(nz, "hp", 30, 0.7, SR);
      const fall = Math.exp(-1 / (0.4 * SR));
      for (let i = 0; i < len; i++) { env = Math.max(Math.abs(out[i]), env * fall); out[i] += nz[i] * env * 0.2; }
      /* 6. Mờ dần 1,5 giây cuối bộ đệm; giới hạn đỉnh LIMIT bằng cách hạ độ lợi theo đường bao (vào ngay, nhả trong ~60 ms: chỉ nén các đỉnh nhọn, giữ nguyên độ to lên xuống của cả tiếng) — không bẻ méo sóng
         như nén tanh nên tiếng trầm không bị rè. */
      const F = Math.floor(1.5 * SR), rel = Math.exp(-1 / (0.06 * SR));
      let pk = 0;
      for (let i = 0; i < len; i++) {
        const v = out[i] * gain * (i > len - F ? (len - i) / F : 1);
        pk = Math.max(Math.abs(v), pk * rel);
        out[i] = pk > LIMIT ? v * LIMIT / pk : v;
      }
      return out;
    };
    return { fill: (d, n) => d.set(render().subarray(0, n)), delay: t0, flashes };
  }

  return { strike };
}
