import { expect, test } from "@playwright/test";

/** Trang /dev/sprites (docs/ENGINE-REFACTOR.md, Bước 1): đủ 18 đồ vật, mỗi đồ có hình, xuất được PNG. */
test.describe("Trang xem đồ vật (dev)", () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "chỉ kiểm ở desktop"); });

  test("vẽ đủ 18 đồ vật, đổi trạng thái được, xuất PNG", async ({ page }) => {
    await page.goto("/dev/sprites");
    await expect(page.getByTestId("count")).toHaveText("18 đồ vật", { timeout: 30000 });
    await expect(page.locator("figure[data-item]")).toHaveCount(18);

    const blank = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("figure[data-item]")].filter((f) => {
        const cv = f.querySelector("canvas")!;
        const d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return false;
        return true;
      }).map((f) => f.dataset.item));
    expect(blank).toEqual([]);

    // Tivi tắt và bật phải khác nhau
    const tv = () => page.evaluate(() => {
      const cv = document.querySelector<HTMLCanvasElement>('figure[data-item="tv"] canvas')!;
      return cv.toDataURL();
    });
    await page.getByRole("button", { name: "Đang chạy" }).click();   // dừng hoạt hoạ để so
    const onImg = await tv();
    await page.getByRole("button", { name: "Tắt", exact: true }).click();
    expect(await tv()).not.toBe(onImg);

    const download = page.waitForEvent("download");
    await page.locator('figure[data-item="candle"]').getByRole("button", { name: "Xuất PNG" }).click();
    expect((await download).suggestedFilename()).toBe("candle-tat-x4.png");
  });
});
