import type { ItemArt } from "../types";
import { books } from "./books";
import { candle } from "./candle";
import { cat } from "./cat";

/** Đồ vật đã chuyển sang dữ liệu hình (docs/ENGINE-REFACTOR.md); đồ còn lại vẫn vẽ bằng hàm trong legacy/roomEngine.js. */
export const ITEM_ART: Record<string, ItemArt> = { books, candle, cat };
