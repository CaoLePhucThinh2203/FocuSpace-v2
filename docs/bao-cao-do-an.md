> **Lưu trữ.** Đây là báo cáo đồ án cuối kỳ môn Web Design and Development (CSB25022), Nhóm 2, chuyển nguyên từ README của repo nộp bài [CaoLePhucThinh2203/FocuSpace](https://github.com/CaoLePhucThinh2203/FocuSpace) (bản được chấm: commit `1031506`, 29/11/2026). Chỉ sửa đường dẫn tương đối cho đúng vị trí mới; nội dung giữ nguyên, không cập nhật theo FocuSpace v2.

# FocuSpace — Báo cáo đồ án cuối kỳ

## Thông Tin Nhóm

| | |
|---|---|
| **Tên nhóm** | Nhóm 2 |
| **Tên dự án** | FocuSpace |
| **GitHub Repository** | https://github.com/CaoLePhucThinh2203/FocuSpace |
| **Video Demo** | Desktop: https://youtu.be/Db-_b0yQZ2o · Mobile: https://youtu.be/tEsC3qfGHwo |
| **Ngày nộp** | 18/11/2026 |

### Thành viên nhóm

| Họ tên | MSSV | Vai trò |
|---|---|---|
| Cao Lê Phúc Thịnh | 24090024 | Leader · Fullstack: Phòng học, Trang chủ, Thư viện, Tài khoản, Giới thiệu & Liên hệ, đồng bộ trạng thái phòng; quản lý repo, CI, triển khai |
| Nguyễn Tuấn Hưng | 24090019 | Fullstack: đồ vật, khay đồ vật, âm thanh; API `/catalog/items`; tối ưu Lighthouse |
| Trương Đình Nhiên | 24090060 | Fullstack: Sân vườn và 5 khung cảnh; API `/catalog/scenes`, telemetry; Google Analytics, Sentry |
| Đậu Tuấn Lộc | 24090025 | Fullstack: Phòng ngủ, Hẹn giờ ngủ; đăng ký, đăng nhập, `/me`, `/me/stats`; trang Thống kê; E2E responsive |

---

## Tổng Quan Project và Công Nghệ Sử Dụng

**Mô tả ứng dụng:**

FocuSpace là web phòng học ảo phong cách pixel, có nhạc Lo-fi, cho phép tùy chỉnh đồ vật và âm thanh. Ứng dụng dành cho học sinh, sinh viên và người làm việc cần âm thanh nền để tập trung. Căn phòng gồm ba không gian (Phòng học, Phòng ngủ, Sân vườn), có đồng hồ Pomodoro, hẹn giờ ngủ và trang Thống kê thời gian tập trung.

**Tech stack:**

| Layer | Công nghệ |
|---|---|
| Frontend | Vite, React 18, TypeScript, React Router 6, Zustand, Tailwind CSS 4, Canvas 2D, Web Audio API |
| Backend | Node.js 20, Express, Prisma, Zod, Argon2id, JWT HS256, pino |
| Database | PostgreSQL 16 (Neon) |
| Deploy | Vercel (frontend), Render (backend), Neon (PostgreSQL) |

**Tính năng chính:**

- Căn phòng ba không gian, vẽ bằng Canvas 2D; kéo thả tối đa 25 đồ vật mỗi phòng; tùy chỉnh thời tiết, rèm, thảm, khung cảnh Sân vườn.
- Âm thanh tổng hợp bằng Web Audio API, to nhỏ và lệch trái phải theo vị trí đồ vật; Bảng âm lượng; 6 bản nhạc Lo-fi.
- Đồng hồ Pomodoro 4 nhịp học; Hẹn giờ ngủ 15/30/60 phút, giảm âm dần 2 phút cuối.
- Tài khoản: đăng ký, đăng nhập, đổi tên, xóa tài khoản; tự lưu và đồng bộ trạng thái phòng lên máy chủ.
- Thư viện 17 đồ vật và 5 khung cảnh lấy từ cơ sở dữ liệu, lọc theo phòng và nhóm.
- Thống kê số phút tập trung, số phiên Pomodoro theo 7 ngày, 30 ngày hoặc toàn bộ.

| | |
|:---:|:---:|
| ![Trang chủ](images/screenshots/trang-chu.jpg)<br>Trang chủ | ![Phòng học](images/screenshots/can-phong-hoc.jpg)<br>Căn phòng – Phòng học |
| ![Phòng ngủ](images/screenshots/can-phong-ngu.jpg)<br>Căn phòng – Phòng ngủ | ![Sân vườn](images/screenshots/can-san-vuon.jpg)<br>Căn phòng – Sân vườn |

---

## Hướng Dẫn Cài Đặt và Chạy Ứng Dụng

**Yêu cầu hệ thống:**

| Công cụ | Phiên bản |
|---|---|
| Node.js | >= 20 |
| PostgreSQL | 16 (cài cục bộ hoặc tạo miễn phí trên Neon) |

**Các bước cài đặt:**

```bash
# 1. Clone repository
git clone https://github.com/CaoLePhucThinh2203/FocuSpace.git
cd FocuSpace

# 2. Cài đặt dependencies (cả ba gói: shared, backend, frontend)
npm install

# 3. Cấu hình môi trường
cp .env.example backend/.env        # Windows: copy .env.example backend\.env
# Điền DATABASE_URL và JWT_SECRET vào backend/.env

# 4. Khởi tạo database
npm run db:migrate                  # tạo 8 bảng
npm run db:seed                     # nạp 17 đồ vật và 5 khung cảnh, chạy lại không trùng

# 5. Chạy ứng dụng
npm run dev                         # Web: http://localhost:5173 · API: http://localhost:3000/api/v1
```

Kiểm thử: `npm test` (unit và integration, tự tạo cơ sở dữ liệu tạm `focuspace_test`), `npm run test:e2e` (Playwright), `npm run lint`, `npm run typecheck`, `npm run build`.

Bản triển khai: https://focuspace-iota.vercel.app. Backend dùng gói miễn phí của Render, nghỉ sau 15 phút không có truy cập, nên lần mở đầu có thể mất khoảng một phút. Các bước triển khai lên Vercel, Render, Neon xem mục [Triển khai hệ thống](#triển-khai-hệ-thống).

---

## Task 1 — Project Planning & Teamwork

### (a) Phân công vai trò

Nhóm họp khởi động ngày 27/10/2026 qua Discord ([biên bản](meetings/2026-10-27-khoi-dong.md)) và chốt phân vai ở buổi họp kế hoạch 13/11/2026 ([biên bản](meetings/2026-11-13-hop-ke-hoach.md)). Công việc chia theo **khu vực sản phẩm**: mỗi người làm trọn khu vực của mình từ giao diện, engine Căn phòng tới API và bảng dữ liệu liên quan, nên ai cũng có phần frontend và backend.

| Thành viên | Khu vực | Frontend | Backend & CSDL |
|---|---|---|---|
| Phúc Thịnh (Leader) | Phòng học, các trang còn lại, repo | Phòng học, Pomodoro; Trang chủ, Thư viện, Tài khoản, Giới thiệu & Liên hệ, 404, NavBar, Footer | `schema.prisma`, migration; `GET/PUT /room-state`; repo, CI, triển khai, duyệt PR |
| Tuấn Hưng | Đồ vật, âm thanh | Đồ vật, khay, kéo thả, popover, Bảng âm lượng, âm thanh | Bảng `item_types`, seeder đồ vật; `GET /catalog/items`; tối ưu Lighthouse |
| Đình Nhiên | Sân vườn | Sân vườn, 5 khung cảnh, telemetry | Bảng `scenes`, seeder khung cảnh; `GET /catalog/scenes`; `POST /telemetry/batch`; GA4, Sentry |
| Tuấn Lộc | Phòng ngủ | Phòng ngủ, Hẹn giờ ngủ, trang Thống kê | `/auth/*`, `GET/PATCH/DELETE /me`, `GET /me/stats`; E2E responsive, tổng hợp Lighthouse |

Mỗi khu vực có thư mục riêng `frontend/src/areas/<khu-vực>/` và `backend/src/areas/<khu-vực>/`; phần dùng chung (`shared/`, engine Căn phòng, `backend/prisma/`) do trưởng nhóm duyệt. Chi tiết: [`PLAN.md` §2](PLAN.md#2-phân-vai-task-1a).

### (b) Wireframe

- **Tool sử dụng:** draw.io (diagrams.net). Nhóm chọn draw.io ở buổi họp khởi động 27/10 và không dùng Figma hay Stitch như mẫu gợi ý. File nguồn: [`wireframes/FocuSpace_Wireframes.drawio`](wireframes/FocuSpace_Wireframes.drawio).
- **Các trang đã thiết kế:**
  - [x] Homepage (Trang chủ)
  - [x] Căn phòng
  - [x] Thư viện
  - [x] Thống kê
  - [x] Tài khoản
  - [x] Giới thiệu & Liên hệ
  - [x] Trang 404

| | |
|:---:|:---:|
| ![Wireframe Trang chủ](wireframes/wf-trang-chu.png)<br>Trang chủ | ![Wireframe Căn phòng](wireframes/wf-can-phong.png)<br>Căn phòng |
| ![Wireframe Thư viện](wireframes/wf-thu-vien.png)<br>Thư viện | ![Wireframe Thống kê](wireframes/wf-thong-ke.png)<br>Thống kê |
| ![Wireframe Tài khoản](wireframes/wf-tai-khoan.png)<br>Tài khoản | ![Wireframe Giới thiệu](wireframes/wf-gioi-thieu.png)<br>Giới thiệu & Liên hệ |
| ![Wireframe 404](wireframes/wf-404.png)<br>404 | |

### (c) Project Plan

Dự án chia 5 sprint, mỗi sprint là một milestone trên GitHub. S1–S2 thiết kế và lập kế hoạch, S3–S5 lập trình. Mỗi việc trong [`TASKS.md`](TASKS.md) là một issue có người phụ trách và sprint. Chi tiết: [`PLAN.md` §3](PLAN.md#3-lịch-sprint-và-mốc-task-1c).

**Milestones:**

| Milestone | Deadline | Trạng thái |
|---|---|---|
| Hoàn thành wireframe | 07/11/2026 (S1) | Đúng hạn |
| Setup GitHub & database schema | 13/11/2026 (S3) | Đúng hạn |
| Hoàn thành UI cơ bản | 15/11/2026 (S4, demo cho giảng viên) | Đúng hạn |
| Tích hợp database xong | 15/11/2026 (S4) | Đúng hạn |
| Optimization & peer review | 17/11/2026 (S5) | Đúng hạn |
| Nộp bài | 27/11/2026 | Nộp sớm ngày 18/11/2026 |

Phát sinh sau khi nộp: **S6 — Sửa theo chấm thử (25–27/11/2026)**, sprint bổ sung để sửa theo bản chấm thử ngày 22/11 của giảng viên, không nằm trong kế hoạch 5 sprint ban đầu. Gồm [#160](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/160) (góp ý chi tiết Nhóm 5), [#161](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/161) (Sentry backend), [#162](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/162) (README, PLAN), [#168](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/168) và [#169](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/169) (cập nhật tài liệu góp ý).

Sau bản chấm thử lần 2 ngày 27/11: **S7 — Sửa theo chấm thử lần 2 (28/11/2026)**, làm 3 đề xuất cải tiến: [#180](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/180) (nối PR cũ với issue), [#181](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/181) (nhãn cho nút thanh công cụ trên màn hình cảm ứng), [#182](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/182) (Sentry backend nhận lỗi từ bản Render), và [#183](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/183) (README, PLAN). Đề xuất chuyển phần trang động sang Next.js nhóm không làm, lý do ở Task 3(c).

### (d) GitHub Repository

- **Repository link:** https://github.com/CaoLePhucThinh2203/FocuSpace

### (e) Quy trình làm việc trên GitHub

- Nhánh `main` được bảo vệ: chỉ merge qua Pull Request, CI GitHub Actions (lint, typecheck, test với PostgreSQL 16, build) phải xanh và có ít nhất một người duyệt.
- Quy trình mỗi việc: **issue → nhánh → commit → Pull Request → duyệt → merge**.
  1. Issue có nhãn loại (`type:*`), khu vực (`area:*`), milestone sprint và người phụ trách.
  2. Nhánh đặt tên `<loại>/<số issue>-<mô tả>` (`feat/…`, `fix/…`, `docs/…`, `perf/…`), ví dụ `fix/161-sentry-error-handler`.
  3. Commit theo Conventional Commits, có số issue: `<type>(<phạm vi>): <mô tả> (#<số>)`.
  4. PR dùng mẫu `.github/pull_request_template.md`: tiêu đề theo nội dung, cùng dạng commit và có `(#<số>)`; dòng đầu `Closes #<số>` để tự đóng issue (hoặc `Related to #<số>` nếu issue đã đóng); ghi mã use case (UC); gắn nhãn, milestone như issue; người khác trong nhóm duyệt rồi mới merge.
- Trong quá trình làm, nhóm chỉ theo dõi việc bằng `docs/TASKS.md` và Pull Request, quên tạo issue trên GitHub. Ngày 18/11/2026 nhóm tạo bù 71 issue ([#64](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/64)–[#134](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/134)), gắn milestone S1–S5, nhãn khu vực và người phụ trách. Một số commit đầu S4 chưa đúng chuẩn (ví dụ “đổi màu mèo”, “fix mobile library”), và nhiều PR trước bản chấm thử chưa nối issue, tiêu đề lấy theo tên nhánh. Ngày 28/11/2026 nhóm đã nối 73 PR trước S6 với issue (`Related to #…` ở đầu mô tả), sửa tiêu đề theo Conventional Commits, gắn nhãn và milestone theo ngày merge; 11 PR đóng không merge có comment ghi lý do và PR thay thế ([#180](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/180), bảng đối chiếu trong issue). Lịch sử commit cũ giữ nguyên.
- Từ sprint S6 (sau bản chấm thử 22/11), mọi việc đi đủ quy trình trên: ví dụ [#165](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/165)–[#167](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/167) và [#172](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/172) (góp ý Nhóm 5, `Related to #160`), [#170](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/170) (`Closes #169`), [#171](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/171) (`Closes #168`), [#173](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/173) (`Closes #161`, commit test trước rồi mới sửa); S7: [#184](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/184) (`Closes #182`), [#185](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/185) (`Closes #181`), cả hai đều commit test trước rồi mới code.

**Ví dụ commit messages tiêu biểu của nhóm:**

```
docs(plan): G7 đã nộp bài ngày 18/11/2026 (#129)
test(api): thêm test lọc lỗi gửi Sentry (#161)
fix(api): gắn Sentry error handler trước errorHandler, chỉ gửi lỗi 5xx (#161)
docs(review): thêm link issue góp ý trên repo Nhóm 5 (#160)
docs(review): bổ sung góp ý nhận được từ Nhóm 3 và Nhóm 4 vào received.md (#168)
docs(readme): ghi rõ quy trình GitHub và sprint S6 ở §1(c), §1(e) (#162)
```

![Danh sách Pull Request của sprint S6](images/screenshots/github-pull-requests-s6.webp)

*Các Pull Request của sprint S6: tiêu đề theo Conventional Commits có số issue, gắn nhãn loại, khu vực và milestone; mỗi PR có người duyệt (Approved) và CI đạt 3/3 kiểm tra.*

---

## Task 2 — Implement User Interface

### (a) Các trang đã xây dựng

| Trang | URL / Route | Mô tả | Người thực hiện |
|---|---|---|---|
| Homepage | `/` | Giới thiệu ứng dụng, hình ba không gian, liên kết vào Căn phòng | Phúc Thịnh |
| Căn phòng | `/room` | Ba không gian vẽ bằng canvas, kéo thả đồ vật, âm thanh, Pomodoro, Hẹn giờ ngủ, khung cảnh Sân vườn | Phúc Thịnh (Phòng học), Tuấn Hưng (đồ vật, âm thanh), Tuấn Lộc (Phòng ngủ), Đình Nhiên (Sân vườn) |
| Thư viện | `/library` | 17 đồ vật và 5 khung cảnh từ cơ sở dữ liệu, lọc theo phòng và nhóm, điều kiện lọc lưu trên URL | Phúc Thịnh |
| Thống kê | `/stats` | Số phút tập trung, số phiên, tỷ lệ hoàn thành; biểu đồ cột theo ngày; 10 phiên gần nhất | Tuấn Lộc |
| Tài khoản | `/account` | Đăng ký, đăng nhập, đổi tên hiển thị, đăng xuất, xóa tài khoản | Phúc Thịnh (giao diện), Tuấn Lộc (API) |
| Contact / About | `/about` | Vấn đề ứng dụng giải quyết, hướng dẫn sử dụng, thành viên, liên hệ | Phúc Thịnh |
| 404 | đường dẫn không tồn tại | Báo không tìm thấy trang, liên kết về Trang chủ | Phúc Thịnh |

| | |
|:---:|:---:|
| ![Thư viện đồ vật](images/screenshots/thu-vien-do-vat.jpg)<br>Thư viện – Đồ vật | ![Thư viện khung cảnh](images/screenshots/thu-vien-khung-canh.jpg)<br>Thư viện – Khung cảnh |
| ![Thống kê](images/screenshots/thong-ke-co-du-lieu.jpg)<br>Thống kê (số liệu minh họa) | ![Tài khoản](images/screenshots/tai-khoan.jpg)<br>Tài khoản |
| ![Giới thiệu](images/screenshots/gioi-thieu.jpg)<br>Giới thiệu & Liên hệ | ![Thống kê khi chưa đăng nhập](images/screenshots/thong-ke.jpg)<br>Thống kê khi chưa đăng nhập |
| ![Trang 404](images/screenshots/trang-404.webp)<br>Trang 404 khi đường dẫn không tồn tại | |

### (b) Sử dụng Tailwind CSS

Tailwind CSS 4 cài bằng plugin `@tailwindcss/vite` trong `frontend/vite.config.ts`. Màu và font lấy từ prototype, khai báo một lần bằng `@theme` trong `frontend/src/styles/index.css` (ví dụ `--color-amber`, `--color-panel`, `--font-body: "Be Vietnam Pro"`), rồi dùng lại thành class như `bg-panel`, `text-amber`. Mọi phần giao diện ngoài canvas (NavBar, Footer, các trang, thẻ, form, khay, popover) đều viết bằng utility class. Những lớp mà engine Căn phòng tạo bằng script vẫn giữ tên lớp và viết nội dung bằng `@apply`.

**Ví dụ utility classes đặc trưng nhóm đã dùng:**

```html
<!-- Lưới thẻ Thư viện, Thống kê: 1 cột trên điện thoại, 2 cột từ sm, 3 cột từ lg -->
<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

<!-- Phần đầu Trang chủ: 2 cột từ md -->
<section class="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-10 md:grid-cols-2 md:pt-20">

<!-- Tiêu đề lớn dần theo màn hình -->
<h1 class="font-display text-4xl font-bold leading-tight sm:text-5xl">
```

### (c) Các tính năng tương tác

| Tính năng | Mô tả | File / Component | Người thực hiện |
|---|---|---|---|
| Kéo thả đồ vật | Kéo đồ từ khay vào phòng, di chuyển, thả vào thùng rác để xóa; tối đa 25 đồ mỗi phòng | `engine/legacy/roomEngine.js`, `areas/items-audio/engine/placement.ts` | Tuấn Hưng |
| Popover đồ vật, Bảng âm lượng | Bật/tắt, chỉnh âm từng đồ vật; âm lượng tổng; mèo đổi 3 màu lông | `roomEngine.js`, `areas/items-audio/engine/catPurr.ts` | Tuấn Hưng |
| Chuyển phòng, chọn khung cảnh | Mũi tên chuyển giữa 3 không gian; khay Khung cảnh ở Sân vườn đổi 5 cảnh | `areas/study/engine/rooms.ts`, `roomEngine.js` | Phúc Thịnh, Đình Nhiên |
| Đồng hồ Pomodoro | 4 nhịp học, Bắt đầu / Tạm dừng, Đặt lại vòng, Bỏ qua lượt nghỉ | `areas/study/engine/pomodoro.ts` | Phúc Thịnh |
| Hẹn giờ ngủ | Tắt/15/30/60 phút, Bắt đầu / Tạm dừng, giảm âm dần 2 phút cuối | `areas/bedroom/engine/sleepTimer.ts` | Tuấn Lộc, Phúc Thịnh |
| Form validation | Kiểm tra email, mật khẩu, tên hiển thị ngay trên form; hộp thoại xác nhận xóa tài khoản | `areas/study/pages/Account.tsx` | Phúc Thịnh |
| Bộ lọc Thư viện | Lọc theo phòng và nhóm, lưu trên URL; trạng thái đang tải / lỗi / rỗng | `areas/study/pages/Library.tsx` | Phúc Thịnh |
| Hộp thoại hợp nhất | Khi đăng nhập, chọn giữ phòng trên máy hay trên tài khoản; báo xung đột khi hai thiết bị cùng sửa | `areas/study/roomSync.ts` | Phúc Thịnh |
| Chọn khoảng thời gian Thống kê | 7 ngày, 30 ngày, toàn bộ; nút Thử lại khi lỗi | `areas/bedroom/pages/Stats.tsx` | Tuấn Lộc |
| Menu mobile | Thu gọn điều hướng thành nút menu trên điện thoại | `areas/study/components/SiteNav.tsx` | Phúc Thịnh |

| | |
|:---:|:---:|
| <img src="images/screenshots/tinh-nang-khay-am-thanh.webp" alt="Khay đồ vật phát âm thanh" width="400"><br>Khay "Đồ vật phát âm thanh": kéo đồ vật vào phòng | <img src="images/screenshots/tinh-nang-khay-trang-tri.webp" alt="Khay đồ vật trang trí" width="400"><br>Khay "Đồ vật trang trí" |
| <img src="images/screenshots/tinh-nang-bang-am-luong.webp" alt="Bảng âm lượng" width="400"><br>Bảng âm lượng: âm lượng tổng và từng nguồn | <img src="images/screenshots/tinh-nang-popover-do-vat.webp" alt="Popover Đồng hồ Pomodoro" width="400"><br>Popover đồ vật: bật/tắt, chỉnh âm, điều khiển Pomodoro |
| <img src="images/screenshots/tinh-nang-khung-canh.webp" alt="Khay Khung cảnh" width="400"><br>Khay Khung cảnh ở Sân vườn: đổi 5 cảnh | <img src="images/screenshots/tinh-nang-form-bao-loi.webp" alt="Form báo lỗi" width="400"><br>Form Tài khoản báo lỗi ngay khi nhập |
| <img src="images/screenshots/tinh-nang-hop-thoai-hop-nhat.webp" alt="Hộp thoại hợp nhất" width="400"><br>Hộp thoại "Giữ căn phòng nào?" khi đăng nhập | <img src="images/screenshots/tinh-nang-phong-day.webp" alt="Phòng đã đầy" width="400"><br>Đủ 25 đồ vật: báo "Phòng đã đầy" |

Các tương tác được kiểm thử E2E bằng Playwright, mỗi use case một file `frontend/e2e/ucXX-*.spec.ts`; quy tắc nghiệp vụ (đặt đồ, Pomodoro, hẹn giờ ngủ, chuyển phòng) có unit test Vitest.

### (d) Giao diện trên nhiều thiết bị

- [x] Mobile (< 768px) — kiểm tra ở 375 px; Căn phòng dùng màn hình ngang
- [x] Tablet (768px – 1024px) — kiểm tra ở 768 px
- [x] Desktop (> 1024px) — kiểm tra ở 1280 px

E2E responsive (L11, [#102](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/102)) kiểm tra 6 trang ở 375, 768, 1280 px không bị cuộn ngang.

**Điện thoại (375 px)**

| | | |
|:---:|:---:|:---:|
| <img src="images/screenshots/mobile-trang-chu.jpg" alt="Điện thoại: Trang chủ" width="240"><br>Trang chủ | <img src="images/screenshots/mobile-thu-vien.jpg" alt="Điện thoại: Thư viện" width="240"><br>Thư viện | <img src="images/screenshots/mobile-menu.webp" alt="Điện thoại: menu thu gọn" width="240"><br>Menu thu gọn |

<img src="images/screenshots/gop-y-nhan-nut-dien-thoai.webp" alt="Điện thoại: Căn phòng" width="720">

*Căn phòng trên điện thoại cầm dọc: trang tự xoay ngang, nút thanh công cụ có nhãn chữ (ảnh đã xoay lại cho dễ xem).*

**Tablet (768 px)**

| | | |
|:---:|:---:|:---:|
| <img src="images/screenshots/tablet-trang-chu.jpg" alt="Tablet: Trang chủ" width="260"><br>Trang chủ | <img src="images/screenshots/tablet-thu-vien.jpg" alt="Tablet: Thư viện" width="260"><br>Thư viện | <img src="images/screenshots/gop-y-nhan-nut-tablet.webp" alt="Tablet: Căn phòng" width="260"><br>Căn phòng – Sân vườn |

---

## Task 3 — Database Integration & Dynamic Content

### (a) Thiết kế cơ sở dữ liệu

- **Database system:** PostgreSQL 16
- **Số bảng:** 8

**Danh sách bảng:**

| Bảng | Mô tả | Các cột chính |
|---|---|---|
| `users` | Tài khoản thành viên | `id`, `email`, `password_hash` (Argon2id), `display_name`, `created_at`, `last_login_at` |
| `refresh_tokens` | Phiên đăng nhập, refresh token đã băm, xoay vòng theo họ token | `id`, `user_id`, `token_hash`, `family_id`, `expires_at`, `revoked_at` |
| `room_states` | Trạng thái Căn phòng của từng thành viên (JSONB) | `user_id`, `schema_ver`, `data`, `revision`, `updated_from`, `updated_at` |
| `usage_sessions` | Lượt sử dụng Căn phòng theo mã ẩn danh, gắn tài khoản khi đăng nhập | `id`, `client_id`, `user_id`, `started_at`, `ended_at`, `interaction_count`, `visited_study`, `visited_bed`, `visited_out` |
| `pomodoro_sessions` | Các phiên Pomodoro | `id`, `usage_session_id`, `mode`, `planned_sec`, `started_at`, `ended_at`, `outcome` |
| `client_errors` | Lỗi phát sinh phía trình duyệt | `id`, `usage_session_id`, `kind`, `message`, `occurred_at` |
| `item_types` | Danh mục 17 đồ vật, nạp bằng seeder | `code`, `name`, `description`, `item_group`, `width`, `height`, `in_study`, `in_bed`, `default_vol` |
| `scenes` | Danh mục 5 khung cảnh Sân vườn, nạp bằng seeder | `code`, `name`, `description`, `is_default`, `sort_order` |

Danh sách cột đầy đủ, khóa và ràng buộc: [`DATABASE.md`](DATABASE.md), [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma), [lược đồ quan hệ](images/diagrams/luoc-do-quan-he.png).

![ERD](images/diagrams/erd.png)

### (b) Kết nối cơ sở dữ liệu

- **Công nghệ server-side:** Node.js 20 + Express, ORM Prisma
- **Cách kết nối:** RESTful API dưới `/api/v1` (14 endpoint, JSON, lỗi theo dạng `{ error: { code, message } }`); Vercel chuyển tiếp `/api/...` sang Render để cookie đăng nhập dùng cùng tên miền
- **Các thao tác CRUD đã implement:**
  - [x] Create — đăng ký tài khoản (`POST /auth/register`), ghi phiên học (`POST /telemetry/batch`)
  - [x] Read — `GET /me`, `GET /me/stats`, `GET /room-state`, `GET /catalog/items`, `GET /catalog/scenes`
  - [x] Update — đổi tên hiển thị (`PATCH /me`), lưu trạng thái phòng (`PUT /room-state`, kiểm tra `revision`, trả 409 khi xung đột)
  - [x] Delete — xóa tài khoản (`DELETE /me`), đăng xuất xóa refresh token (`POST /auth/logout`)

```
Trình duyệt (React + Canvas + Web Audio) ── GA4, Sentry
   │  /api/v1 (JSON; refresh token trong cookie httpOnly)
   ▼
Express API (Render): routes → services → Prisma ── Sentry, log JSON (pino)
   │
   ▼
PostgreSQL 16 (Neon)
```

Backend có integration test (Vitest + Supertest) chạy trên một PostgreSQL 16 tạm cho mọi endpoint. Đặc tả từng endpoint: [`API.md`](API.md).

### (c) Các trang hiển thị dữ liệu động

| Trang | Dữ liệu hiển thị | Query / Endpoint | Người thực hiện |
|---|---|---|---|
| Thư viện | 17 đồ vật và 5 khung cảnh, lọc theo phòng, nhóm | `GET /api/v1/catalog/items?room=&group=`, `GET /api/v1/catalog/scenes` | Phúc Thịnh (trang), Tuấn Hưng (`/catalog/items`), Đình Nhiên (`/catalog/scenes`) |
| Thống kê | Số phút tập trung, số phiên, tỷ lệ hoàn thành, biểu đồ theo ngày, 10 phiên gần nhất | `GET /api/v1/me/stats?range=&tz=` | Tuấn Lộc |
| Căn phòng (khi đăng nhập) | Trạng thái phòng đã lưu trên tài khoản | `GET/PUT /api/v1/room-state` | Phúc Thịnh |
| Tài khoản | Email, tên hiển thị của thành viên | `GET/PATCH/DELETE /api/v1/me` | Tuấn Lộc (API), Phúc Thịnh (trang) |

| | |
|:---:|:---:|
| ![Thư viện đồ vật](images/screenshots/thu-vien-do-vat.jpg)<br>Thư viện – dữ liệu từ `item_types` | ![Thống kê](images/screenshots/thong-ke-co-du-lieu.jpg)<br>Thống kê (số liệu minh họa) |

*Về Next.js:* đề bài lớp yêu cầu dùng Next.js cho phần trang động; nhóm dùng Vite + React và API Express riêng (đã chốt từ kế hoạch S2, `docs/ARCHITECTURE.md`). Sau bản chấm thử lần 2, nhóm quyết định không chuyển sang Next.js: phải viết lại phần trang động và đổi kiến trúc sát hạn nộp, dễ làm hỏng các phần đang đạt (UI, cơ sở dữ liệu, tối ưu). Hai trang Thư viện, Thống kê vẫn đọc dữ liệu từ PostgreSQL qua API, có integration test.

---

## Task 4 — Optimization

### (a) Kiểm tra hiệu năng với Lighthouse

Đo bằng Lighthouse trong Chrome DevTools trên bản triển khai https://focuspace-iota.vercel.app. Nhật ký tối ưu và file JSON các lần đo trong quá trình làm: [`lighthouse/`](lighthouse/README.md).

**Kết quả trước khi tối ưu:**

Trước khi tối ưu, nhóm đo hai trang có vấn đề là Căn phòng và Thư viện; các trang khác chưa đo.

| Metric | `/room` | `/library` |
|---|---|---|
| Performance | 60 (TBT 6.180 ms) | 83 (CLS 0,327) |
| Accessibility | 100 | 100 |
| Best Practices | 96 | 100 |
| SEO | 91 | 100 |

Ảnh dưới là một lần đo; nhật ký Lighthouse ghi `/library` 84 theo lần có Performance trung vị trong 3 lần đo.

| | |
|:---:|:---:|
| <img src="images/screenshots/lighthouse-truoc-room.png" alt="Lighthouse /room trước tối ưu" width="400"><br>`/room` trước tối ưu | <img src="images/screenshots/lighthouse-truoc-library.png" alt="Lighthouse /library trước tối ưu" width="400"><br>`/library` trước tối ưu |

**Các vấn đề đã xác định và cách khắc phục:**

| Vấn đề | Hành động khắc phục |
|---|---|
| `/room` TBT 6,2 s do dựng toàn bộ âm thanh tổng hợp khi mở trang | Dựng âm thanh sau cú nhấp hoặc phím đầu tiên, mỗi nguồn một tác vụ ([#19](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/19)) |
| CSS chính và CSS Google Fonts chặn hiển thị | Nhúng CSS chính vào `index.html` ([#21](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/21)); tự host font Be Vietnam Pro, tải trước các độ đậm dùng nhiều ([#40](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/40), [#48](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/48)) |
| `/library` CLS 0,327: khung chờ khác cỡ thẻ thật, thanh điều hướng hiện muộn, đổi font giữa chừng, thanh cuộn xuất hiện muộn | Khung chờ cùng cỡ thẻ, `Suspense` đặt trong Layout, font `display=optional`, `scrollbar-gutter: stable` ([#32](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/32), [#36](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/36), [#39](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/39), [#41](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/41)) |
| Ảnh xem trước nặng (98 KiB siêu dữ liệu), LCP Trang chủ tải muộn | Bỏ siêu dữ liệu ảnh (101,5 KB → 3,5 KB); tải trước ảnh LCP ([#37](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/37), [#40](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/40), [#27](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/27)) |
| Lỗi 401 ghi vào console khi khách tải trang; thiếu `robots.txt`; file không tồn tại trả `index.html` | Khách chưa đăng nhập không gọi refresh; thêm `robots.txt`; Vercel trả 404 đúng ([#20](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/20), [#26](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/26)) |
| `/room` Best Practices 96: chữ chú thích 11 px | Nâng lên 12 px ([#43](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/43)) |

**Kết quả sau khi tối ưu (đã bật Google Analytics 4 và Sentry):**

Desktop:

| Metric | `/` | `/room` | `/library` | `/stats` | `/account` | `/about` |
|---|---|---|---|---|---|---|
| Performance | 96 | 100 | 98 | 98 | 97 | 96 |
| Accessibility | 100 | 100 | 100 | 100 | 100 | 100 |
| Best Practices | 100 | 100 | 100 | 100 | 100 | 100 |
| SEO | 100 | 100 | 100 | 100 | 100 | 100 |

Mobile:

| Metric | `/` | `/room` | `/library` | `/stats` | `/account` | `/about` |
|---|---|---|---|---|---|---|
| Performance | 83 | 100 | 83 | 82 | 82 | 83 |
| Accessibility | 100 | 100 | 100 | 100 | 100 | 100 |
| Best Practices | 100 | 100 | 100 | 100 | 100 | 100 |
| SEO | 100 | 100 | 100 | 100 | 100 | 100 |

So với trước tối ưu (cùng đo trên desktop): `/room` Performance 60 → 100 (TBT 6.180 ms → 20 ms), Best Practices 96 → 100, SEO 91 → 100; `/library` Performance 83 → 98 (CLS 0,327 → 0). Mọi trang đạt 100 ở Accessibility, Best Practices, SEO.

| | |
|:---:|:---:|
| <img src="images/screenshots/lighthouse-sau-desktop-home.png" alt="Desktop /" width="400"><br>Desktop `/` | <img src="images/screenshots/lighthouse-sau-desktop-room.png" alt="Desktop /room" width="400"><br>Desktop `/room` |
| <img src="images/screenshots/lighthouse-sau-desktop-library.png" alt="Desktop /library" width="400"><br>Desktop `/library` | <img src="images/screenshots/lighthouse-sau-desktop-account.png" alt="Desktop /account" width="400"><br>Desktop `/account` |
| <img src="images/screenshots/lighthouse-sau-desktop-stats.png" alt="Desktop /stats" width="400"><br>Desktop `/stats` | <img src="images/screenshots/lighthouse-sau-desktop-about.png" alt="Desktop /about" width="400"><br>Desktop `/about` |
| <img src="images/screenshots/lighthouse-sau-mobile-home.png" alt="Mobile /" width="400"><br>Mobile `/` | <img src="images/screenshots/lighthouse-sau-mobile-room.png" alt="Mobile /room" width="400"><br>Mobile `/room` |
| <img src="images/screenshots/lighthouse-sau-mobile-library.png" alt="Mobile /library" width="400"><br>Mobile `/library` | <img src="images/screenshots/lighthouse-sau-mobile-stats.png" alt="Mobile /stats" width="400"><br>Mobile `/stats` |
| <img src="images/screenshots/lighthouse-sau-mobile-account.png" alt="Mobile /account" width="400"><br>Mobile `/account` | <img src="images/screenshots/lighthouse-sau-mobile-about.png" alt="Mobile /about" width="400"><br>Mobile `/about` |

**Vì sao Performance trên mobile còn 82–83:**

Trên mobile, Lighthouse giả lập điện thoại tầm trung với mạng 4G chậm. Ở 5 trang `/`, `/library`, `/stats`, `/account`, `/about`, chỉ số LCP là 4,6 giây; các chỉ số còn lại vẫn tốt (FCP 0,8 giây, TBT 70–130 ms, CLS 0–0,08). Lighthouse báo “Giảm JavaScript không dùng đến”, ước tính tiết kiệm 112 KiB.

Nguyên nhân là mã theo dõi của bên thứ ba mà nhóm bật trên bản triển khai để đáp ứng Task 4b. Nhóm đo độ phủ JavaScript khi mở Trang chủ trên bản Vercel (Chrome, cùng cách Lighthouse tính mục này):

| File | Kích thước | Không dùng khi mở trang | Nguồn |
|---|---|---|---|
| `googletagmanager.com/gtag/js` | 538 KB | 275 KB | Google Analytics 4, tải từ máy chủ của Google |
| `assets/index-*.js` | 243 KB | 149 KB | Bundle chính; khoảng 73 KB trong đó là thư viện Sentry (`@sentry/react`) |

Khi build không có Sentry, bundle chính chỉ còn 176 KB. Trên mạng chậm, tải và chạy hai thư viện này làm nội dung lớn nhất hiện muộn hơn. Trên desktop, ảnh hưởng nhỏ nên các trang vẫn đạt 96–100. GA4 và Sentry cần thiết để theo dõi lỗi và hành vi người dùng, nên nhóm giữ chúng và chấp nhận mức điểm này. Có thể cải thiện bằng cách tải Sentry và GA4 sau khi trang đã hiện, đổi lại sẽ mất một phần dữ liệu theo dõi (lỗi xảy ra sớm, lượt xem của người vào rồi rời ngay).

### (b) Theo dõi lỗi và hành vi người dùng

**Google Analytics:**
- [x] Đã tích hợp
- **Tracking ID / Measurement ID:** `G-TTSLLPTMYZ` (đặt qua biến môi trường `VITE_GA_ID` trên Vercel, không commit vào mã nguồn)
- Nạp `gtag.js` khi có `VITE_GA_ID`, gửi `page_view` mỗi lần đổi trang và sự kiện `login`; không gửi dữ liệu cá nhân (`frontend/src/areas/garden/observability.ts`). Đã kiểm tra trên GA4 Realtime.

![Google Analytics 4: tổng quan báo cáo](images/screenshots/ga4-tong-quan.webp)

*GA4, 23/10 – 19/11/2026: 12 người dùng (Việt Nam), 173 sự kiện `page_view`, 2 sự kiện `login`; lượt xem nhiều nhất ở Căn phòng và Thư viện.*

**Sentry (hoặc tương đương):**
- [x] Đã tích hợp
- **Tool sử dụng:** Sentry (frontend và backend), kèm log JSON bằng pino ở backend
- **Project DSN / Config:** hai project riêng: `javascript-react` (frontend, biến môi trường `VITE_SENTRY_DSN` trên Vercel) và `focuspace-backend` (backend, biến môi trường `SENTRY_DSN` trên Render); `sendDefaultPii: false`, DSN không commit vào mã nguồn
- Frontend: theo dõi lỗi JavaScript chưa bắt ở trình duyệt. Backend: theo dõi lỗi 5xx phát sinh trong Express API; lỗi do người dùng (4xx như dữ liệu không hợp lệ, chưa đăng nhập) không gửi lên Sentry (`shouldReportError` trong `backend/src/middleware/error.ts`).
- Đã gửi lỗi thử và thấy trên Sentry frontend và backend.

![Sentry: lỗi thử trên frontend](images/screenshots/sentry-issues.png)

*Sentry project `javascript-react` (frontend) nhận lỗi thử “Kiem tra Sentry FocuSpace”.*

![Sentry: lỗi thử trên backend](images/screenshots/sentry-backend.webp)

*Sentry project `focuspace-backend` nhận lỗi 500 từ bản triển khai Render (`url` là `focuspace-api.onrender.com`, stack trace ở `/opt/render/project/src/…`, môi trường `production`) qua route thử lỗi `GET /api/v1/debug/sentry`, chỉ bật tạm bằng biến `SENTRY_TEST_ROUTE` rồi tắt ([#182](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/182), PR [#184](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/184)); lỗi 401 khi chưa đăng nhập không được gửi. Lỗi thử được đánh dấu Resolved sau khi kiểm tra. Trước đó, bản chấm thử 22/11 chỉ ra Sentry backend chưa nhận lỗi; nhóm sửa thứ tự handler ([#161](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/161), PR [#173](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/173)).*

---

## Task 5 — UI/UX Peer Review & Evaluation

### (a) Feedback cho các nhóm khác

Nhóm review chi tiết 2 nhóm theo 3 tiêu chí của đề bài; mỗi góp ý ghi rõ trang, thành phần, vấn đề và cách sửa, có ảnh minh họa, và được đăng thành issue trên repo của nhóm được review. Bản đầy đủ: [`docs/reviews/given/`](reviews/given/).

**Nhóm được review #1:**

- **Tên nhóm / Dự án:** Nhóm 5 — ThaiTuFashion (Tuấn Hưng, Đình Nhiên review, 25/11/2026)
- **Link dự án:** https://github.com/huynhsy986-droid/thai_tu_fashion
- **Bản góp ý:** [`nhom-5-thaitufashion.md`](reviews/given/nhom-5-thaitufashion.md) (12 đề xuất, 5 ảnh và 1 video minh họa) · issue trên repo Nhóm 5: [thai_tu_fashion#52](https://github.com/huynhsy986-droid/thai_tu_fashion/issues/52)

| Khía cạnh | Điểm mạnh | Gợi ý cải thiện |
|---|---|---|
| Usability | Ô tìm kiếm gợi ý ngay khi gõ, hiểu từ khóa không dấu; chặn thêm vào giỏ khi chưa chọn size; bộ lọc Cửa hàng đầy đủ, có số lượng sản phẩm | Trang theo dõi đơn chỉ có nút "Huỷ đơn hàng": cho đổi size khi đơn chưa xử lý (mức độ Cao); mã đơn "TT1100" nằm lẫn trong câu thông báo: tách thành dòng riêng; Studio thử đồ để mũ che kính, hai áo chồng lên nhau: sắp lớp theo vùng cơ thể; `#admin` và "Khu quản trị" hiện với người dùng thường: gỡ khỏi giao diện; thu nhỏ cửa sổ thì biểu tượng Giỏ hàng bị đẩy ra ngoài: giữ ở mọi kích thước |
| Aesthetics | Phong cách "Seoul mood" pastel rõ ràng; ảnh sản phẩm cùng một kiểu, lưới gọn; ảnh đầu trang có điểm "+" dẫn tới sản phẩm | Model thử đồ chỉ đặt ảnh sản phẩm đè lên: chỉnh cho vừa dáng; các mục `#account`, `#about`, `#contact` trên menu lệch phông chữ; thanh thông báo trên cùng chuyển quá nhanh, bị giật |
| User-Friendliness | Nhiều cách tìm đồ (danh mục, dịp mặc, set phối sẵn, Smart Studio); có "Tìm size hợp với tôi" và "Bảng size"; giỏ hàng ghi rõ màu, size, giá | Điểm "+" chưa cho biết tên, giá khi rê chuột; "Gợi ý cho bạn" trống với khách mới; vẫn hiện "Nhận tin đợt drop mới" sau khi đăng nhập; nút "Xem thêm" dễ bị bỏ qua: tự tải thêm hoặc chia trang |

**Nhóm được review #2:**

- **Tên nhóm / Dự án:** Nhóm 4 — PawPass (Tuấn Hưng, Đình Nhiên review, 12/11/2026)
- **Link dự án:** https://github.com/iceruychi-netizen/PawPass-Hosothucung
- **Bản góp ý:** [`nhom-4-pawpass.md`](reviews/given/nhom-4-pawpass.md) · issue trên repo PawPass: [PawPass-Hosothucung#16](https://github.com/iceruychi-netizen/PawPass-Hosothucung/issues/16)

| Khía cạnh | Điểm mạnh | Gợi ý cải thiện |
|---|---|---|
| Usability | Các chức năng tương đối dễ sử dụng; tốc độ đẩy file khá ổn; hoạt ảnh chó, mèo tương tác được, gây hứng thú | Chọn loài “Khác” nhưng không có ô nhập tên loài/giống; hình mèo cam trông giống chó; logo chim, thỏ, hamster chưa có hình nhận diện |
| Aesthetics | Hình ảnh động vật gần gũi; hoạt ảnh sinh động; màu sắc bắt mắt | Bổ sung hình nhận diện cho chim, thỏ, hamster để đồng bộ giao diện |
| User-Friendliness | Các chức năng dễ sử dụng; hoạt ảnh tương tác tăng sự thú vị | Tải lại trang bị đưa về trang đăng nhập (mức độ Cao); logo PawPass ở `#/account`, `#/search`, `#/pets` bấm không về trang chủ; tên tài khoản góc phải bấm không có phản hồi; không nên cho sửa email trực tiếp |

*Ghi chú:* trước bản chấm thử, nhóm góp ý trực tiếp cho Nhóm 6 (Quản lí chi tiêu) khi nhóm này trình bày ngày 07/11/2026. Lúc đó web của Nhóm 6 chưa triển khai nên góp ý còn chung chung; sau bản chấm thử 22/11, nhóm chuyển góp ý chi tiết sang Nhóm 5 ([#160](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/160)). Bản cũ giữ làm lịch sử: [`nhom-6-quan-li-chi-tieu.md`](reviews/given/nhom-6-quan-li-chi-tieu.md).

### (b) Xử lý feedback từ các nhóm khác

Nhóm nhận góp ý theo 2 đợt, tổng 21 góp ý; mỗi góp ý có quyết định kèm PR hoặc lý do. Bản gốc: [`reviews/received.md`](reviews/received.md).

**Đợt 1 — trước khi nộp bài (đến 18/11/2026).** Người góp ý: Hữu Triết, Bá Phát, Thành Long.

| Feedback | Nguồn (nhóm nào) | Quyết định | Lý do / Commit |
|---|---|---|---|
| Mèo có thể đổi màu | Hữu Triết, Bá Phát, Thành Long | Đã implement | [#30](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/30): 3 màu lông Cam, Xám tro, Kem |
| Sửa lại giao diện Trang chủ | như trên | Đã implement | [#10](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/10), [#44](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/44), [#48](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/48): thêm Mô tả & Tính năng, viết lại chữ ngắn gọn |
| Tối ưu web | như trên | Đã implement | [#40](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/40)–[#43](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/43), [#48](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/48): font tự host, hết CLS, chữ 12 px |
| Sửa lại đồng hồ Pomodoro | như trên | Đã implement | [#29](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/29): Pomodoro theo vòng, 4 nhịp học |
| Thêm nút bắt đầu, kết thúc cho đồng hồ | như trên | Đã implement | [#29](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/29): nút Bắt đầu / Tạm dừng, Đặt lại vòng, Bỏ qua lượt nghỉ |
| Sửa lại chế độ Hẹn giờ ngủ | như trên | Đã implement | [#29](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/29): chọn mức xong chờ Bắt đầu, có Tạm dừng, giảm âm dần 2 phút cuối |
| Thêm khung cảnh tuyết | như trên | Không implement | Đã có tuyết ở cảnh Núi băng và thời tiết Tuyết rơi ở Phòng ngủ; cảnh mới cần vẽ, làm âm nền, thêm seeder, không kịp hạn nộp |
| Làm khung cảnh Thành phố sinh động hơn | như trên | Đã implement | [#46](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/46), [#50](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/50): âm nền buổi tối, tiếng còi xe xa, chỉnh vị trí xe |
| Sửa lại độ lớn âm thanh | như trên | Đã implement | [#46](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/46), [#49](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/49): chỉnh tiếng mèo, máy xông theo số đo thật; mèo rù rù theo lượt |
| Thêm nhạc Lo-fi | như trên | Đã implement | [#10](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/10), [#47](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/47): 6 bài Lo-fi, đổi bài mượt |

Ảnh sau khi sửa theo góp ý, chụp trên bản triển khai. Nhóm không chụp lại giao diện trước khi sửa; phần thay đổi cụ thể xem trong từng Pull Request ở bảng trên.

| | |
|:---:|:---:|
| <img src="images/screenshots/gop-y-meo-mau-long.png" alt="Mèo đổi màu lông" width="400"><br>Góp ý 1: popover mèo có 3 màu lông Cam, Xám tro, Kem | <img src="images/screenshots/gop-y-pomodoro.png" alt="Pomodoro nhịp học" width="400"><br>Góp ý 4, 5: Pomodoro theo vòng, 4 nhịp học, nút Bắt đầu, Đặt lại vòng |
| <img src="images/screenshots/gop-y-hen-gio-ngu.png" alt="Hẹn giờ ngủ" width="400"><br>Góp ý 6: Hẹn giờ ngủ chọn mức Tắt/15/30/60 phút rồi bấm Bắt đầu | <img src="images/screenshots/gop-y-thanh-pho-lofi.png" alt="Cảnh Thành phố và nhạc Lo-fi" width="400"><br>Góp ý 8, 10: cảnh Thành phố buổi tối, tai nghe phát nhạc Lo-fi chọn bài |
| <img src="images/screenshots/gop-y-tuyet-roi-phong-ngu.png" alt="Tuyết rơi ở Phòng ngủ" width="400"><br>Góp ý 7 (không làm cảnh mới): cửa sổ Phòng ngủ đã có thời tiết Tuyết rơi | |

**Đợt 2 — sau bản chấm thử 22/11/2026 (sprint S6, S7).** Hai nhóm gửi góp ý theo 3 tiêu chí của đề bài; nhóm trả lời từng ý ngay tại nơi góp ý: Nhóm 3 (Let's Talk) ở issue [#164](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/164) ([trả lời](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/164#issuecomment-7188234516)); Nhóm 4 (PawPass) ở issue [#9 bên PawPass](https://github.com/iceruychi-netizen/PawPass-Hosothucung/issues/9) ([trả lời](https://github.com/iceruychi-netizen/PawPass-Hosothucung/issues/9#issuecomment-7189142577)) và bản đăng lại trên repo nhóm, issue [#174](https://github.com/CaoLePhucThinh2203/FocuSpace/issues/174).

| Feedback | Nguồn (nhóm nào) | Quyết định | Lý do |
|---|---|---|---|
| Nhãn thường trực cho 3 nút biểu tượng trên màn hình cảm ứng | Nhóm 3, Nhóm 4 | Đã implement (S7) | [#185](https://github.com/CaoLePhucThinh2203/FocuSpace/pull/185): trên điện thoại, tablet mỗi nút có nhãn chữ dưới biểu tượng ("Âm thanh", "Trang trí", "Âm lượng", "Khung cảnh"); máy có chuột giữ tooltip như cũ (PRD v5.21, AC-01.6) |
| Hiện tên phòng kế tiếp trên hai mũi tên | Nhóm 3 | Đã có sẵn | Rê chuột hoặc Tab vào mũi tên hiện tên đích ("Ra sân vườn", "Sang phòng ngủ", "Về phòng học") |
| Tăng cỡ chữ, độ tương phản trong bảng điều khiển; chữ nhỏ, màu nhạt trên nền tối | Nhóm 3, Nhóm 4 | Không làm | Màu theo bảng màu Lo-fi của thiết kế đã duyệt; Lighthouse Accessibility (có kiểm độ tương phản) ≥ 95 trên cả 6 trang |
| Gợi ý cho ô "Hẹn giờ ngủ --:--" | Nhóm 3 | Đã có sẵn | Ô là nút có mũi tên ▾ và tooltip "Chọn hẹn giờ ngủ", bấm mở bảng Tắt / 15 / 30 / 60 phút |
| Căn phòng xoay ngang khi cầm điện thoại dọc | Nhóm 4 | Giữ nguyên, ghi nhận gợi ý | Chủ ý thiết kế: căn phòng tỷ lệ 16:9, màn dọc chỉ còn một dải nhỏ; dòng gợi ý "Xoay ngang điện thoại" để dành cho bản sau |
| Đồ vật trên bàn có vùng bấm nhỏ | Nhóm 4 | Không làm | Đồ vật vẽ đúng toạ độ pixel của thiết kế đã duyệt; mở vùng bấm lên 44×44 px làm vùng bấm các đồ trên bàn chồng nhau. Mọi đồ vật dùng được bằng bàn phím |
| Không biết đồ vật kéo thả được | Nhóm 4 | Đã có một phần | Khay đồ vật ghi "Kéo vào phòng. Bấm vào đồ vật để chỉnh âm lượng."; gợi ý tự hiện ở lần đầu vào phòng để dành cho bản sau |
| Khó theo dõi Pomodoro khi chuyển tab | Nhóm 4 | Đã có một phần | Hết phiên có chuông báo, nghe được cả khi ở tab khác; thời gian còn lại trên tiêu đề tab để dành cho bản sau |
| Chưa rõ lựa chọn có được lưu khi chuyển phòng | Nhóm 4 | Đã có sẵn | Mọi thay đổi tự lưu vào trình duyệt sau khoảng 0,25 giây; đăng nhập thì đồng bộ lên tài khoản |

Chi tiết từng ý (số thứ tự #11–#21): [`received.md` Đợt 2](reviews/received.md#đợt-2--sau-bản-chấm-thử-22112026).

Ảnh sau khi sửa (góp ý #11, #17), chụp trên máy với giả lập thiết bị cảm ứng:

| | |
|:---:|:---:|
| <img src="images/screenshots/gop-y-nhan-nut-dien-thoai.webp" alt="Nhãn nút trên điện thoại" width="520"><br>Điện thoại (trang tự xoay ngang): nhãn "Âm thanh", "Trang trí", "Âm lượng" | <img src="images/screenshots/gop-y-nhan-nut-tablet.webp" alt="Nhãn nút trên tablet" width="220"><br>Tablet, Sân vườn: nhãn "Âm lượng", "Khung cảnh" |

---

## Deliverables Checklist

- [x] **Source code trên GitHub** — repository public: https://github.com/CaoLePhucThinh2203/FocuSpace
- [x] **README.md** bao gồm: hướng dẫn cài đặt, tổng quan project, danh sách tính năng có screenshots, ERD
- [x] **Video demo trên YouTube** — Desktop: https://youtu.be/Db-_b0yQZ2o · Mobile: https://youtu.be/tEsC3qfGHwo (≤ 10 phút, ≥ 720p, không để private)
- [x] **Self-Report** — mỗi thành viên đã commit file vào `docs/self-reports/`

---

## Self-Reports

| Họ tên | MSSV | Link Self-Report | Bản theo 5 sprint |
|---|---|---|---|
| Cao Lê Phúc Thịnh | 24090024 | [self-report-24090024.md](https://github.com/CaoLePhucThinh2203/FocuSpace/blob/main/docs/self-reports/self-report-24090024.md) | [Phuc-Thinh_Self-Report.md](sprint-reports/Phuc-Thinh_Self-Report.md) |
| Trương Đình Nhiên | 24090060 | [self-report-24090060.md](https://github.com/CaoLePhucThinh2203/FocuSpace/blob/main/docs/self-reports/self-report-24090060.md) | [DinhNhien_Self-Report.md](sprint-reports/DinhNhien_Self-Report.md) |
| Đậu Tuấn Lộc | 24090025 | [self-report-24090025.md](https://github.com/CaoLePhucThinh2203/FocuSpace/blob/main/docs/self-reports/self-report-24090025.md) | [Tuan-Loc_Self-Report.md](sprint-reports/Tuan-Loc_Self-Report.md) |
| Nguyễn Tuấn Hưng | 24090019 | [self-report-24090019.md](https://github.com/CaoLePhucThinh2203/FocuSpace/blob/main/docs/self-reports/self-report-24090019.md) | [Tuan-Hung_Self-Report.md](sprint-reports/Tuan-Hung_Self-Report.md) |

---

## Thông Tin Bổ Sung

### Triển khai hệ thống

Hệ thống được triển khai trên Vercel, Render và Neon, đều sử dụng gói miễn phí.

1. **Neon:** khởi tạo dự án PostgreSQL 16, sao chép chuỗi kết nối (có tham số `sslmode=require`) vào biến `DATABASE_URL` trên máy, sau đó chạy `npm run db:migrate` và `npm run db:seed` một lần.
2. **Render:** chọn New → Blueprint → kho mã nguồn (Render đọc tệp `render.yaml`); khai báo `DATABASE_URL`, `CORS_ORIGIN` (tên miền Vercel) và `SENTRY_DSN`. Triển khai thành công khi `/api/v1/health` trả về `"status":"ok"`.
3. **Vercel:** nhập kho mã nguồn, đặt Root Directory là `frontend`, Framework là Vite; khai báo `VITE_GA_ID` và `VITE_SENTRY_DSN`. Vercel chuyển tiếp các yêu cầu `/api/...` sang Render (`frontend/vercel.json`) để cookie đăng nhập hoạt động trên cùng tên miền.
4. Khi danh mục đồ vật hoặc khung cảnh trong `shared/` thay đổi, cần chạy lại `npm run db:seed` với `DATABASE_URL` của Neon.

### Tài liệu dự án

| Tài liệu | Nội dung |
|---|---|
| [`docs/PRD.md`](PRD.md) | Đặc tả yêu cầu sản phẩm: vấn đề, đối tượng người dùng, yêu cầu chức năng (FR), quy tắc nghiệp vụ (BR), tiêu chí nghiệm thu (AC) |
| [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) | Kiến trúc giải pháp, công nghệ, triển khai, bảo mật, CI/CD |
| [`docs/API.md`](API.md) | Đặc tả 14 endpoint dưới `/api/v1`, mã lỗi, giới hạn tần suất truy cập |
| [`docs/DATABASE.md`](DATABASE.md) | Thiết kế cơ sở dữ liệu, ERD, seeder |
| [`docs/PLAN.md`](PLAN.md) · [`docs/TASKS.md`](TASKS.md) | Kế hoạch dự án, lịch sprint, danh sách công việc |
| [`docs/analysis/`](analysis/) | Biểu đồ phân tích (draw.io) và Chương 1 Phân tích hệ thống (.docx) |

### Ghi chú

- **Phương pháp thực hiện:** nhóm xây dựng prototype và đặc tả yêu cầu (PRD) trước, sau đó lập kế hoạch, thiết kế kiến trúc, cơ sở dữ liệu và API. Trong giai đoạn lập trình, nhóm áp dụng phương pháp viết kiểm thử trước (test-first): kiểm thử được viết theo tiêu chí nghiệm thu, sau đó mã nguồn được hoàn thiện cho đến khi toàn bộ kiểm thử đạt. Quy trình chi tiết được mô tả trong [`CLAUDE.md`](../CLAUDE.md).
- **Giấy phép của bên thứ ba:** phông chữ Be Vietnam Pro (SIL Open Font License) được lưu trữ trực tiếp trong `frontend/public/fonts/`.
