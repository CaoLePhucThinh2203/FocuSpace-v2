import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { StatsPanel } from "../../bedroom/components/StatsPanel";
import { useTitle } from "../../../lib/useTitle";
import { useAuth } from "../../../store/auth";
import { AuthForm } from "../components/account/AuthForm";
import { Profile } from "../components/account/Profile";

/**
 * Tài khoản: đăng nhập/đăng ký (UC.08), đổi tên, đăng xuất, xóa tài khoản (UC.11) và — từ v6.19 — thống kê học tập
 * (UC.10) ngay bên cạnh khi đã đăng nhập. /stats cũ chuyển về /account#thong-ke.
 */
export default function Account() {
  useTitle("Tài khoản — FocuSpace", "Đăng nhập hoặc đăng ký tài khoản FocuSpace để đồng bộ căn phòng giữa các thiết bị và xem thống kê học tập.");
  const { user, ready } = useAuth();
  const { hash } = useLocation();
  useEffect(() => {   // mở /account#thong-ke (hoặc /stats cũ) thì cuộn tới phần thống kê
    if (user && hash === "#thong-ke") document.getElementById("thong-ke")?.scrollIntoView();
  }, [user, hash]);
  if (!ready) return <main className="mx-auto max-w-md px-4 py-10" aria-busy="true" />;
  if (!user) return <main className="mx-auto max-w-md px-4 py-10"><AuthForm /></main>;
  return (
    <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Tài khoản</h1>
        <p className="mt-2 text-muted">Chào {user.displayName}, đây là thông tin và kết quả học tập của bạn.</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Profile />
        <StatsPanel />
      </div>
    </main>
  );
}
