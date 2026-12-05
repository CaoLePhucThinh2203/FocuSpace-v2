import type { Page } from "@playwright/test";
import type { HookWindow } from "./focuspaceHook";

/**
 * Dựng Căn phòng tất định cho ảnh mẫu và đo hiệu năng (docs/ENGINE-REFACTOR.md, Bước 0):
 * giờ cố định, Math.random gieo hạt, trạng thái phòng nạp sẵn vào LocalStorage, vòng lặp dừng và vẽ đúng n khung hình.
 */
export const FIXED_TIME = new Date("2026-12-05T21:30:00+07:00");
const STORAGE_KEY = "focuspace.room.v4";

type Json = Record<string, unknown>;
export type StatePatch = (s: Json) => void;

export async function openRoom(page: Page, patch?: StatePatch): Promise<void> {
  await page.clock.setFixedTime(FIXED_TIME);
  await page.addInitScript(() => {
    (window as unknown as { __focuspacePauseLoop: boolean }).__focuspacePauseLoop = true;   // engine không tự chạy khung hình nào
    let a = 42;   // mulberry32; __seedRandom gieo lại ngay trước khi vẽ
    (window as unknown as { __seedRandom: (n: number) => void }).__seedRandom = (n) => { a = n; };
    Math.random = () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
  await page.goto("/room");
  await page.waitForFunction(() => !!(window as unknown as HookWindow).__focuspace);
  if (patch) {
    const state = (await page.evaluate(() => JSON.parse(JSON.stringify((window as unknown as HookWindow).__focuspace.state)))) as Json;
    patch(state);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, JSON.stringify(state)] as const);
    await page.reload();
    await page.waitForFunction(() => !!(window as unknown as HookWindow).__focuspace);
  }
}

/** Dừng vòng lặp, vẽ n khung hình (đủ để rèm, ánh sáng hội tụ), trả về số khung hình hiện tại. */
export async function renderFrames(page: Page, n: number): Promise<number> {
  return page.evaluate((k) => {
    const w = window as unknown as HookWindow & { __seedRandom: (n: number) => void };
    w.__seedRandom(42);
    return w.__focuspace.renderFrames(k);
  }, n);
}
