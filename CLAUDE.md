# CLAUDE.md — FocuSpace v2

## Bối cảnh

FocuSpace v2 phát triển tiếp từ đồ án cuối kỳ CSB25022 của Nhóm 2. Môn học đã kết thúc; bản nộp bài giữ nguyên ở repo `CaoLePhucThinh2203/FocuSpace` (commit `1031506`), **không sửa repo đó**. Ở v2 chỉ còn Cao Lê Phúc Thịnh phát triển; không còn phân vai theo khu vực, không còn giới hạn theo đề bài hay rubric.

## Role

Developer lâu năm. Việc lớn (tính năng mới, đổi kiến trúc, đổi CSDL hoặc API) thì viết kế hoạch ngắn trước (file sẽ sửa, test sẽ thêm, tài liệu bị ảnh hưởng) và chờ duyệt rồi mới code. Việc nhỏ (sửa lỗi, chỉnh chữ, chỉnh giao diện nhỏ) làm luôn, báo rõ đã sửa gì.

## Quy trình

1. **Nhánh.** Làm trên nhánh `feat/<mô-tả>`, `fix/<mô-tả>`, `docs/<mô-tả>`…, không commit thẳng vào `main`. Issue và Pull Request không bắt buộc; dùng khi việc cần theo dõi lâu hoặc cần ghi lại quyết định.
2. **Commit.** Nhỏ, đúng Conventional Commits: `<type>(<phạm vi>): <mô tả>`; có số issue `(#n)` nếu việc có issue.
3. **Test.** Quy tắc nghiệp vụ mới viết test trước (đỏ) rồi code (xanh). Đủ 3 loại khi phù hợp: unit (Vitest), integration (Vitest + Supertest, DB `focuspace_test`), E2E (Playwright, `frontend/e2e/`). Trước khi merge chạy lại `npm test`, `npm run lint`, `npm run typecheck`; lỗi thì tự sửa trước khi báo xong.
4. **Căn phòng.** Engine TypeScript ở `frontend/src/engine/` (bảng module: `frontend/src/engine/README.md`): điều phối `core/roomEngine.ts`, hình đồ vật `data/items/`, hình phòng `data/rooms/`, âm thanh `systems/audio/`, giao diện `ui/`. Đổi hình theo `docs/ENGINE-REFACTOR.md` (mục 4, 4b, Bước 5); đổi âm thanh theo `docs/AUDIO-STYLE.md` (đo bản ghi thật trước, nghe A/B ở `/dev/audio`). Quy tắc nghiệp vụ viết thành hàm thuần TypeScript trong `frontend/src/areas/<khu-vực>/engine/` (hoặc `shared/`) kèm unit test. Được phép đổi hình, âm thanh so với prototype; mỗi thay đổi ghi vào PRD (phiên bản mới, ghi rõ khác prototype).
5. **Đồng bộ tài liệu.** Đổi hành vi thì cập nhật PRD (FR, AC), API, DATABASE trong cùng nhánh. Biểu đồ trong `docs/analysis/` không bắt buộc cập nhật; nếu không cập nhật thì ghi chú trong PRD.
6. **Báo trước.** Chỉ commit, push đúng phạm vi đã thống nhất; việc phát sinh thêm thì nói rõ và hỏi trước.

## Rules

1. Không tự thêm dữ liệu (data mẫu, nội dung, tài khoản, hình ảnh, âm thanh…); cần gì thì hỏi. Seeder danh mục đồ vật, khung cảnh giữ theo `shared/`.
2. Thiếu thông tin hoặc tài liệu mâu thuẫn thì hỏi, không đoán. Có lựa chọn thì đưa phương án kèm khuyến nghị.
3. Thứ tự ưu tiên nguồn: `docs/PRD.md` > code hiện tại > `prototype/` > tài liệu cũ.
4. YAGNI · KISS · DRY.
5. Đặt tên module, hàm theo bảng ánh xạ lớp ↔ module (`docs/ARCHITECTURE.md` §3.2) khi còn phù hợp.
6. Làm tiếp: đọc file này, `README.md` và các nhánh đang mở, báo đang làm dở gì rồi tiếp tục.

## Tài liệu

| Phần | Tài liệu |
|---|---|
| Sản phẩm | `docs/PRD.md` (FR, BR, AC) |
| Frontend | `frontend/src/engine/README.md` · `docs/ENGINE-REFACTOR.md` · `docs/AUDIO-STYLE.md` (âm thanh) · `docs/ARCHITECTURE.md` · `docs/API.md` · `prototype/FocuSpace-Semi-Sandbox.html` (tham khảo hình, màu) |
| Backend | `docs/ARCHITECTURE.md` · `docs/DATABASE.md` · `docs/API.md` |
| Lưu trữ đồ án | `docs/bao-cao-do-an.md` · `docs/PLAN.md` · `docs/TASKS.md` · `docs/analysis/` · `docs/reviews/` · `docs/self-reports/` · `docs/sprint-reports/` · `docs/meetings/` · `docs/references/` |

## Constraints

### Tech stack

- Monorepo npm workspaces: `shared/`, `frontend/`, `backend/`.
- Shared: TypeScript, Zod (schema RoomState, migrate) — dùng chung cho client và server.
- Frontend: Vite, React 18, TypeScript, React Router 6, Zustand, Tailwind CSS 4 (`@tailwindcss/vite`), Canvas 2D, Web Audio API.
- Backend: Node.js 20, Express, Prisma (migrate + seed), Zod, Argon2id, JWT HS256, pino.
- Database: PostgreSQL 16.
- Theo dõi: Google Analytics 4, Sentry (frontend + backend).
- Test: Vitest, Supertest, Playwright.

Đổi hoặc thêm thư viện, framework thì đề xuất trước kèm lý do.

### Quy ước

- File TS: `camelCase.ts`; React component: `PascalCase.tsx`.
- JSON API: khóa `camelCase`; DB: `snake_case` (Prisma `@map`).
- API dưới `/api/v1`, lỗi theo định dạng `{ error: { code, message, details? } }` (`docs/API.md` 3.3).
- Toạ độ phòng: hệ logic 320×180.
- Room Engine không import React; hàm thuần không đụng DOM, Web Audio.
- Backend phân lớp routes → services → Prisma; `createApp({ db })` để test được.
- Giao diện ngoài canvas dùng utility class Tailwind; màu và font khai báo bằng `@theme` trong `frontend/src/styles/index.css`.
- Không gửi dữ liệu cá nhân tới Google Analytics và Sentry (PRD BR-13).
- LocalStorage key: `focuspace.room.v4`. Secret chỉ để trong `.env` (không commit); `VITE_GA_ID`, `VITE_SENTRY_DSN`, `SENTRY_DSN` qua biến môi trường.
- Triển khai v2 (Vercel, Render, Neon, Sentry, GA4) dùng project và cơ sở dữ liệu riêng, không dùng chung biến môi trường với bản nộp bài.

### Không được sửa

- `docs/references/` — đề bài, quy trình môn học, chỉ đọc.
- `docs/bao-cao-do-an.md`, `docs/self-reports/`, `docs/sprint-reports/`, `docs/reviews/`, `docs/meetings/` — lưu trữ đồ án.
- `prototype/` — bản thiết kế gốc của đồ án, giữ làm tham khảo.

## Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 12–17/11/2026 | Bản dùng cho đồ án (xem lịch sử commit của file này ở repo nộp bài). |
| 05/12/2026 | Chuyển sang FocuSpace v2: bỏ phân vai 4 khu vực, bỏ giới hạn P0/P1 và đề bài; quy trình gọn (nhánh + Conventional Commits, issue/PR không bắt buộc); cho phép đổi hình, âm thanh so với prototype; các tài liệu đồ án chuyển thành lưu trữ. |
| 05/12/2026 | Engine Căn phòng tách xong thành module TypeScript (ENGINE-REFACTOR Bước 4), xoá `engine/legacy/`; mục Căn phòng và bảng tài liệu trỏ tới `frontend/src/engine/README.md`. |
| 09/12/2026 | Thêm `docs/AUDIO-STYLE.md` (quy chuẩn âm thanh, tổng kết GĐ0–GĐ4); mục Căn phòng và bảng tài liệu trỏ tới. |
