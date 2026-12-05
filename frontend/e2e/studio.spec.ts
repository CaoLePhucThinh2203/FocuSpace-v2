import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { openRoom, renderFrames } from "./engineHarness";

/** Xưởng vẽ (FR-PAGE-09, AC-12.7, AC-12.8): vẽ đầu nhân vật, dùng cho phòng, xuất / nhập file .ts. */
const KEYS = ["focuspace.studio.draft", "focuspace.character.v1"];

async function freshStudio(page: Page) {
  await page.goto("/studio");
  await page.evaluate((ks) => ks.forEach((k) => localStorage.removeItem(k)), KEYS);
  await page.reload();
}
/** Tẩy ô (10, 0) của hình "Mắt mở" (tóc) để có thay đổi nhìn thấy được. */
async function eraseHairPixel(page: Page) {
  await page.getByRole("button", { name: "Tẩy (E)" }).click();
  await page.getByTestId("grid").click({ position: { x: 10 * 24 + 5, y: 5 } });
}
async function roomShot(page: Page) {
  await openRoom(page);
  await renderFrames(page, 60);
  return page.locator("#room").screenshot();
}

test.describe("Xưởng vẽ nhân vật", () => {
  test("có trên menu, bên phải Giới thiệu & Liên hệ", async ({ page }) => {
    await page.goto("/");
    const width = page.viewportSize()!.width;
    if (width < 768) await page.getByRole("button", { name: "Mở menu các trang" }).click();
    const links = page.locator(width < 768 ? "#site-menu a" : "header ul[aria-label='Các trang'] a");
    await expect(links.last()).toHaveText("Xưởng vẽ");
    await expect(links.nth(-2)).toHaveText("Giới thiệu & Liên hệ");
    await links.last().click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByRole("heading", { name: "Xưởng vẽ", level: 1 })).toBeVisible();
  });

  test.describe("desktop", () => {
    test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "chỉ kiểm ở desktop"); });

    test("AC-12.7 vẽ rồi dùng cho phòng: Căn phòng vẽ đầu mới; về mặc định thì như cũ", async ({ page }) => {
      await freshStudio(page);
      const before = await roomShot(page);

      await freshStudio(page);
      await expect(page.getByTestId("room-head")).toContainText("nhân vật mặc định");
      const apply = page.getByRole("button", { name: "Dùng cho phòng của tôi" });
      await expect(apply).toBeDisabled();
      await eraseHairPixel(page);
      await apply.click();
      await expect(page.getByTestId("room-head")).toContainText("nhân vật của bạn");
      const custom = await roomShot(page);
      expect(custom.equals(before)).toBe(false);

      await page.goto("/studio");
      await page.getByRole("button", { name: "Về nhân vật mặc định" }).click();
      await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
      await expect(page.getByTestId("room-head")).toContainText("nhân vật mặc định");
      expect(await page.evaluate(() => localStorage.getItem("focuspace.character.v1"))).toBeNull();
      expect((await roomShot(page)).equals(before)).toBe(true);
    });

    test("AC-12.8 xuất file .ts rồi nhập lại đúng hình; file lạ bị từ chối", async ({ page }) => {
      await freshStudio(page);
      await eraseHairPixel(page);
      const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Xuất file .ts" }).click()]);
      expect(dl.suggestedFilename()).toBe("nhan-vat-focuspace.ts");
      const text = await readFile((await dl.path())!, "utf8");
      expect(text).toContain("export const head: ItemArt = ");

      await page.getByRole("button", { name: "Bỏ thay đổi" }).click();
      const input = page.getByLabel("Chọn file nhân vật");
      await input.setInputFiles({ name: "hong.ts", mimeType: "text/plain", buffer: Buffer.from("alert(1)") });
      await expect(page.getByRole("alert")).toContainText("Không đọc được file");
      await expect(page.getByRole("button", { name: "Dùng cho phòng của tôi" })).toBeDisabled();

      await input.setInputFiles({ name: "nhan-vat-focuspace.ts", mimeType: "text/plain", buffer: Buffer.from(text) });
      await expect(page.getByRole("status")).toContainText("Đã mở file nhan-vat-focuspace.ts");
      await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("focuspace.character.v1")!) as { states: { open: { frames: string[][] } } });
      expect(saved.states.open.frames[0][0][10]).toBe(".");
    });
  });
});
