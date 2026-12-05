/**
 * Dữ liệu hình một đồ vật (docs/ENGINE-REFACTOR.md mục 4) — hợp đồng để thay hình từ nguồn ngoài.
 * Tên, kích thước, phòng, nhóm khai báo ở shared/src/catalog.ts; file này chỉ chứa phần hình.
 */

/** Ký tự → màu "#rrggbb" (hoặc "#rrggbbaa"); null là trong suốt. Mỗi ký tự trong một hàng là 1 pixel logic. */
export type Palette = Record<string, string | null>;

export interface ArtState {
  /** Số nhịp engine (100 ms) mỗi khung hình; 0 = đứng yên ở khung đầu. */
  ticks: number;
  /** Mỗi khung là mảng các hàng, mọi hàng dài bằng nhau (= chiều rộng trong catalog.ts). */
  frames: string[][];
}

export interface ItemArt {
  type: string;            // trùng `code` trong shared/src/catalog.ts
  palette: Palette;
  /** Bảng màu thay thế theo biến thể (vd. màu lông mèo "1", "2"): chỉ ghi các ký tự đổi màu. */
  variants?: Record<string, Palette>;
  /** Trạng thái đầu tiên là trạng thái mặc định. */
  states: Record<string, ArtState>;
}
