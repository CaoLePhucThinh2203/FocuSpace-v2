import { expect, test } from "@playwright/test";
import { openRoom, renderFrames, type StatePatch } from "./engineHarness";

/**
 * Ảnh mẫu Căn phòng (docs/ENGINE-REFACTOR.md, Bước 0): mỗi bước tách engine phải khớp từng pixel.
 * Cập nhật ảnh mẫu (chỉ khi chủ ý đổi hình): npx playwright test e2e/engine-golden.spec.ts --project=desktop --update-snapshots
 */
// Trạng thái theo cấu trúc của engine: phòng học ở cấp ngoài cùng (weather, curtain, fireOn, lampOn), Phòng ngủ trong `bed`.
type Bed = { weather: string; curtain: string; lampOn: boolean; items: { type: string; coat?: number }[] };
type S = { room: string; weather: string; curtain: string; fireOn: boolean; lampOn: boolean; bed: Bed; out: { scene: string } };
const FRAMES = 60;
// Hai cây nến gần nhau (quầng sáng chồng lên nhau) và một cây đứng riêng
const CANDLES = [[60, 140], [68, 142], [250, 150]].map(([x, y], i) => ({ id: `nen${i}`, type: "candle", x, y, on: true, vol: 0.5, track: 0 }));

const CASES: [string, StatePatch][] = [
  ["study-mac-dinh", () => {}],
  ...(["clear", "rain", "storm", "sunset"] as const).map((w): [string, StatePatch] =>
    [`study-${w}`, (s) => { Object.assign(s, { weather: w, curtain: "open" }); }]),
  ["study-toi", (s) => { Object.assign(s, { curtain: "closed", lampOn: false, fireOn: false }); }],
  ...(["stars", "rain", "wind"] as const).map((w): [string, StatePatch] =>
    [`bed-${w}`, (s) => { (s as S).room = "bed"; (s as S).bed.weather = w; (s as S).bed.curtain = "open"; }]),
  ["bed-toi", (s) => { (s as S).room = "bed"; Object.assign((s as S).bed, { curtain: "closed", lampOn: false }); }],
  ...([1, 2] as const).map((coat): [string, StatePatch] =>
    [`bed-meo-long-${coat}`, (s) => { (s as S).room = "bed"; (s as S).bed.items.filter((i) => i.type === "cat").forEach((i) => { i.coat = coat; }); }]),
  // Bước 3: nến (nguồn sáng của đồ vật) và rèm che một nửa (quạt sáng lọt qua rèm)
  ["study-nen-rem-nua", (s) => { Object.assign(s, { weather: "rain", curtain: "half", lampOn: false }); (s as unknown as { items: object[] }).items.push(...CANDLES); }],
  ["bed-nen-rem-nua", (s) => { (s as S).room = "bed"; Object.assign((s as S).bed, { weather: "stars", curtain: "half", lampOn: false }); (s as S).bed.items.push(...CANDLES); }],
  ...(["city", "forest", "beach", "glacier", "hill"] as const).map((sc): [string, StatePatch] =>
    [`out-${sc}`, (s) => { (s as S).room = "out"; (s as S).out.scene = sc; }]),
];

test.describe("Ảnh mẫu Căn phòng (ENGINE-REFACTOR Bước 0)", () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "chỉ chụp ở desktop"); });

  for (const [name, patch] of CASES) {
    test(name, async ({ page }) => {
      await openRoom(page, patch);
      await renderFrames(page, FRAMES);
      await expect(page.locator("#room")).toHaveScreenshot(`${name}.png`, { maxDiffPixels: 0, threshold: 0 });
    });
  }
});
