import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "@playwright/test";
import { openRoom } from "./engineHarness";
import type { HookWindow } from "./focuspaceHook";
import { artSource, captureArt, type Shots } from "../src/engine/tools/capture";
import type { ItemArt } from "../src/engine/data/types";

/**
 * Công cụ chuyển đồ vật sang dữ liệu hình (docs/ENGINE-REFACTOR.md, Bước 2): vẽ từng trạng thái bằng hàm vẽ đang có
 * của engine (hook paintItem), đọc điểm ảnh, viết frontend/src/engine/data/items/<mã>.ts.
 * Chỉ chạy khi đặt CAPTURE:  $env:CAPTURE="candle,books"; npx playwright test e2e/capture-items.spec.ts --project=desktop
 * Mỗi đồ vật khai báo các trạng thái cần chụp: số nhịp mỗi khung (ticks) và nhịp f + dữ liệu để vẽ từng khung.
 */
type Recipe = { extra?: Pick<ItemArt, "light">; variants?: Record<string, Record<string, unknown>>; states: Record<string, { ticks: number; shots: { f: number; data?: Record<string, unknown> }[] }> };

type St = Recipe["states"][string];
const anim = (ticks: number, n: number, data: Record<string, unknown> = {}): St => ({ ticks, shots: Array.from({ length: n }, (_, i) => ({ f: i * ticks, data })) });
const still = (data: Record<string, unknown> = {}): St => ({ ticks: 0, shots: [{ f: 0, data }] });
const OFF = still({ on: false });
const NOFX = { on: true, fx: false };   // phần đổi theo giờ / ngẫu nhiên vẽ ở ITEM_FX trong engine, không chụp

const RECIPES: Record<string, Recipe> = {
  // Bước 4a
  tv: { states: { on: still(NOFX), off: OFF } },
  radio: { states: { on: anim(1, 12, { on: true }), off: OFF } },
  diffuser: { states: { on: anim(1, 6, { on: true }), off: OFF } },
  musicbox: { states: { on: anim(1, 24, { on: true }), off: OFF } },
  fan: { states: { on: still(NOFX), off: OFF } },
  vinyl: { states: { default: still(NOFX) } },   // bật hay tắt cùng hình, chấm sáng ở ITEM_FX
  lamp: { states: { on: still({ on: true }), off: OFF } },   // theo đèn của phòng (state.lampOn)
  cup: { states: { default: anim(8, 2) } },
  clock: { states: { default: still(NOFX) } },
  frame: { states: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`art${i}`, still({ art: i })])) },
  plant: { states: { default: still() } },
  cactus: { states: { default: still() } },
  catbed: { states: { default: still() } },
  bigplant: { states: { default: still() } },
  // Bước 2
  candle: {
    states: { lit: { ticks: 2, shots: [{ f: 0 }, { f: 2 }] } },
    extra: { light: { x: 3, y: 1, hole: { r: 14, a: 0.85 }, glow: { r: 11, rgb: "255,170,80", a: 0.24 }, flicker: true } },   // phần không chụp được: ghép thêm vào file
  },
  books: { states: { default: { ticks: 0, shots: [{ f: 0 }] } } },
  cat: {   // dáng mèo: areas/items-audio/engine/catPose.ts; mỗi dáng 2 khung thở (12 nhịp/khung); biến thể = màu lông
    variants: { "0": { coat: 0 }, "1": { coat: 1 }, "2": { coat: 2 } },
    states: Object.fromEntries(([
      ["sleep", { on: false }], ["sleepZzz", { on: true }],
      ["wakeHalf", { on: true, wake: 0 }], ["wakeOpen", { on: true, wake: 2 }], ["wakeMeow", { on: true, wake: 5 }],
    ] as const).map(([name, data]) => [name, { ticks: 12, shots: [{ f: 0, data }, { f: 12, data }] }])),
  },
};

test("chụp đồ vật thành dữ liệu hình", async ({ page }) => {
  const list = (process.env.CAPTURE ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  test.skip(test.info().project.name !== "desktop" || !list.length, "chỉ chạy khi đặt CAPTURE=<mã,...>, ở desktop");
  await openRoom(page);
  for (const type of list) {
    const r = RECIPES[type];
    if (!r) throw new Error(`Chưa có cách chụp cho "${type}" trong RECIPES`);
    const shots: Shots = {};
    for (const [v, vdata] of Object.entries(r.variants ?? { "": {} })) {
      shots[v] = {};
      for (const [name, st] of Object.entries(r.states)) {
        const frames = await page.evaluate(([type, list]) => list.map(({ f, data }) => {
          const cv = document.createElement("canvas");
          (window as unknown as HookWindow).__focuspace.paintItem(cv, type, data, f);
          const img = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height);
          return { width: img.width, height: img.height, data: Array.from(img.data) };
        }), [type, st.shots.map((s) => ({ f: s.f, data: { ...vdata, ...s.data } }))] as const);
        shots[v][name] = { ticks: st.ticks, frames };
      }
    }
    const art: ItemArt = { ...captureArt(type, shots), ...r.extra };
    const file = fileURLToPath(new URL(`../src/engine/data/items/${type}.ts`, import.meta.url));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file,artSource(art, `Hình "${type}" chụp từ hàm vẽ cũ bằng e2e/capture-items.spec.ts. Sửa hình: sửa các hàng ký tự (1 ký tự = 1 pixel) hoặc bảng màu.`));
    console.log(`Đã viết ${file}`);
  }
});
