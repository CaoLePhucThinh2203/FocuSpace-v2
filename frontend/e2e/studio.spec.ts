import { expect, test, type Page } from "@playwright/test";
import { openRoom, renderFrames } from "./engineHarness";
import { DEFAULT_CHARACTER } from "../src/engine/data/characters/defaultCharacter";

/** Xưởng vẽ (FR-PAGE-09, AC-12.7–AC-12.10, AC-12.13): vẽ 3 hình nhân vật theo phòng, dùng cho phòng, chép / dán code nhân vật. */
const KEYS = ["focuspace.studio.draft", "focuspace.character.v2"];
type Room = "study" | "garden" | "bed";
const ROOMS: Room[] = ["study", "garden", "bed"];
const SIZE: Record<Room, [number, number]> = { study: [38, 44], garden: [38, 68], bed: [26, 24] };
const TAB: Record<Room, string> = { study: "Phòng học", garden: "Sân vườn", bed: "Phòng ngủ" };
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
const tab = (page: Page, part: Room) => page.getByRole("tab", { name: new RegExp(TAB[part]) });
/** Chọn hình (tab), chờ lưới đổi đúng cỡ hình đó; trả về cỡ ô lưới (lưới tự vừa khung). */
async function selectPart(page: Page, part: Room) {
  await tab(page, part).click();
  await expect(tab(page, part)).toHaveAttribute("aria-selected", "true");
  const grid = page.getByTestId("grid"), [w, h] = SIZE[part];
  let cell = 0;
  await expect.poll(async () => {
    cell = Number(await grid.getAttribute("width")) / w;
    return Number.isInteger(cell) && Number(await grid.getAttribute("height")) === h * cell;
  }).toBe(true);
  return cell;
}
/** Chọn hình rồi tẩy một ô nhìn thấy được trong phòng (khung đầu của trạng thái đầu). */
async function erasePixel(page: Page, part: Room) {
  const cell = await selectPart(page, part);
  await page.getByRole("button", { name: "Tẩy", exact: true }).click();
  const [x, y] = PIXEL[part];
  await page.getByTestId("grid").click({ position: { x: x * cell + cell / 2, y: y * cell + cell / 2 } });
}
/** Mục trong menu "Thêm tuỳ chọn" của thanh trên. */
async function menu(page: Page, item: string) {
  await page.getByRole("button", { name: "Thêm tuỳ chọn" }).click();
  await page.getByRole("menuitem", { name: item }).click();
}
async function roomShot(page: Page, room: Room = "study") {
  await openRoom(page, (s) => { (s as { room: string }).room = room === "garden" ? "out" : room; });
  await renderFrames(page, 60);
  return page.locator("#room").screenshot();
}

test.describe("Xưởng vẽ nhân vật", () => {
  test("có trên menu, bên phải Tài khoản", async ({ page }) => {
    await page.goto("/");
    const width = page.viewportSize()!.width;
    if (width < 768) await page.getByRole("button", { name: "Mở menu các trang" }).click();
    const links = page.locator(width < 768 ? "#site-menu a" : "header ul[aria-label='Các trang'] a");
    await expect(links.last()).toHaveText("Xưởng vẽ");
    await expect(links.nth(-2)).toHaveText("Tài khoản");
    await links.last().click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByRole("heading", { name: "Xưởng vẽ", level: 1 })).toBeVisible();
  });

  test("AC-12.13 bố cục: thanh trên có tab 3 hình và nút dùng cho phòng, công cụ luôn trong tầm tay, không cuộn ngang", async ({ page }) => {
    await freshStudio(page);
    await expect(page.getByRole("tablist", { name: "Hình nhân vật" }).getByRole("tab")).toHaveCount(3);
    await expect(page.getByRole("button", { name: "Dùng cho phòng của tôi" })).toBeVisible();
    const tools = page.getByRole("toolbar", { name: "Công cụ vẽ" });
    await expect(tools).toBeInViewport();
    for (const name of ["Bút", "Tẩy", "Đổ màu", "Hút màu", "Vẽ đối xứng", "Hoàn tác", "Làm lại"]) await expect(tools.getByRole("button", { name, exact: true })).toBeVisible();
    const grid = await page.getByTestId("grid").boundingBox();
    expect(grid!.width).toBeGreaterThan(200);   // lưới tự vừa khung, không quá nhỏ
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test.describe("desktop", () => {
    test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "chỉ kiểm ở desktop"); });

    test("AC-12.13 đổ màu, vẽ đối xứng, hoàn tác rồi làm lại", async ({ page }) => {
      await freshStudio(page);
      const cell = await selectPart(page, "study");
      const grid = page.getByTestId("grid");
      const at = (x: number, y: number) => ({ position: { x: x * cell + cell / 2, y: y * cell + cell / 2 } });
      const row = async (y: number) => page.evaluate((yy) =>
        (JSON.parse(localStorage.getItem("focuspace.studio.draft") ?? "{}") as { study?: { states: { open: { frames: string[][] } } } }).study?.states.open.frames[0][yy], y);
      const swatch = page.getByRole("group", { name: "Bảng màu" }).getByRole("button").nth(1);   // màu đầu tiên sau ô trong suốt
      await swatch.click();
      const ch = ((await swatch.getAttribute("aria-label")) ?? "").replace("Màu ", "");

      await page.getByRole("button", { name: "Vẽ đối xứng" }).click();
      await grid.click(at(1, 0));
      expect([(await row(0))![1], (await row(0))![36]]).toEqual([ch, ch]);   // ô (1,0) và ô đối xứng (36,0)
      await page.getByRole("button", { name: "Vẽ đối xứng" }).click();

      await page.getByRole("button", { name: "Đổ màu" }).click();
      await grid.click(at(0, 0));
      expect(await row(0)).toMatch(new RegExp(`^${ch}{6}`));   // vùng trong suốt nối liền ở góc được tô kín

      await page.getByRole("button", { name: "Hoàn tác" }).click();
      expect((await row(0))!.slice(0, 3)).toBe(`.${ch}.`);
      await page.keyboard.press("Control+y");
      expect(await row(0)).toMatch(new RegExp(`^${ch}{6}`));
      await expect(page.getByRole("button", { name: "Làm lại" })).toBeDisabled();
    });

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
        await menu(page, "Về nhân vật mặc định");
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
      await selectPart(page, "bed");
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
      await expect(tab(page, "bed")).toHaveAccessibleName(/nháp cũ/);
      await expect(tab(page, "garden")).toHaveAccessibleName(/nháp/);
      await expect(tab(page, "garden")).not.toHaveAccessibleName(/nháp cũ/);
      await selectPart(page, "bed");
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
        await selectPart(page, "bed");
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
      await selectPart(page, "bed");
      await page.getByRole("group", { name: "Độ dài thân trên giường" }).getByRole("button", { name: "Ngắn", exact: true }).click();
      await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
      await expect(page.getByTestId("room-head")).toContainText("nhân vật mặc định");
      expect((await roomShot(page, "bed")).equals(before.bed)).toBe(true);
    });

    test("AC-12.8 chép code rồi dán lại đúng hình; code lạ bị từ chối", async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await freshStudio(page);
      await erasePixel(page, "garden");
      await menu(page, "Chép code nhân vật");
      await expect(page.getByRole("status")).toContainText("Đã chép code nhân vật");
      const code = await page.evaluate(() => navigator.clipboard.readText());
      expect(code).toContain("export const character: CharacterSet = ");

      await page.getByRole("button", { name: "Bỏ thay đổi" }).click();
      // Hộp thoại dùng được bằng bàn phím: Esc đóng và trả focus về nút ⋯; Tab đi vòng trong hộp thoại
      await menu(page, "Nhập code nhân vật…");
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Thêm tuỳ chọn" })).toBeFocused();
      await menu(page, "Nhập code nhân vật…");
      const box = page.getByLabel("Nhập code nhân vật");
      await expect(box).toBeFocused();
      await box.fill("x");
      for (let k = 0; k < 3; k++) await page.keyboard.press("Tab");   // ô code → Đóng → Nhập code → quay lại ô code
      await expect(box).toBeFocused();
      const importBtn = page.getByRole("button", { name: "Nhập code", exact: true });
      await box.fill("alert(1)");
      await importBtn.click();
      await expect(page.getByRole("alert")).toContainText("Không đọc được code");
      await expect(page.getByRole("button", { name: "Dùng cho phòng của tôi" })).toBeDisabled();

      await box.fill(code);
      await importBtn.click();
      await expect(page.getByRole("status")).toContainText("Đã nhập code");
      await expect(box).toHaveCount(0);   // hộp thoại đóng khi nhập được
      await page.getByRole("button", { name: "Dùng cho phòng của tôi" }).click();
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("focuspace.character.v2")!) as Record<Room, { states: { open: { frames: string[][] } } }>);
      const [gx, gy] = PIXEL.garden, [sx, sy] = PIXEL.study;
      expect(saved.garden.states.open.frames[0][gy][gx]).toBe(".");
      expect(saved.study.states.open.frames[0][sy][sx]).not.toBe(".");
    });
  });
});
