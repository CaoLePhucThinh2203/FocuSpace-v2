import { useState } from "react";
import { Link } from "react-router-dom";
import { useTitle } from "../../../lib/useTitle";

const ROOMS = [
  { img: "/previews/room-study.webp", title: "Phòng học" },
  { img: "/previews/room-bed.webp", title: "Phòng ngủ" },
  { img: "/previews/room-out.webp", title: "Sân vườn" },
];
/** icon: ảnh đồ vật ở Thư viện (kích thước pixel; pad = số cột trống bên phải hình, dời nửa phần đó cho hình nằm giữa). */
const FEATURES = [
  { icon: { code: "catsit", w: 32, h: 28, pad: 8 }, title: "Phòng dựng sẵn", text: "Bàn ghế, nhân vật đã sắp xếp; có thể thêm đồ vật tùy ý" },
  { icon: { code: "radio", w: 20, h: 12, pad: 0 }, title: "Âm thanh theo vị trí", text: "Mỗi đồ vật phát âm thanh riêng, nghe rõ hơn ở phía đặt đồ" },
  { icon: { code: "clock", w: 24, h: 12, pad: 0 }, title: "Pomodoro và hẹn giờ ngủ", text: "Chia giờ học, giờ nghỉ; tự tắt âm thanh khi đến giờ ngủ" },
];

/** Trang chủ (FR-PAGE-04, UC.12, PRD v6.10): ảnh phòng tràn ngang, 3 tab đổi phòng (ảnh mờ dần), 3 tính năng chính. */
export default function Home() {
  useTitle("FocuSpace — Phòng học ảo có nhạc Lo-fi", "FocuSpace: phòng học ảo dạng pixel có sẵn bàn học, âm thanh theo vị trí đồ vật, Pomodoro và hẹn giờ ngủ. Dùng ngay, không cần tài khoản.");
  const [cur, setCur] = useState(0);
  return (
    <main>
      <section className="relative isolate overflow-hidden border-b border-line">
        {/* 3 ảnh xếp chồng, ảnh đang chọn hiện dần 700 ms; chỉ đổi độ mờ, không có chuyển động nên giữ cả khi bật giảm chuyển động */}
        {ROOMS.map((r, i) => (
          <img key={r.title} src={r.img} width={320} height={180} alt={i === cur ? r.title : ""} aria-hidden={i !== cur}
            fetchPriority={i === 0 ? "high" : undefined}
            className={`pixel absolute inset-0 -z-10 h-full w-full object-cover transition-opacity duration-700 ease-in-out ${i === cur ? "opacity-100" : "opacity-0"}`} />
        ))}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-bg via-bg/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-t from-bg to-transparent" />
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center gap-6 px-4 py-16">
          <h1 className="max-w-xl font-display text-4xl font-bold leading-tight drop-shadow sm:text-6xl">Không gian ảo giúp tập trung</h1>
          <p className="max-w-md text-base text-ink/90">Có ba phòng: phòng học, phòng ngủ và sân vườn. Bạn chọn âm thanh, thời tiết, thêm vài đồ vật rồi bắt đầu học</p>
          <div className="flex flex-wrap gap-3">
            <a href="/room" className="btn btn-primary px-6 py-3 text-base">Vào phòng</a>
            <Link to="/library" className="btn px-6 py-3 text-base">Xem thư viện</Link>
          </div>
          <p className="text-base text-ink/90">Để trải nghiệm tốt nhất, hãy đeo tai nghe</p>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-6">
          <div role="tablist" aria-label="Chọn phòng" className="inline-flex border border-line bg-deep/80 p-1 backdrop-blur">
            {ROOMS.map((r, i) => (
              <button key={r.title} role="tab" type="button" aria-selected={i === cur} onClick={() => setCur(i)}
                className={`px-4 py-2 text-sm font-semibold ${i === cur ? "bg-amber text-amber-ink" : "text-muted hover:text-ink"}`}>
                {r.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="h-features">
        <h2 id="h-features" className="font-display text-2xl font-bold">Tính năng chính</h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {FEATURES.map(({ icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <div className="grid size-20 shrink-0 place-items-center border border-line bg-panel">
                <img src={`/previews/item-${icon.code}.png`} width={icon.w * 2} height={icon.h * 2} alt="" loading="lazy" className="pixel"
                  style={icon.pad ? { transform: `translateX(${icon.pad}px)` } : undefined} />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-amber">{title}</h3>
                <p className="mt-1 text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
