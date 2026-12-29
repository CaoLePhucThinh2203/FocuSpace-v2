import { expect, test, type Page } from "@playwright/test";
import { ITEM_TYPES } from "@focuspace/shared";
import type { HookWindow } from "./focuspaceHook";

/** API giả giữ ví trong bộ nhớ: thử giao diện mà không tạo tài khoản. Luật ở server có integration test riêng (backend/test/shop.test.ts). */
async function mockApi(page: Page, start: { balance: number; owned?: string[] } | null) {
  const w = start && { balance: start.balance, owned: start.owned ?? [] };
  const items = ITEM_TYPES.map((t) => ({
    code: t.code, name: t.name, description: t.description, group: t.group, width: t.width, height: t.height,
    rooms: [...(t.inStudy ? ["study"] : []), ...(t.inBed ? ["bed"] : [])], defaultVol: t.defaultVol, removable: t.removable, price: t.price,
  }));
  if (w) await page.addInitScript(() => localStorage.setItem("focuspace.session", "1"));
  await page.route("**/api/v1/**", (r) => {
    const path = new URL(r.request().url()).pathname.replace("/api/v1", "");
    const json = (status: number, body: unknown) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/catalog/items") return json(200, { items });
    if (path === "/telemetry/batch") {
      const poms = (r.request().postDataJSON() as { pomodoros: { mode: string; outcome: string; plannedSec: number }[] }).pomodoros;
      if (w) for (const p of poms) if (p.mode === "focus" && p.outcome === "completed") w.balance += p.plannedSec / 60;
      return json(202, { accepted: {} });
    }
    if (!w) return json(401, { error: { code: "UNAUTHENTICATED", message: "Bạn cần đăng nhập." } });
    if (path === "/auth/refresh") return json(200, { accessToken: "t", expiresIn: 900, user: { id: "u1", email: "a@example.test", displayName: "Thử", createdAt: "2026-12-01T00:00:00.000Z" } });
    if (path === "/me/wallet") return json(200, w);
    if (path === "/me/items") {
      const { code } = r.request().postDataJSON() as { code: string };
      w.balance -= ITEM_TYPES.find((t) => t.code === code)!.price; w.owned.push(code);
      return json(201, w);
    }
    return json(404, { error: { code: "NOT_FOUND", message: "" } });
  });
}
const openRoom = async (page: Page) => {
  await page.goto("/room");
  await page.waitForFunction(() => !!(window as unknown as HookWindow).__focuspace);
};

test.describe("UC.13 Cửa hàng coin", () => {
  test("AC-13.2 mua ở Cửa hàng: bấm món để xem thử trong phòng rồi mua, thẻ đổi thành Đã có", async ({ page }) => {
    await mockApi(page, { balance: 200 });
    await page.goto("/library");
    await page.getByRole("tab", { name: "Cửa hàng" }).click();
    await page.getByRole("button", { name: /^Tivi cũ/ }).click();
    await expect(page.getByRole("img", { name: "Tivi cũ đặt trong Phòng học" })).toBeVisible();
    await expect(page.getByText("Mua xong bạn còn 50 coin.")).toBeVisible();
    await page.getByRole("button", { name: "Mua Tivi cũ" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Đã mua Tivi cũ" })).toBeVisible();
    await page.goBack();   // món đang xem nằm ở URL
    await expect(page.getByRole("button", { name: /^Tivi cũ.*Đã có/ })).toBeFocused();
    await page.getByRole("button", { name: /^Quạt bàn.*Thiếu 100/ }).click();
    await expect(page.getByText("Còn thiếu 100 coin")).toBeVisible();
    await expect(page.getByText("Khoảng 4 phiên Focus 25 phút nữa.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mua Quạt bàn" })).toHaveCount(0);
  });

  test("khách thấy giá và lời mời đăng nhập, không có nút mua", async ({ page }) => {
    await mockApi(page, null);
    await page.goto("/library");
    await page.getByRole("link", { name: "Xem Mèo ngồi ở cửa hàng" }).click();
    await expect(page.getByRole("link", { name: "Đăng nhập để mua" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Mua / })).toHaveCount(0);
    await page.getByRole("button", { name: "Phòng ngủ" }).click();
    await expect(page.getByRole("img", { name: "Mèo ngồi đặt trong Phòng ngủ" })).toBeVisible();
  });

  test("AC-13.4 mua ngay trong khay ở Căn phòng rồi đặt được đồ", async ({ page }) => {
    await mockApi(page, { balance: 150 });
    await openRoom(page);
    await page.locator('#toolbar [data-tray="sound"]').click();
    await page.getByRole("button", { name: "Tivi cũ đang khóa, giá 150 coin" }).click();
    await expect(page.getByText("Bạn có 150 coin, mua xong còn 0.")).toBeVisible();
    await page.getByRole("button", { name: "Mua 150 coin" }).click();
    await page.getByRole("button", { name: "Thêm Tivi cũ" }).click();
    expect(await page.evaluate(() => (window as unknown as HookWindow).__focuspace.state.items.some((i) => i.type === "tv"))).toBe(true);
  });

  test("AC-13.5 khách bấm món khóa trong khay: báo đăng nhập, không đặt được", async ({ page }) => {
    await mockApi(page, null);
    await openRoom(page);
    await page.locator('#toolbar [data-tray="decor"]').click();
    await page.getByRole("button", { name: /^Xương rồng đang khóa/ }).click();
    await expect(page.getByText("Đăng nhập ở trang Tài khoản để tích coin và mua đồ.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Mua 50 coin" })).toBeDisabled();
  });

  test("AC-13.1 xong phiên Focus thì báo số coin vừa được", async ({ page }) => {
    await page.clock.install();
    await mockApi(page, { balance: 0 });
    await openRoom(page);
    await page.locator("#pomoMiniBtn").click();
    await page.clock.runFor(1000);
    await page.clock.fastForward(25 * 60_000);
    await page.clock.runFor(500);
    await expect(page.getByRole("status").filter({ hasText: "bạn được 25 coin" })).toBeVisible();
  });
});
