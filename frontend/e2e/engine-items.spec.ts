import { expect, test } from "@playwright/test";
import { openRoom } from "./engineHarness";
import type { HookWindow } from "./focuspaceHook";

/**
 * Ảnh mẫu từng đồ vật ở mọi trạng thái (docs/ENGINE-REFACTOR.md, Bước 2): mỗi hàng một trạng thái,
 * mỗi ô một khung hình vẽ bằng hook paintItem ở 1×. Đồ vật chuyển sang dữ liệu hình phải ra đúng từng pixel.
 */
type Case = { data?: Record<string, unknown>; f: number };
const range = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + i);

const onOff = (n: number): Case[][] => [range(n).map((f) => ({ data: { on: true }, f })), [{ data: { on: false }, f: 0 }]];
const still: Case[][] = [[{ f: 0 }]];

const SHEETS: Record<string, Case[][]> = {
  candle: [range(8).map((f) => ({ f }))],
  books: still,
  // Bước 4a: 14 đồ vật còn lại
  tv: onOff(24),          // nhiễu sóng ngẫu nhiên (Math.random gieo hạt) + vạch quét
  radio: onOff(24),
  diffuser: onOff(12),
  musicbox: onOff(48),
  fan: onOff(60),         // cánh quạt quay theo góc liên tục
  vinyl: onOff(60),       // chấm sáng chạy vòng trên đĩa
  lamp: onOff(1),         // bật / tắt theo đèn của phòng
  cup: [range(32).map((f) => ({ f }))],
  clock: [range(20).map((f) => ({ f }))],   // chữ số Pomodoro
  frame: [range(10).map((art) => ({ data: { art }, f: 0 }))],
  plant: still, cactus: still, catbed: still, bigplant: still,
  catsit: [range(20).map((f) => ({ f }))],   // Mèo ngồi vẫy đuôi: 10 khung × 2 nhịp
  cat: [0, 1, 2].flatMap((coat) => [
    range(60).map((f) => ({ data: { coat, on: true }, f })),                  // ngủ, có "z z"
    range(60).map((f) => ({ data: { coat, on: false }, f })),                 // ngủ, tắt tiếng
    range(37).map((w) => ({ data: { coat, on: true, wake: w }, f: 100 + w })),   // được bấm: thức, "meo", ngủ lại
  ]),
};

test.describe("Ảnh mẫu đồ vật (ENGINE-REFACTOR Bước 2)", () => {
  test.beforeEach(() => { test.skip(test.info().project.name !== "desktop", "ảnh mẫu chỉ chụp ở desktop"); });

  for (const [type, rows] of Object.entries(SHEETS)) {
    test(type, async ({ page }) => {
      await openRoom(page);
      const url = await page.evaluate(([type, rows]) => {
        const w = window as unknown as HookWindow & { __seedRandom: (n: number) => void };
        w.__seedRandom(42);   // nhiễu Tivi dùng Math.random: gieo lại để mỗi lần chạy giống nhau
        const f = w.__focuspace;
        const t = f.itemTypes().find((x) => x.type === type)!;
        const cols = Math.max(...rows.map((r) => r.length));
        const sheet = document.createElement("canvas");
        sheet.width = cols * (t.w + 1); sheet.height = rows.length * (t.h + 1);
        const sc = sheet.getContext("2d")!;
        const cell = document.createElement("canvas");
        rows.forEach((r, y) => r.forEach((k, x) => {
          f.paintItem(cell, type, k.data ?? {}, k.f);
          sc.drawImage(cell, x * (t.w + 1), y * (t.h + 1));
        }));
        return sheet.toDataURL("image/png");
      }, [type, rows] as const);
      const png = Buffer.from(url.split(",")[1], "base64");
      expect(png).toMatchSnapshot(`item-${type}.png`, { maxDiffPixels: 0, threshold: 0 });
    });
  }
});
