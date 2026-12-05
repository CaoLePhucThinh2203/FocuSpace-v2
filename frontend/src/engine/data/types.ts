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

/**
 * Nguồn sáng của đồ vật trên lớp ánh sáng 160×90 (systems/lighting.ts): đục một lỗ tròn trong bóng tối của phòng
 * rồi phủ một quầng màu. Đồ có ánh sáng khai báo ở đây, không vẽ quầng sáng vào khung hình.
 */
export interface ItemLight {
  /** Tâm nguồn sáng, pixel logic tính từ góc trên trái của đồ vật. */
  x: number;
  y: number;
  /** Lỗ trong bóng tối: bán kính (pixel lớp sáng = 2 pixel logic) và độ đục ở tâm (0–1). */
  hole: { r: number; a: number };
  /** Quầng màu: bán kính, màu "r,g,b", độ đậm ở tâm (0–1). */
  glow: { r: number; rgb: string; a: number };
  /** Chập chờn: nhân bán kính và độ đậm quầng với hệ số ngẫu nhiên 0,9–1 mỗi nhịp (lửa, nến). */
  flicker?: boolean;
}

export interface ItemArt {
  type: string;            // trùng `code` trong shared/src/catalog.ts
  palette: Palette;
  /** Bảng màu thay thế theo biến thể (vd. màu lông mèo "1", "2"): chỉ ghi các ký tự đổi màu. */
  variants?: Record<string, Palette>;
  /** Trạng thái đầu tiên là trạng thái mặc định. */
  states: Record<string, ArtState>;
  light?: ItemLight;
}
