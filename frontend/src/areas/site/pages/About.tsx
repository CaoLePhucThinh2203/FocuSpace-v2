import { Link } from "react-router-dom";
import { useTitle } from "../../../lib/useTitle";
import { GITHUB_URL } from "../../../lib/pages";

const CONTACT_EMAIL = "caolephucthinh2203@gmail.com";

/** Thành viên đồ án Nhóm 2 (phiên bản đầu); v2 do Cao Lê Phúc Thịnh phát triển một mình. */
const TEAM = [
  { name: "Cao Lê Phúc Thịnh", role: "Trưởng nhóm; Phòng học, Trang chủ, Thư viện, Tài khoản, Giới thiệu; quản lý mã nguồn" },
  { name: "Nguyễn Tuấn Hưng", role: "Đồ vật và âm thanh" },
  { name: "Trương Đình Nhiên", role: "Sân vườn, thống kê lượt truy cập, ghi nhận lỗi trang web" },
  { name: "Đậu Tuấn Lộc", role: "Phòng ngủ, đăng nhập, trang Thống kê" },
];

/** Giới thiệu & Liên hệ (FR-PAGE-05, UC.12). */
export default function About() {
  useTitle("Giới thiệu & Liên hệ — FocuSpace", "Mục tiêu dự án FocuSpace, cách dùng nhanh, người phát triển và thông tin liên hệ.");
  return (
    <main className="mx-auto grid max-w-4xl gap-12 px-4 py-10 [&>*]:min-w-0">
      <section aria-labelledby="h-goal">
        <h1 id="h-goal" className="font-display text-2xl font-bold sm:text-3xl">Về FocuSpace</h1>
        <p className="mt-4 text-base text-muted">FocuSpace là phòng học ảo mang phong cách pixel, có nhạc Lo-fi, có thể tùy chỉnh đồ vật và âm thanh; dành cho người muốn có âm thanh nền để học tập và làm việc.</p>
      </section>

      <section aria-labelledby="h-how">
        <h2 id="h-how" className="font-display text-2xl font-bold">Cách dùng nhanh</h2>
        <ol className="mt-4 grid list-decimal gap-2 pl-6 marker:font-display marker:text-amber">
          <li>Mở <a href="/room" className="text-amber underline">Căn phòng</a>, nhấp một lần để bật âm thanh.</li>
          <li>Bấm cửa sổ, lò sưởi hoặc đồ vật để chỉnh.</li>
          <li>Kéo thêm đồ vật từ thanh công cụ vào phòng.</li>
          <li>Bấm <b>Bắt đầu</b> ở Pomodoro góc trên phải; giờ nghỉ thì ra Sân vườn.</li>
          <li><Link to="/account" className="text-amber underline">Đăng nhập</Link> để lưu phòng và xem thống kê.</li>
        </ol>
      </section>

      <section aria-labelledby="h-team">
        <h2 id="h-team" className="font-display text-2xl font-bold">Người phát triển</h2>
        <p className="mt-2 text-muted">FocuSpace v2 do <b className="font-semibold text-ink">Cao Lê Phúc Thịnh</b> phát triển một mình, tiếp nối từ đồ án cuối kỳ môn Web Design and Development (CSB25022), VNUK, học kỳ 1 năm học 2026–2027.</p>
        <h3 className="mt-6 font-display text-lg font-bold">Phiên bản đầu (đồ án Nhóm 2)</h3>
        <div className="card mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr><th className="p-3 font-semibold">Thành viên</th><th className="p-3 font-semibold">Phần đã làm</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {TEAM.map((m) => (
                <tr key={m.name}>
                  <td className="p-3">{m.name}</td>
                  <td className="p-3 text-muted">{m.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="quyen-rieng-tu" aria-labelledby="h-privacy">
        <h2 id="h-privacy" className="font-display text-2xl font-bold">Quyền riêng tư</h2>
        <p className="mt-2 text-muted">FocuSpace dùng Google Analytics để đếm lượt xem và Sentry để ghi lỗi. Email, tên và căn phòng của bạn không được gửi tới các dịch vụ này.</p>
      </section>

      <section id="lien-he" aria-labelledby="h-contact">
        <h2 id="h-contact" className="font-display text-2xl font-bold">Liên hệ</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="card p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Email</p>
            <p className="mt-1"><a className="break-all underline hover:text-amber" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> (Cao Lê Phúc Thịnh)</p>
          </div>
          <div className="card p-4">
            <p className="text-xs uppercase tracking-wide text-muted">Mã nguồn GitHub</p>
            <p className="mt-1"><a className="break-all underline hover:text-amber" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">github.com/CaoLePhucThinh2203/FocuSpace-v2</a></p>
          </div>
        </div>
      </section>
    </main>
  );
}
