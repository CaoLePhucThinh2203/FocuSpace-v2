# items-audio — Tuấn Hưng

**Khu vực:** Đồ vật, bảng đồ vật, âm thanh · nhãn GitHub `area:items-audio` · danh sách task: `docs/TASKS.md`, mục Tuấn Hưng.

## Thư mục này (frontend)

- `engine/placement.ts` — quy tắc đặt đồ BR-03→06, hình học mặt bàn/giá/tủ, giới hạn 25 đồ và câu thông báo "Phòng đã đầy…" (H4, có test)
- Số đo Lighthouse `/room` trước/sau và nhật ký tối ưu (H12): `docs/lighthouse/README.md`
- Danh mục 18 đồ vật và công thức âm thanh không gian nằm ở `shared/src/catalog.ts`, `shared/src/spatial.ts` (H3, H5)

## Phần trong engine Căn phòng (`frontend/src/engine/`)

Âm thanh: `systems/audio/` (đồ thị Web Audio, âm tổng hợp, Lo-fi, định tuyến theo phòng); hình đồ vật: `data/items/`, `systems/sprites.ts`; kéo thả: `systems/interaction.ts`; thanh công cụ + khay, bảng âm lượng: `ui/tray.ts`; popover: `ui/popover.ts`. Quy tắc mới viết thành hàm thuần ở `engine/` kèm test rồi gọi từ engine. Chi tiết: `frontend/src/engine/README.md`.

## Backend tương ứng

Xem `backend/src/areas/items-audio/README.md`.
