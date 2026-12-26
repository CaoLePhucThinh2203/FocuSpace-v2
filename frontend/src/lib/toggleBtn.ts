/** Kiểu nút chọn (đang chọn thì nền vàng) của các trang dev và trình vẽ cổ điển. */
export const toggleBtn = (active: boolean, padding = "px-3") =>
  `border ${padding} py-1 text-sm ${active ? "border-amber bg-amber text-amber-ink" : "border-line hover:border-amber"}`;
