import { createElement } from "react";
import { Navigate } from "react-router-dom";
import type { AreaModule } from "../../lib/areas";

/**
 * Cắm khu vực Phòng ngủ (Tuấn Lộc) vào base. Thống kê nằm trong trang Tài khoản từ v6.19 (StatsPanel);
 * /stats cũ chuyển sang /account#thong-ke để liên kết, dấu trang cũ vẫn dùng được.
 */
function StatsRedirect() {
  return createElement(Navigate, { to: "/account#thong-ke", replace: true });
}

export const area: AreaModule = {
  name: "bedroom",
  routes: [{ path: "/stats", element: StatsRedirect }],
};
