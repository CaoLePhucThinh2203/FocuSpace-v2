# FocuSpace v2

Phòng học ảo phong cách pixel, có nhạc Lo-fi và âm thanh theo vị trí, giúp tập trung khi học và làm việc. Căn phòng gồm ba không gian (Phòng học, Phòng ngủ, Sân vườn), có đồng hồ Pomodoro, hẹn giờ ngủ và trang Thống kê thời gian tập trung.

FocuSpace v2 là bản **phát triển tiếp** từ đồ án cuối kỳ môn Web Design and Development (CSB25022) của Nhóm 2. Bản nộp bài được giữ nguyên ở repo [CaoLePhucThinh2203/FocuSpace](https://github.com/CaoLePhucThinh2203/FocuSpace) (commit `1031506`, 29/11/2026); báo cáo đồ án lưu tại [`docs/bao-cao-do-an.md`](docs/bao-cao-do-an.md).

**Bản chạy thử:** https://focu-space-v2.vercel.app (backend dùng gói miễn phí của Render, lần mở đầu sau một thời gian không dùng có thể chờ khoảng một phút).

| | |
|:---:|:---:|
| <img src="docs/images/screenshots/trang-chu.jpg" alt="Trang chủ" width="400"><br>Trang chủ | <img src="docs/images/screenshots/can-phong-hoc.jpg" alt="Phòng học" width="400"><br>Căn phòng – Phòng học |
| <img src="docs/images/screenshots/can-phong-ngu.jpg" alt="Phòng ngủ" width="400"><br>Căn phòng – Phòng ngủ | <img src="docs/images/screenshots/can-san-vuon.jpg" alt="Sân vườn" width="400"><br>Căn phòng – Sân vườn |

## Tính năng

- Căn phòng ba không gian vẽ bằng Canvas 2D; kéo thả tối đa 25 đồ vật mỗi phòng; tùy chỉnh thời tiết, rèm, thảm, khung cảnh Sân vườn.
- Âm thanh tổng hợp bằng Web Audio API, to nhỏ và lệch trái phải theo vị trí đồ vật; Bảng âm lượng; 6 bản nhạc Lo-fi.
- Đồng hồ Pomodoro 4 nhịp học; Hẹn giờ ngủ 15/30/60 phút, giảm âm dần 2 phút cuối.
- Tài khoản: đăng ký, đăng nhập, đổi tên, xóa tài khoản; tự lưu và đồng bộ trạng thái phòng lên máy chủ.
- Thư viện 17 đồ vật và 5 khung cảnh từ cơ sở dữ liệu, lọc theo phòng và nhóm.
- Thống kê số phút tập trung, số phiên Pomodoro theo 7 ngày, 30 ngày hoặc toàn bộ.

## Công nghệ

| Layer | Công nghệ |
|---|---|
| Frontend | Vite, React 18, TypeScript, React Router 6, Zustand, Tailwind CSS 4, Canvas 2D, Web Audio API |
| Backend | Node.js 20, Express, Prisma, Zod, Argon2id, JWT HS256, pino |
| Database | PostgreSQL 16 |
| Theo dõi | Google Analytics 4, Sentry |
| Kiểm thử | Vitest, Supertest, Playwright |

## Cài đặt và chạy

Yêu cầu: Node.js ≥ 20, PostgreSQL 16 (cài cục bộ hoặc tạo miễn phí trên Neon).

```bash
git clone https://github.com/CaoLePhucThinh2203/FocuSpace-v2.git
cd FocuSpace-v2
npm install

cp .env.example backend/.env        # Windows: copy .env.example backend\.env
# Điền DATABASE_URL và JWT_SECRET vào backend/.env

npm run db:migrate                  # tạo bảng
npm run db:seed                     # nạp 17 đồ vật và 5 khung cảnh

npm run dev                         # Web: http://localhost:5173 · API: http://localhost:3000/api/v1
```

Kiểm thử: `npm test` (unit và integration, tự tạo cơ sở dữ liệu tạm `focuspace_test`), `npm run test:e2e` (Playwright), `npm run lint`, `npm run typecheck`, `npm run build`.

Triển khai (Vercel, Render, Neon): xem mục *Triển khai hệ thống* trong [`docs/bao-cao-do-an.md`](docs/bao-cao-do-an.md#triển-khai-hệ-thống). FocuSpace v2 dùng project và cơ sở dữ liệu riêng, không dùng chung với bản nộp bài.

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Yêu cầu sản phẩm: chức năng (FR), quy tắc nghiệp vụ (BR), tiêu chí nghiệm thu (AC) |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Kiến trúc, công nghệ, triển khai, bảo mật |
| [`docs/API.md`](docs/API.md) | Đặc tả API dưới `/api/v1` |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Thiết kế cơ sở dữ liệu, ERD, seeder |
| [`docs/bao-cao-do-an.md`](docs/bao-cao-do-an.md) | Báo cáo đồ án (lưu trữ) |
| [`CLAUDE.md`](CLAUDE.md) | Quy trình làm việc của v2 |

## Ghi công

FocuSpace bắt đầu là đồ án của **Nhóm 2**, VNUK, học kỳ 1 năm học 2026–2027:

| Thành viên | Phần đã làm trong đồ án |
|---|---|
| Cao Lê Phúc Thịnh | Trưởng nhóm; Phòng học, Trang chủ, Thư viện, Tài khoản, Giới thiệu & Liên hệ, đồng bộ phòng; repo, CI, triển khai |
| Nguyễn Tuấn Hưng | Đồ vật, khay đồ vật, âm thanh; API danh mục đồ vật; tối ưu Lighthouse |
| Trương Đình Nhiên | Sân vườn và 5 khung cảnh; API khung cảnh, telemetry; Google Analytics, Sentry |
| Đậu Tuấn Lộc | Phòng ngủ, Hẹn giờ ngủ; đăng ký, đăng nhập, thống kê; E2E responsive |

FocuSpace v2 do **Cao Lê Phúc Thịnh** phát triển một mình (từ 05/12/2026). Liên hệ: caolephucthinh2203@gmail.com.

Phông chữ Be Vietnam Pro (SIL Open Font License) được lưu trong `frontend/public/fonts/`.
