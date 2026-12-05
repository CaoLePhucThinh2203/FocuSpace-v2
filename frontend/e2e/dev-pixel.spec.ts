import { expect, test } from "@playwright/test";

/** Trang /dev/pixel (docs/ART-UPGRADE.md): tô một ô thì file TS xuất ra đổi theo, hoàn tác được, nháp còn sau khi tải lại. */
test.describe("Trang vẽ đồ vật (dev)", () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "chỉ kiểm ở desktop"); });

  test("tô ô đầu tiên của chồng sách, hoàn tác, giữ nháp", async ({ page }) => {
    await page.goto("/dev/pixel");
    await page.evaluate(() => localStorage.removeItem("focuspace.dev.pixel"));
    await page.reload();
    await page.getByLabel("Đồ vật").selectOption("books");
    const source = page.getByTestId("source");
    const firstRow = async () => (await source.inputValue()).match(/"frames": \[\s*\[\s*"([^"]*)"/)![1];
    const before = await firstRow();
    expect(before).toHaveLength(14);

    const ch = before[0] === "." ? "a" : ".";   // tô ô (0, 0) thành ký tự khác
    if (ch === ".") await page.getByRole("button", { name: "Tẩy (E)" }).click();
    else await page.getByRole("button", { name: "Màu a", exact: true }).click();
    const grid = page.getByTestId("grid");
    await grid.click({ position: { x: 5, y: 5 } });
    expect(await firstRow()).toBe(ch + before.slice(1));

    await page.reload();
    await page.getByLabel("Đồ vật").selectOption("books");
    expect(await firstRow()).toBe(ch + before.slice(1));

    await page.getByRole("button", { name: "Bỏ bản nháp (về hình trong code)" }).click();
    expect(await firstRow()).toBe(before);
    await page.getByRole("button", { name: "Hoàn tác" }).click();
    expect(await firstRow()).toBe(ch + before.slice(1));
    await page.getByRole("button", { name: "Bỏ bản nháp (về hình trong code)" }).click();
  });
});
