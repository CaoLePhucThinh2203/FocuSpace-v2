import { test } from "@playwright/test";
import { openRoom, type StatePatch } from "./engineHarness";
import type { HookWindow } from "./focuspaceHook";

/**
 * Đo thời gian vẽ một khung hình (tick) của engine, CPU chậm 4× (docs/ENGINE-REFACTOR.md, Bước 0, mục 7).
 * Chỉ chạy khi đặt PERF=1:  $env:PERF=1; npx playwright test e2e/engine-perf.spec.ts --project=desktop
 */
const ROOMS: [string, StatePatch][] = [
  ["Phòng học", () => {}],
  ["Phòng ngủ", (s) => { s.room = "bed"; }],
  ["Sân vườn (Thành phố)", (s) => { s.room = "out"; (s.out as { scene: string }).scene = "city"; }],
];
const N = 300;

test.describe("Hiệu năng engine (ENGINE-REFACTOR Bước 0)", () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== "desktop" || !process.env.PERF, "chỉ đo khi PERF=1, ở desktop");
  });

  for (const [name, patch] of ROOMS) {
    test(name, async ({ page }) => {
      await openRoom(page, patch);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const r = await page.evaluate((n) => {
        const f = (window as unknown as HookWindow).__focuspace;
        f.renderFrames(30);   // làm nóng
        const ts: number[] = [];
        for (let i = 0; i < n; i++) { const t0 = performance.now(); f.renderFrames(1, false); ts.push(performance.now() - t0); }
        ts.sort((a, b) => a - b);
        const avg = ts.reduce((a, b) => a + b, 0) / n;
        return { avg: +avg.toFixed(2), p50: +ts[Math.floor(n * 0.5)].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2), max: +ts[n - 1].toFixed(2) };
      }, N);
      console.log(`PERF ${name}: tb ${r.avg} ms, p50 ${r.p50} ms, p95 ${r.p95} ms, max ${r.max} ms (${N} khung, CPU chậm 4×)`);
    });
  }
});
