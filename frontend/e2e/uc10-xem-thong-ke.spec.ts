import { expect, test } from "@playwright/test";

test.describe("UC.10 Xem Thống kê (Lộc)", () => {
  test.fixme("AC-10.1 hiện phút tập trung, Pomodoro hoàn thành, biểu đồ, bảng phiên", async ({ page }) => {
    await page.goto("/");
  });
  test.fixme("AC-10.2 chọn 30 ngày thì cập nhật", async ({ page }) => {
    await page.goto("/");
  });
  test("AC-10.3 thống kê nằm trong Tài khoản: chưa đăng nhập chỉ hiện form đăng nhập, /stats cũ chuyển về /account (v6.19)", async ({ page }) => {
    await page.goto("/stats");
    await expect(page).toHaveURL(/\/account#thong-ke$/);
    await expect(page.getByRole("heading", { name: "Đăng nhập", level: 1 })).toBeVisible();
    await expect(page.getByText("Đăng nhập để đồng bộ phòng giữa các thiết bị và xem thống kê.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Thống kê học tập" })).toHaveCount(0);
  });
});
