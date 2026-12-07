import { expect, test, type Page } from "@playwright/test";
import { openRoom, renderFrames } from "./engineHarness";
import { DEFAULT_CHARACTER } from "../src/engine/data/characters/defaultCharacter";

/** Xưởng vẽ (FR-PAGE-09, AC-12.7, AC-12.8): vẽ 3 hình nhân vật theo phòng, dùng cho phòng, chép / dán code nhân vật. */
const KEYS = ["focuspace.studio.draft", "focuspace.character.v2"];
type Room = "study" | "garden" | "bed";
const ROOMS: Room[] = ["study", "garden", "bed"];
const HEIGHT: Record<Room, number> = { study: 44, garden: 68, bed: 24 };
/** Ô có màu đầu tiên (quét từ trên xuống) của khung đầu, trạng thái đầu trong nhân vật mặc định: phần đầu, nhìn thấy được trong phòng. */
function firstPixel(part: Room): [number, number] {
  const rows = Object.values(DEFAULT_CHARACTER[part].states)[0].frames[0];
  const y = rows.findIndex((row) => /[^.]/.test(row));
  return [rows[y].search(/[^.]/), y];
}
const PIXEL = Object.fromEntries(ROOMS.map((r) => [r, firstPixel(r)])) as Record<Room, [number, number]>;

async function freshStudio(page: Page) {
  await page.goto("/studio");
  await page.evaluate((ks) => ks.forEach((k) => localStorage.removeItem(k)), KEYS);
  await page.reload();
}
/** Chọn hình rồi tẩy một ô nhìn thấy được trong phòng (khung đầu của trạng thái đầu). */
async function erasePixel(page: Page, part: Room) {
  const select = page.getByLabel("Hình nhân vật");
  await select.selectOption(part);
  await expect(select).toHaveValue(part);
  await expect(page.getByTestId("grid")).toHaveAttribute("height", String(HEIGHT[part] * 24));
  await page.getByRole("button", { name: "Tẩy (E)" }).click();
  const [x, y] = PIXEL[part];
  await page.getByTestId("grid").click({ position: { x: x * 24 + 5, y: y * 24 + 5 } });
}
async function roomShot(page: Page, room: Room = "study") {
  await openRoom(page, (s) => { (s as { room: string }).room = room === "garden" ? "out" : room; });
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

    for (const part of ROOMS) {
      test(`AC-12.7 vẽ hình ${part} rồi dùng cho phòng: chỉ phòng đó đổi; về mặc định thì như cũ`, async ({ page }) => {
        await freshStudio(page);
        const before = {} as Record<Room, Buffer>;
        for (const r of ROOMS) before[r] = await roomShot(page, r);

        await freshStudio(page);
        await expect(page.getByTestId("room-head")).toContainText("nhân vật mặc định");
        const apply = page.getByRole("button", { name: "Dùng cho phòng của tôi" });
        await expect(apply).toBeDisabled();
        await erasePixel(page, part);
        await apply.click();
        await expect(page.getByTestId("room-head")).toContainText("nhân vật của bạn");
        for (const r of ROOMS) expect((await roomShot(page, r)).equals(before[r]), r).toBe(r !== part);

        await page.goto("/studio");
        await page.getByRole("button", { name: "Về nhân vật mặc định" }).click();
        await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
        await expect(page.getByTestId("room-head")).toContainText("nhân vật mặc định");
        expect(await page.evaluate(() => localStorage.getItem("focuspace.character.v2"))).toBeNull();
        expect((await roomShot(page, part)).equals(before[part])).toBe(true);
      });
    }

    test("đường mốc phòng hiện theo hình đang chọn, tắt được; Phòng ngủ có khung xem trước xoay sẵn", async ({ page }) => {
      await freshStudio(page);
      const legend = page.getByRole("list", { name: "Đường mốc phòng" });
      await expect(legend).toContainText("Mặt bàn");
      await expect(page.getByTestId("room-preview")).toHaveCount(0);   // chỉ Phòng ngủ có khung "Như trong phòng"
      const select = page.getByLabel("Hình nhân vật");
      await select.selectOption("bed");
      await expect(legend).toContainText("Mép chăn");
      await expect(page.getByTestId("room-preview")).toBeVisible();
      await page.getByRole("button", { name: "Đường mốc phòng" }).click();
      await expect(legend).toHaveCount(0);
    });

    test("nháp vẽ từ hình gốc cũ thì báo, bỏ riêng nháp đó được; nháp mới thì không báo", async ({ page }) => {
      await freshStudio(page);
      const notice = page.getByTestId("stale-draft");
      await erasePixel(page, "garden");
      await expect(notice).toHaveCount(0);

      // Nháp Phòng ngủ vẽ từ hình gốc khác (vd. đầu cũ trước khi đổi nhân vật mặc định), không có dấu gốc
      const old = { ...DEFAULT_CHARACTER.bed, palette: { ...DEFAULT_CHARACTER.bed.palette, a: "#123456" } };
      await page.evaluate((art) => {
        const d = JSON.parse(localStorage.getItem("focuspace.studio.draft")!) as Record<string, unknown>;
        localStorage.setItem("focuspace.studio.draft", JSON.stringify({ ...d, bed: art }));
      }, old);
      await page.reload();
      const select = page.getByLabel("Hình nhân vật");
      await expect(select.locator("option[value=bed]")).toHaveText(/nháp cũ/);
      await expect(select.locator("option[value=garden]")).not.toHaveText(/nháp cũ/);
      await select.selectOption("bed");
      await expect(notice).toContainText("Bản nháp này vẽ từ hình cũ");
      await notice.getByRole("button", { name: "Bỏ bản nháp này" }).click();
      await expect(notice).toHaveCount(0);
      const drafts = await page.evaluate(() => JSON.parse(localStorage.getItem("focuspace.studio.draft")!) as Record<string, unknown>);
      expect(Object.keys(drafts)).toEqual(["garden"]);   // nháp Sân vườn vẫn giữ
    });

    test("AC-12.10 chọn độ dài thân trên giường: Trung, Dài khác Ngắn (mặc định), chỉ Phòng ngủ đổi; chọn lại Ngắn thì như mặc định", async ({ page }) => {
      await freshStudio(page);
      const before = { study: await roomShot(page, "study"), bed: await roomShot(page, "bed") };
      const shots: Buffer[] = [];
      for (const name of ["Trung", "Dài"]) {
        await page.goto("/studio");
        const group = page.getByRole("group", { name: "Độ dài thân trên giường" });
        await group.getByRole("button", { name: name, exact: true }).click();
        await expect(group.getByRole("button", { name: name, exact: true })).toHaveAttribute("aria-pressed", "true");
        await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
        await expect(page.getByTestId("room-head")).toContainText("nhân vật của bạn");
        const bed = await roomShot(page, "bed");
        expect(bed.equals(before.bed), name).toBe(false);
        expect((await roomShot(page, "study")).equals(before.study)).toBe(true);
        shots.push(bed);
      }
      expect(shots[0].equals(shots[1])).toBe(false);

      await page.goto("/studio");
      await page.getByRole("group", { name: "Độ dài thân trên giường" }).getByRole("button", { name: "Ngắn", exact: true }).click();
      await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
      await expect(page.getByTestId("room-head")).toContainText("nhân vật mặc định");
      expect((await roomShot(page, "bed")).equals(before.bed)).toBe(true);
    });

    test("AC-12.8 chép code rồi dán lại đúng hình; code lạ bị từ chối", async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await freshStudio(page);
      await erasePixel(page, "garden");
      await page.getByRole("button", { name: "Chép code" }).click();
      await expect(page.getByRole("status")).toContainText("Đã chép code nhân vật");
      const code = await page.evaluate(() => navigator.clipboard.readText());
      expect(code).toContain("export const character: CharacterSet = ");

      await page.getByRole("button", { name: "Bỏ thay đổi" }).click();
      const box = page.getByLabel("Nhập code nhân vật");
      const importBtn = page.getByRole("button", { name: "Nhập code", exact: true });
      await box.fill("alert(1)");
      await importBtn.click();
      await expect(page.getByRole("alert")).toContainText("Không đọc được code");
      await expect(page.getByRole("button", { name: "Dùng cho phòng của tôi" })).toBeDisabled();

      await box.fill(code);
      await importBtn.click();
      await expect(page.getByRole("status")).toContainText("Đã nhập code");
      await expect(box).toHaveValue("");
      await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("focuspace.character.v2")!) as Record<Room, { states: { open: { frames: string[][] } } }>);
      const [gx, gy] = PIXEL.garden, [sx, sy] = PIXEL.study;
      expect(saved.garden.states.open.frames[0][gy][gx]).toBe(".");
      expect(saved.study.states.open.frames[0][sy][sx]).not.toBe(".");
    });
  });
});
