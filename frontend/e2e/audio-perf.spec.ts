import { expect, test, type Page } from "@playwright/test";
import type { HookWindow } from "./focuspaceHook";

/**
 * Dựng âm thanh không làm đứng hình (PRD v6.16): âm nền dựng ở Web Worker, chỉ dựng âm đang dùng.
 * Trước v6.16: cú nhấp đầu chặn luồng chính 0,6–1,9 giây nhiều lần liền, đổi thời tiết lần đầu chặn tới 2,6 giây.
 */
const LONG_MS = 200;
const idle = (page: Page) => page.evaluate(() => (window as unknown as HookWindow).__focuspace.bedIdle());

test.describe("Âm thanh không làm giật hình (PRD v6.16)", () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "đo một lần ở desktop (Chromium)"); });

  test("bật âm thanh, đổi thời tiết, đổi phòng, đổi khung cảnh: không tác vụ nào chặn quá 200 ms", async ({ page }) => {
    test.setTimeout(90000);
    await page.goto("/room");
    await page.waitForFunction(() => !!(window as unknown as HookWindow).__focuspace);
    await page.evaluate(() => {
      const w = window as unknown as { __long: number[] };
      w.__long = [];
      new PerformanceObserver(l => l.getEntries().forEach(e => w.__long.push(Math.round(e.duration)))).observe({ type: "longtask" });
    });

    await page.mouse.click(5, 5);   // cú nhấp đầu: bật âm thanh, dựng các âm nền đang dùng
    await expect.poll(() => page.evaluate(() => (window as unknown as HookWindow).__focuspace.bedCache.size), { timeout: 30000 }).toBeGreaterThan(0);
    await idle(page);

    await page.getByRole("button", { name: "Cửa sổ · thời tiết & rèm" }).click();
    for (const w of ["storm", "sunset", "clear", "rain"]) { await page.locator(`.pop [data-w="${w}"]`).click(); await idle(page); }
    await page.keyboard.press("Escape");

    await page.evaluate(() => (window as unknown as HookWindow).__focuspace.switchRoom("out"));
    for (const s of ["beach", "hill", "glacier"]) { await page.evaluate(id => (window as unknown as HookWindow).__focuspace.setScene(id), s); await idle(page); }
    await page.waitForTimeout(500);

    const long = await page.evaluate(() => (window as unknown as { __long: number[] }).__long);
    expect(Math.max(0, ...long), `tác vụ dài (ms): ${long.join(", ")}`).toBeLessThan(LONG_MS);

    // chỉ giữ âm đang dùng + 1 âm vừa nghe: không còn giữ cả 5 khung cảnh
    const keys = await page.evaluate(() => [...(window as unknown as HookWindow).__focuspace.bedCache.keys()]);
    expect(keys.filter(k => k.startsWith("scenes.")).length, keys.join(" ")).toBeLessThanOrEqual(2);
    expect(keys).toContain("scenes.glacier");
    expect(keys).toContain("beds.rain");
  });
});
