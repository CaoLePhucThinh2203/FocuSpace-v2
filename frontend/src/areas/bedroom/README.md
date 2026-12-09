# bedroom — Tuấn Lộc

**Khu vực:** Phòng ngủ, tài khoản & thống kê · nhãn GitHub `area:bedroom` · danh sách task: `docs/TASKS.md`, mục Tuấn Lộc.

## Thư mục này (frontend)

- `components/StatsPanel.tsx` — phần Thống kê học tập (L13), nằm trong trang Tài khoản từ PRD v6.19; `index.ts` chuyển /stats cũ về /account#thong-ke
- `engine/sleepTimer.ts` — Hẹn giờ ngủ Tắt/15/30/60 phút, Bắt đầu/Tạm dừng, giảm dần 2 phút cuối (L3, có test)

## Phần trong engine Căn phòng (`frontend/src/engine/`)

Hình Phòng ngủ: `data/rooms/bed.ts` (lớp tĩnh, ánh sáng), `data/rooms/bedAnim.ts` (bầu trời đêm, dây đèn, người ngủ, đèn ngủ, đồng hồ treo tường); âm Phòng ngủ: `systems/audio/synth.ts`, `sounds.ts`; giao diện Hẹn giờ ngủ (ô header, bảng chọn): `ui/sleep.ts`. Quy tắc mới viết thành hàm thuần ở `engine/` kèm test rồi gọi từ engine. Chi tiết: `frontend/src/engine/README.md`.

## Backend tương ứng

Xem `backend/src/areas/bedroom/README.md`.
