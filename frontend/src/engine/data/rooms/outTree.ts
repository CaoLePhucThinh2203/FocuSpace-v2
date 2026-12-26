/** Cây lớn treo xích đu ở Sân vườn: dựng một lần vào canvas riêng 320×180 theo toạ độ gốc rồi đặt vào cảnh; tán tô theo cảnh, táo. */
import { H, W } from "../../core/config";
import { R, hash2, rng, vnoise, type Ctx } from "../../core/pixel";
import type { TreeScene } from "./treeShadow";
import { CANOPY_LOOK, LEAF_CLASSIC, canopyTones } from "./canopyShade";

type Normal = { nx: number; ny: number; nz: number };
type Pad = { x: number; y: number; r: number; tip?: boolean; id?: number; front?: boolean };

const TREE_DX = 26, TREE_DY = -6;   // dời cây: thân đứng đúng chỗ cũ (x≈207), cành xích đu đi qua 2 điểm treo dây
let treeArt: { cv: HTMLCanvasElement; top: number[] } | null = null;

function getTreeArt() {
  if (treeArt) return treeArt;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const Palette = {   // bảng màu hue-shifted ấm-lạnh hài hòa với FocuSpace-v2
    trunkShadow: "#2e201e", trunkDark: "#4e382e", trunkMid: "#735645", trunkLight: "#a3836b", trunkHighlight: "#c4a68b",
    foliageDeep: "#25573c", foliageDark: "#387846", foliageMid: "#569e4f", foliageLight: "#85c260", foliageBright: "#bde37d",
  };

  const rnd = rng(2026);
  const rr = (a: number, b: number) => a + rnd() * (b - a);
  const px = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function ell(cx: number, cy: number, rx: number, ry: number, c: string) {
    cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.max(1, Math.round(ry));
    ctx.fillStyle = c;
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 0.5)));
      ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    }
  }

  const leafNoise = (x: number, y: number) => 0.45 * vnoise(x / 3, y / 2, 1) + 0.35 * vnoise(x / 6, y / 4, 2) + 0.2 * vnoise(x / 13, y / 9, 3);
  const LEAF = [Palette.foliageDeep, Palette.foliageDark, Palette.foliageMid, Palette.foliageLight, Palette.foliageBright];
  const BIG = [
    [62, 46, 10], [78, 42, 12], [96, 34, 13], [114, 24, 14], [132, 34, 11], [148, 16, 13], [160, 30, 17],
    [178, 14, 13], [190, 32, 16], [206, 22, 14], [222, 32, 13], [238, 26, 13], [252, 38, 11], [266, 42, 8],
  ];
  const CROWN_TOP = [[52, 46], [64, 36], [84, 26], [108, 17], [138, 11], [172, 8], [204, 10], [230, 17], [246, 26], [256, 36]];
  const CROWN_BOT = [[52, 50], [66, 57], [92, 61], [122, 62], [150, 60], [182, 62], [212, 58], [238, 52], [256, 40]];

  function curveY(pts: number[][], x: number) {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        let f = (x - a[0]) / (b[0] - a[0]);
        f = f * f * (3 - 2 * f);
        return a[1] + (b[1] - a[1]) * f;
      }
    }
    return pts[pts.length - 1][1];
  }

  const CW = 320, CH = 70;
  const LIGHT = (() => { const v = [-0.75, -0.55, 0.45], m = Math.hypot(v[0], v[1], v[2]); return [v[0] / m, v[1] / m, v[2] / m]; })();
  const crown: boolean[] = new Array(CW * CH).fill(false);
  const info: (Normal | null)[] = new Array(CW * CH).fill(null);

  for (let x = 52; x <= 256; x++) {
    const top = curveY(CROWN_TOP, x) + (vnoise(x / 18, 0, 6) - 0.5) * 10 + (vnoise(x / 7, 0, 7) - 0.5) * 5;
    const bot = curveY(CROWN_BOT, x) + (vnoise(x / 15, 0, 8) - 0.5) * 10 + (vnoise(x / 6, 0, 9) - 0.5) * 5;
    for (let y = 0; y < CH; y++) {
      const j = (vnoise(x / 2.2, y / 1.8, 5) - 0.5) * 5;
      if (y < top + j || y > bot + j * 0.8) continue;
      let best = -1e9, bn: Normal | null = null;
      for (const b of BIG) {
        const dx = (x - b[0]) / b[2], dy = (y - b[1]) / (b[2] * 0.9), q = 1 - (dx * dx + dy * dy);
        if (q > best) {
          best = q;
          const m = Math.hypot(dx, dy), s = m > 0.95 ? 0.95 / m : 1;
          bn = { nx: dx * s, ny: dy * s, nz: Math.sqrt(Math.max(0.1, 1 - (dx * s) * (dx * s) - (dy * s) * (dy * s))) };
        }
      }
      crown[y * CW + x] = true; info[y * CW + x] = bn;
    }
  }

  const edgePts: [number, number][] = [];
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      if (!crown[y * CW + x]) continue;
      if (x === 0 || y === 0 || y === CH - 1 || !crown[y * CW + x - 1] || !crown[y * CW + x + 1] || !crown[(y - 1) * CW + x] || !crown[(y + 1) * CW + x]) edgePts.push([x, y]);
    }
  }
  edgePts.forEach(p => { if (hash2(p[0], p[1], 81) < 0.28) crown[p[1] * CW + p[0]] = false; });

  for (let pass = 0; pass < 3; pass++) {
    const rm: number[] = [];
    for (let y = 1; y < CH - 1; y++) {
      for (let x = 1; x < CW - 1; x++) {
        if (!crown[y * CW + x]) continue;
        const n = +crown[y * CW + x - 1] + +crown[y * CW + x + 1] + +crown[(y - 1) * CW + x] + +crown[(y + 1) * CW + x];
        if (n <= 2 && !(crown[(y - 1) * CW + x] && crown[(y + 1) * CW + x])) rm.push(y * CW + x);
      }
    }
    rm.forEach(i => { crown[i] = false; });
  }

  const T0 = new Array(CW).fill(-1), B0 = new Array(CW).fill(-1);
  for (let x = 0; x < CW; x++) {
    for (let y = 0; y < CH; y++) if (crown[y * CW + x]) { if (T0[x] < 0) T0[x] = y; B0[x] = y; }
  }
  const lamb = (n: Normal) => Math.max(0, n.nx * LIGHT[0] + n.ny * LIGHT[1] + n.nz * LIGHT[2]);
  const depthT = (x: number, y: number) => Math.min(1, Math.max(0, (y - T0[x]) / (B0[x] - T0[x] + 1)));

  const LIMBS: { p: number[][]; t0: number; t1: number; axis: "col" | "row"; depth: number }[] = [
    { p: [[190, 67], [206, 58], [224, 53], [244, 42]], t0: 10, t1: 4, axis: "col", depth: 3 },
    { p: [[181, 64], [181, 50], [178, 36], [176, 20]], t0: 17, t1: 5, axis: "row", depth: 2 },
    { p: [[178, 48], [165, 42], [150, 32], [138, 18]], t0: 7, t1: 2, axis: "col", depth: 2 },
    { p: [[184, 46], [198, 38], [212, 30], [224, 24]], t0: 7, t1: 2, axis: "col", depth: 2 },
    { p: [[172, 34], [166, 26], [160, 18], [158, 12]], t0: 4, t1: 2, axis: "row", depth: 2 },
    { p: [[180, 30], [188, 22], [196, 17], [204, 14]], t0: 4, t1: 2, axis: "row", depth: 2 },
    { p: [[226, 53], [236, 50], [244, 42], [248, 38]], t0: 5, t1: 2, axis: "col", depth: 2 },
    { p: [[230, 52], [230, 42], [234, 36], [236, 31]], t0: 4, t1: 2, axis: "row", depth: 2 },
    { p: [[180, 67], [150, 60], [112, 72], [84, 48]], t0: 16, t1: 4, axis: "col", depth: 3 },
  ];

  function bezAt(p: number[][], t: number): [number, number] {
    const u = 1 - t;
    return [
      u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
      u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1],
    ];
  }

  const limbPts: [number, number][] = [], nodes: { x: number; y: number }[] = [];
  LIMBS.forEach(L => {
    for (let i = 0; i <= 60; i++) { const q = bezAt(L.p, i / 60); limbPts.push(q); if (i % 4 === 0) nodes.push({ x: q[0], y: q[1] }); }
  });

  const srng = rng(77), sr = (a: number, b: number) => a + srng() * (b - a);
  const twigs: [number, number, number, number, number][] = [], pads: Pad[] = [];
  const inCrown = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < CW && y < CH && crown[y * CW + x]; };
  const normAng = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

  function grow(x: number, y: number, ang: number, len: number, depth: number) {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    if (!inCrown(x2, y2)) { pads.push({ x, y, r: sr(6, 8) }); return; }
    twigs.push([x, y, x2, y2, depth >= 2 ? 2 : 1]);
    nodes.push({ x: x2, y: y2 });
    if (depth === 0) { pads.push({ x: x2, y: y2, r: sr(8, 12) }); return; }
    pads.push({ x: x2, y: y2, r: sr(6, 8) });
    for (let i = 0; i < 2; i++) {
      let a = normAng(ang + (i === 0 ? -1 : 1) * sr(0.45, 0.85));
      a = a + normAng(-Math.PI / 2 - a) * 0.12;
      grow(x2, y2, a, len * 0.8, depth - 1);
    }
  }

  LIMBS.forEach(L => {
    for (let t = 0.22; t <= 0.98; t += 0.17) {
      const a = bezAt(L.p, t), b = bezAt(L.p, Math.min(1, t + 0.02));
      const tang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      [-1, 1].forEach(s => {
        let ang = tang + s * sr(0.5, 0.95);
        if (Math.sin(ang) > 0.35) ang = -ang;
        grow(a[0], a[1], ang, sr(10, 14), L.depth);
      });
    }
  });

  const covered = (x: number, y: number) => pads.some(p => { const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85); return dx * dx + dy * dy < 0.85; });
  for (let y = 0; y < CH; y += 3) {
    for (let x = 40; x < 290; x += 3) {
      if (!crown[y * CW + x] || hash2(x, y, 91) < 0.12 || covered(x, y)) continue;
      let nb = nodes[0], bd = 1e9;
      for (const n of nodes) { const d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; nb = n; } }
      twigs.push([nb.x, nb.y, x, y, 1]);
      nodes.push({ x, y });
      pads.push({ x, y, r: sr(7, 10) });
    }
  }

  LIMBS.slice(1, -1).forEach(L => {
    for (let t = 0.35; t <= 1.0; t += 0.13) {
      const q = bezAt(L.p, t);
      [-4, 4].forEach(o => { if (inCrown(q[0] + o, q[1])) pads.push({ x: q[0] + o, y: q[1] + sr(-2, 2), r: sr(7, 9), tip: true }); });
    }
  });
  for (let t = 0.88; t <= 1.0; t += 0.05) {
    const q = bezAt(LIMBS[LIMBS.length - 1].p, t);
    pads.push({ x: q[0] - 1, y: q[1] - 1, r: sr(7, 9), tip: true });
  }
  for (let t = 0.8; t <= 1.0; t += 0.07) {
    const q = bezAt(LIMBS[0].p, t);
    pads.push({ x: q[0] + 1, y: q[1] - 1, r: sr(7, 9), tip: true });
  }

  pads.forEach((p, i) => {
    p.id = i;
    const nearLimb = limbPts.some(q => (q[0] - p.x) * (q[0] - p.x) + (q[1] - p.y) * (q[1] - p.y) < 7 * 7);
    p.front = p.tip ? true : !nearLimb && hash2(i, 5, 92) > 0.5;
  });

  function paintPads(list: Pad[], b0: number, rimW: number, lampW: number) {
    const owner: number[] = new Array(CW * CH).fill(-1);
    list.slice().sort((a, b) => b.y - a.y).forEach(p => {
      for (let y = Math.max(0, Math.floor(p.y - p.r * 1.8)); y <= Math.min(CH - 1, Math.ceil(p.y + p.r * 1.8)); y++) {
        for (let x = Math.max(0, Math.floor(p.x - p.r * 1.8)); x <= Math.min(CW - 1, Math.ceil(p.x + p.r * 1.8)); x++) {
          if (!crown[y * CW + x]) continue;
          const dx = (x - p.x) / (p.r * 1.25), dy = (y - p.y) / (p.r * 0.85);
          const e = 0.8 + 0.4 * vnoise(x / 2.3 + p.id! * 7, y / 1.9 + p.id! * 3, 5);
          if (dx * dx + dy * dy < e * e) owner[y * CW + x] = p.id!;
        }
      }
    });
    const tone: number[] = new Array(CW * CH).fill(-1);
    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW; x++) {
        const id = owner[y * CW + x];
        if (id < 0) continue;
        const p = pads[id];
        const above = y > 0 ? owner[(y - 1) * CW + x] : -1;
        const ul1 = y > 0 && x > 0 ? owner[(y - 1) * CW + x - 1] : -1;
        const ul3 = y > 2 && x > 2 ? owner[(y - 3) * CW + x - 3] : -1;
        const below = y < CH - 1 ? owner[(y + 1) * CW + x] : -1;
        const rimTop = Math.max(0, 1 - (y - T0[x]) / 5);
        const lamp = y > 34 ? Math.max(0, 1 - Math.hypot(x - 267, y - 61) / 42) : 0;
        const nx = (x - p.x) / (p.r * 1.25), ny = (y - p.y) / (p.r * 0.85);
        const lp = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + 0.55 * Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny)));
        const jag = (((x * 3 + y * 2) % 4) - 1.5) * 0.045 + (hash2(x, y, 55) - 0.5) * 0.10;
        const pv = (hash2(p.id!, 9, 93) - 0.5) * 0.22;
        let v = b0 + 0.30 * lamb(info[y * CW + x]!) + 1.0 * (lp - 0.55) + pv + jag + rimW * rimTop + lampW * lamp - 0.08 * depthT(x, y);
        if (ul1 === -1) v += 0.20;
        else if (ul1 !== id) v -= 0.18;
        else if (ul3 !== id) v -= 0.10;
        if (above !== -1 && above !== id) v -= 0.16;
        if (below !== id) v -= 0.30;
        const k = v < 0.14 ? 0 : v < 0.34 ? 1 : v < 0.54 ? 2 : v < 0.74 ? 3 : 4;
        tone[y * CW + x] = k;
        px(x, y, 1, 1, LEAF[k]);
      }
    }
    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW - 1; x++) {
        if (tone[y * CW + x] < 0 || tone[y * CW + x + 1] < 0 || hash2(x, y, 72) < 0.97) continue;
        const k = tone[y * CW + x];
        px(x, y, 2, 1, LEAF[k >= 2 ? Math.min(4, k + 1) : Math.max(0, k - 1)]);
      }
    }
  }

  // Lớp lá sau cành
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      if (!crown[y * CW + x]) continue;
      const v = 0.12 + 0.30 * lamb(info[y * CW + x]!) + 0.35 * (leafNoise(x, y) - 0.5) - 0.15 * depthT(x, y);
      px(x, y, 1, 1, LEAF[v < 0.08 ? 0 : v < 0.20 ? 1 : v < 0.34 ? 2 : 3]);
    }
  }
  paintPads(pads.filter(p => !p.front), 0.15, 0.15, 0.2);

  // Thân cây uốn nhẹ, loe gốc
  const trunkCX = (y: number) => 181 + 3 * Math.sin(y / 18);
  const trunkW = (y: number) => (y < 160 ? Math.max(18, 20 + (y - 70) * 0.17) : 35 + Math.pow(y - 160, 1.6) * 0.18);
  for (let y = 56; y < 172; y++) {
    const w = Math.round(trunkW(y));
    const x0 = Math.round(trunkCX(y) - w / 2);
    const lit = Math.round(w * 0.25);
    px(x0, y, w, 1, Palette.trunkDark);
    px(x0 + w - Math.round(w * 0.28), y, Math.round(w * 0.28), 1, Palette.trunkShadow);
    px(x0, y, lit, 1, Palette.trunkMid);
    px(x0, y, Math.round(lit * 0.45), 1, Palette.trunkLight);
  }
  for (let i = 0; i < 26; i++) {
    const t = rr(-0.45, 0.42), y0 = Math.round(rr(66, 168)), len = Math.round(rr(6, 18));
    const col = t > 0.2 ? Palette.trunkShadow : t < -0.2 ? Palette.trunkMid : t < 0.25 ? Palette.trunkShadow : Palette.trunkDark;
    for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) + t * trunkW(y), y, 1, 1, col);
  }
  for (let i = 0; i < 12; i++) {
    const y0 = Math.round(rr(66, 168)), len = Math.round(rr(5, 14));
    for (let y = y0; y < Math.min(y0 + len, 170); y++) px(trunkCX(y) - trunkW(y) / 2 + 0.5, y, 1, 1, Palette.trunkHighlight);
  }

  // Cành chính Bezier
  function limb(p: number[][], t0: number, t1: number, axis: "col" | "row") {
    const spans: Record<number, { minor: number; th: number }> = {};
    for (let i = 0; i <= 400; i++) {
      const t = i / 400, u = 1 - t;
      const x = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0];
      const y = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
      const major = Math.round(axis === "col" ? x : y), minor = axis === "col" ? y : x;
      spans[major] = { minor, th: t0 + (t1 - t0) * Math.pow(t, 0.9) };
    }
    const put = (maj: number, min: number, len: number, col: string) => (axis === "col" ? px(maj, min, 1, len, col) : px(min, maj, len, 1, col));
    Object.keys(spans).forEach(k => {
      const maj = +k, s = spans[maj];
      const lo = Math.round(s.minor - s.th / 2), hi = Math.round(s.minor + s.th / 2), n = hi - lo + 1;
      const edge = n >= 7 ? 2 : 1;
      put(maj, lo, n, Palette.trunkDark);
      put(maj, lo, edge, Palette.trunkMid);
      if (n >= 9) put(maj, lo, 1, Palette.trunkLight);
      put(maj, hi - edge + 1, edge, Palette.trunkShadow);
      if (n >= 5 && hash2(maj, 7, 11) > 0.82) put(maj, lo + Math.floor(n / 2), 1, Palette.trunkShadow);
    });
  }
  LIMBS.forEach(L => limb(L.p, L.t0, L.t1, L.axis));

  // Mắt gỗ & rễ nổi
  ell(176, 130, 2, 3, Palette.trunkShadow);
  px(178, 131, 1, 2, Palette.trunkLight);
  (
    [
      [0.85, Palette.trunkShadow, 2],
      [0.5, Palette.trunkShadow, 1],
      [-0.05, Palette.trunkShadow, 1],
      [-0.45, Palette.trunkLight, 2],
      [-0.85, Palette.trunkMid, 1],
    ] as [number, string, number][]
  ).forEach(([f, col, wd]) => {
    for (let y = 158; y < 172; y++) px(trunkCX(y) + (f * trunkW(y)) / 2, y, wd, 1, col);
  });
  for (let i = 0; i < 14; i++) { rr(150, 178); rr(0, 8); }

  // Lớp lá trước cành
  paintPads(pads.filter(p => p.front), 0.52, 0.45, 0.6);

  function clumpy(x: number, y: number) {
    const cx0 = Math.floor(x / 11), cy0 = Math.floor(y / 7);
    let best: { nx: number; ny: number; d: number } | null = null, bd = 1e9;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const gx = cx0 + i, gy = cy0 + j;
        if (hash2(gx, gy, 41) < 0.35) continue;
        const cell = { x: gx * 11 + hash2(gx, gy, 42) * 8, y: gy * 7 + hash2(gx, gy, 43) * 5, rx: 4 + hash2(gx, gy, 44) * 3, ry: 2.5 + hash2(gx, gy, 45) * 1.5 };
        const nx = (x - cell.x) / cell.rx, ny = (y - cell.y) / cell.ry, d = nx * nx + ny * ny;
        const e = 0.85 + 0.35 * vnoise(x / 1.7 + gx * 3, y / 1.5 + gy * 5, 6);
        if (d < e && d < bd) { bd = d; best = { nx, ny, d }; }
      }
    }
    if (!best) return hash2(x, y, 46) < 0.04 ? LEAF[1] : LEAF[0];
    const v = -0.6 * best.ny - 0.3 * best.nx + 0.3 * (1 - best.d) + (hash2(x, y, 47) - 0.5) * 0.15;
    return v > 0.55 ? LEAF[3] : v > 0.15 ? LEAF[2] : LEAF[1];
  }

  const coverBot: Record<number, number> = {};
  [LIMBS[LIMBS.length - 1], LIMBS[0]].forEach(L => {
    const cover = new Map<number, [number, number]>();
    for (let i = 0; i <= 400; i++) {
      const t = i / 400, q = bezAt(L.p, t), th = L.t0 + (L.t1 - L.t0) * t;
      const x = Math.round(q[0]);
      if (x < 84 || x > 232 || (x > 166 && x < 194)) continue;
      const top = Math.round(q[1] - th / 2), mid = Math.round(q[1] - th * 0.02);
      const prev = cover.get(x);
      if (!prev || mid > prev[1]) cover.set(x, [top - 1, mid]);
    }
    const img = ctx.getImageData(0, 0, 320, CH).data;
    const leafSet = new Set(LEAF);
    const hex = (x: number, y: number) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
    cover.forEach(([top0, mid], x) => {
      let top = top0;
      const bottom = mid + (hash2(x, 7, 17) < 0.35 ? 1 : 0) - (hash2(x, 8, 18) < 0.3 ? 1 : 0);
      let t2 = top;
      for (let k = 1; k <= 6 && top - k > 0; k++) if (leafSet.has(hex(x, top - k))) { t2 = top - k + 1; break; }
      top = t2;
      coverBot[x] = bottom;
      for (let y = top; y <= bottom; y++) px(x, y, 1, 1, clumpy(x, y));
    });
  });

  {
    const xl = 166, xr = 194, yl = coverBot[xl - 1] ?? coverBot[xl - 2], yr = coverBot[xr + 1] ?? coverBot[xr + 2];
    for (let x = xl - 2; x <= xr + 2; x++) {
      const f = (x - xl) / (xr - xl), bot = Math.round(yl + (yr - yl) * Math.min(1, Math.max(0, f))) + (hash2(x, 9, 25) < 0.3 ? 1 : 0);
      for (let y = bot - 9; y <= bot; y++) px(x, y, 1, 1, clumpy(x, y));
    }
  }
  {
    const img = ctx.getImageData(0, 0, 320, CH).data, bright = new Set([LEAF[2], LEAF[3], LEAF[4]]);
    const hex = (x: number, y: number) => "#" + [0, 1, 2].map(k => img[(y * 320 + x) * 4 + k].toString(16).padStart(2, "0")).join("");
    for (let x = 146; x <= 200; x++) {
      for (let y = 40; y <= 58; y++) {
        if (!bright.has(hex(x, y))) continue;
        px(x, y, 1, 1, clumpy(x, y));
      }
    }
  }

  px(trunkCX(171) - trunkW(171) / 2, 171, Math.round(trunkW(171)), 1, Palette.trunkShadow);
  px(189, 66, 1, 5, Palette.trunkDark);
  px(189, 71, 1, 2, Palette.trunkShadow);
  const top = T0.map(y => (y < 0 ? -1 : y + TREE_DY));
  return (treeArt = { cv, top });
}

/** Hình cây lớn (canvas 320×180 theo toạ độ gốc) và độ dời khi đặt vào cảnh — trang /design dùng để thử bóng đổ. */
export function treeSilhouette(): { cv: HTMLCanvasElement; dx: number; dy: number } {
  return { cv: getTreeArt().cv, dx: TREE_DX, dy: TREE_DY };
}

/** Cây lớn với tán tô theo cảnh (PRD v6.18): một khối, texture nhúm lá, màu theo CANOPY_LOOK — cache theo cảnh. */
const sceneTree = new Map<TreeScene, HTMLCanvasElement>();
function treeArtFor(sc: TreeScene): HTMLCanvasElement {
  const hit = sceneTree.get(sc);
  if (hit) return hit;
  const src = getTreeArt().cv, cv = document.createElement("canvas");
  cv.width = src.width; cv.height = src.height;
  const ctx = cv.getContext("2d")!, h = 72;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, W, h), d = img.data;
  const hex = (i: number) => "#" + [0, 1, 2].map(k => d[i * 4 + k].toString(16).padStart(2, "0")).join("");
  const leaf = new Uint8Array(W * h), solid = new Uint8Array(W * h);
  for (let i = 0; i < W * h; i++) if (d[i * 4 + 3] === 255) { solid[i] = 1; if (LEAF_CLASSIC.includes(hex(i))) leaf[i] = 1; }
  const look = CANOPY_LOOK[sc], tone = canopyTones(leaf, solid, W, h, look);
  const rgb = look.palette.map(c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)));
  for (let i = 0; i < W * h; i++) if (tone[i] >= 0) [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = rgb[tone[i]];
  ctx.putImageData(img, 0, 0);
  sceneTree.set(sc, cv);
  return cv;
}

export function drawTreeFg(c: Ctx, sc: TreeScene, art?: HTMLCanvasElement) {
  const t = getTreeArt();
  c.drawImage(art ?? treeArtFor(sc), TREE_DX, TREE_DY);
  if (sc === "glacier") {
    t.top.forEach((y, x) => {
      if (y >= 0) {
        const d = 2 + ((x * 7) % 5 > 2 ? 1 : 0);
        R(c, x + TREE_DX, y, 1, d, "#f6fbff");
        R(c, x + TREE_DX, y, 1, 1, "#ffffff");
        R(c, x + TREE_DX, y + d, 1, 1, "#b8cee6");
      }
    });
  }
}

export function drawApples(c: Ctx) {   // táo chín to (8×7) trên tán cây — vẽ ở lớp trên cùng, đè lên dây xích đu
  [[94, 34], [116, 24], [130, 46], [150, 30], [166, 46], [210, 38], [226, 30]].forEach(([x0, y0]) => {
    const x = x0 + 12, y = y0 + 6;
    R(c, x + 3, y - 3, 1, 3, "#422823");
    R(c, x + 4, y - 3, 3, 2, "#2f634d");
    R(c, x + 5, y - 4, 2, 1, "#85c260");
    R(c, x + 1, y, 6, 7, "#cc3b3b");
    R(c, x, y + 1, 8, 5, "#cc3b3b");
    R(c, x + 3, y, 2, 1, "#7d222c");
    R(c, x + 1, y + 1, 2, 2, "#ff9682");
    R(c, x + 1, y + 1, 1, 1, "#fff4d6");
    R(c, x + 1, y + 3, 1, 1, "#ff9682");
    R(c, x + 6, y + 3, 1, 3, "#7d222c");
    R(c, x + 2, y + 6, 4, 1, "#7d222c");
    R(c, x + 5, y + 5, 1, 1, "#7d222c");
  });
}
