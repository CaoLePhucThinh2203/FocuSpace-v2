# study — Phúc Thịnh

**Khu vực:** Phòng học, quản lý repo, các trang còn lại · nhãn GitHub `area:study · area:pages · area:repo` · danh sách task: `docs/TASKS.md`, mục Phúc Thịnh.

## Thư mục này (frontend)

- `pages/` — Home, Library, Account, About, NotFound, Room (T10, T11, T13, T14)
- `components/` — NavBar, SiteNav, Footer, Layout (T11)
- `roomSync.ts` — đồng bộ phòng với `/room-state`, hộp thoại hợp nhất (T12)
- `engine/markup.ts`, `engine/room.css` — khung HTML/CSS của Căn phòng
- `engine/rooms.ts` — bảng mũi tên/cửa nhà, quy tắc chuyển phòng (T7, có test)
- `engine/pomodoro.ts` — chu kỳ Pomodoro theo vòng, 4 nhịp học (T7, có test)
- `pages/Studio.tsx`, `components/PixelEditor.tsx`, `engine/character.ts`, `engine/pixelEdit.ts` — Xưởng vẽ: tự vẽ 3 hình nhân vật theo phòng (Phòng học, Sân vườn, Phòng ngủ) có đường mốc phòng, dùng cho Căn phòng, chép / dán code nhân vật (PRD FR-PAGE-09, có test); trình vẽ dùng chung với trang dev `/dev/pixel`

## Phần trong engine Căn phòng (`frontend/src/engine/`)

Vẽ Phòng học: `data/rooms/study.ts`, `studyAnim.ts`, `character.ts`, `curtains.ts`; cấu hình phòng, vòng lặp, khởi động: `core/roomEngine.ts`; giao diện Pomodoro: `ui/pomodoro.ts`; chuyển phòng: `ui/roomNav.ts`. Quy tắc mới viết thành hàm thuần ở `engine/` kèm test rồi gọi từ engine. Chi tiết: `frontend/src/engine/README.md`.

## Backend tương ứng

Xem `backend/src/areas/study/README.md`.
