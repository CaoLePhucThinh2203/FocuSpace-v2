import { ITEM_TYPES } from "./catalog";

/** Cửa hàng coin (Tính năng N, BR-14, BR-15): luật dùng chung cho client và server. Hàm thuần. */
export const COIN_PER_FOCUS_MINUTE = 1;
export const MIN_FOCUS_SEC = 10 * 60;    // phiên Focus ngắn hơn không có coin
const MAX_FOCUS_SEC = 120 * 60;          // nhịp Tùy chỉnh dài nhất
export const DAILY_COIN_CAP = 240;

const PRICE = new Map(ITEM_TYPES.map((t) => [t.code, t.price]));
export const priceOf = (code: string): number => PRICE.get(code) ?? 0;

/** Đồ có giá mà chưa mua thì khóa. */
export const isLocked = (code: string, owned: readonly string[]): boolean => priceOf(code) > 0 && !owned.includes(code);

/** Coin của một phiên Focus hoàn thành, tính theo thời lượng đã đặt (lúc tạm dừng không được tính). */
export function coinsForFocus(plannedSec: number): number {
  if (plannedSec < MIN_FOCUS_SEC) return 0;
  return Math.floor(Math.min(plannedSec, MAX_FOCUS_SEC) / 60) * COIN_PER_FOCUS_MINUTE;
}
