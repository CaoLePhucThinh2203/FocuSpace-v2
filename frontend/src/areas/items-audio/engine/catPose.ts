/**
 * Dáng mèo theo nhịp (10 nhịp/giây) — chọn trạng thái trong engine/data/items/cat.ts.
 * Bấm mèo: hé mắt 2 nhịp, mở to mắt nhìn người dùng, kêu "meo" ở nhịp 5–12, hé mắt lại rồi ngủ tiếp sau nhịp 34.
 * Đang ngủ và bật tiếng thì hiện "z z" 18 nhịp trong mỗi 30 nhịp.
 */
export const CAT_MEOW_AT = 5;
export const CAT_WAKE_END = 34;
export type CatPose = "sleep" | "sleepZzz" | "wakeHalf" | "wakeOpen" | "wakeMeow";

/** @param wake số nhịp kể từ lúc được bấm, âm nếu đang ngủ. */
export function catPose(tick: number, wake: number, on: boolean): CatPose {
  const awake = wake >= 0 && wake <= CAT_WAKE_END;
  if (!awake) return on && tick % 30 < 18 ? "sleepZzz" : "sleep";
  if (wake < 2 || wake > CAT_WAKE_END - 4) return "wakeHalf";
  return wake >= CAT_MEOW_AT && wake < CAT_MEOW_AT + 8 ? "wakeMeow" : "wakeOpen";
}
