# Engine Căn phòng

Engine vẽ canvas, âm thanh Web Audio, đồ vật, khay, popover, Pomodoro, hẹn giờ ngủ của trang `/room` (`frontend/src/areas/study/pages/Room.tsx` gọi `startRoomEngine()` trong `core/roomEngine.ts`). Bản đầu là phần `<script>` của `prototype/web/room.html`; Bước 0–4 của `docs/ENGINE-REFACTOR.md` tách thành các module TypeScript dưới đây mà **không đổi hình, âm thanh, hành vi** (ảnh mẫu khớp từng pixel). `prototype/FocuSpace-Semi-Sandbox.html` chỉ dùng để đối chiếu hình, màu.

Engine không import React. Quy tắc nghiệp vụ (BR/AC) là **hàm thuần** có unit test ở `shared/` và `frontend/src/areas/<khu-vực>/engine/`; engine import và gọi lại.

## Cấu trúc

| Thư mục / file | Nội dung | Chủ khu vực |
|---|---|---|
| `core/roomEngine.ts` | Điều phối: cấu hình phòng (`ROOMCFG`: tên, vùng bấm, đồ vật, cách vẽ nền `drawBack` và một nhịp `step`, dòng âm lượng `mixRows` — mọi thứ riêng của một phòng khai báo ở đây), vòng lặp 10 FPS (`tick`), dựng / dọn phòng, hook kiểm thử | Thịnh |
| `core/engine.ts` | Kiểu `Engine`: ngữ cảnh dùng chung, các hệ thống gọi nhau qua đây | Thịnh |
| `core/config.ts`, `core/state.ts` | `config.ts`: hằng số riêng của engine; kích thước phòng, điểm nghe, Spatial Audio, tên / cỡ / âm lượng đồ vật, khung cảnh lấy từ `shared/` (sửa ở đó); `state.ts`: đọc / chuyển bản lưu LocalStorage `focuspace.room.v4` | Thịnh |
| `core/viewport.ts` | Xoay trang trên điện thoại dựng dọc, toạ độ con trỏ, `$`, `fmt` | Thịnh |
| `core/pixel.ts`, `core/pixelRenderer.ts`, `core/layerCache.ts` | Hàm vẽ pixel; vẽ dữ liệu hình đồ vật; canvas phụ cho lớp tĩnh | Thịnh |
| `data/items/*.ts` | Hình 18 đồ vật (dữ liệu pixel, mục 4 của ENGINE-REFACTOR) | Hưng |
| `data/characters/defaultCharacter.ts`, `layout.ts` | Nhân vật mặc định: 3 hình pixel Phòng học 38×44, Sân vườn 38×68, Phòng ngủ 26×24; `layout.ts`: vị trí trong phòng, mốc phòng cho Xưởng vẽ, đổi toạ độ phòng ↔ lưới (Phòng ngủ xoay 90°). Nhân vật người dùng tự vẽ ở Xưởng vẽ `/studio` lưu ở LocalStorage `focuspace.character.v2`, engine nạp lúc khởi động (`areas/study/engine/character.ts` `loadCharacter`, PRD FR-PAGE-09 v6.5) | Thịnh |
| `data/rooms/study.ts`, `studyAnim.ts`, `character.ts` | Phòng học: lớp tĩnh, bàn, ánh sáng; cửa sổ theo thời tiết, lửa lò sưởi; nhân vật vẽ từ hình pixel theo phòng (`drawStudyCharacter`, `drawGardenCharacter`, `drawSleepHead`, `setCharacter`), code chỉ vẽ trang sách lật, nốt nhạc | Thịnh |
| `data/rooms/bed.ts`, `bedAnim.ts` | Phòng ngủ: lớp tĩnh, ánh sáng; bầu trời đêm, dây đèn, người ngủ, đèn ngủ, đồng hồ treo tường | Lộc |
| `data/rooms/out.ts`, `outBack.ts`, `outGround.ts`, `outHouse.ts`, `outTree.ts`, `outShapes.ts`, `outAnim.ts`, `treeShadow.ts`, `canopyShade.ts` | Sân vườn: `out.ts` ghép các lớp và ánh sáng, từng phần ở `outBack` (phông sau), `outGround` (mặt đất), `outHouse` (nhà gỗ), `outTree` (cây lớn), `outShapes` (khối dùng lại). Trời, khung cảnh, nhà, cây, ánh sáng; mây, xe, sóng, chim, xích đu; bóng cây lớn chiếu theo hình tán; tô tán cây lớn một khối, màu theo cảnh | Nhiên |
| `data/rooms/curtains.ts` | Rèm hai phòng trong nhà (hình học có test + hàm vẽ) | Thịnh |
| `data/rooms/bedBody.ts` | Dáng người nằm dưới chăn ở Phòng ngủ theo độ dài thân Ngắn / Trung / Dài chọn ở Xưởng vẽ (hàm thuần có test, PRD v6.8) | Thịnh |
| `systems/particles.ts` | Mưa, giọt nước trên kính, sao, tuyết, lá rơi, khói | Thịnh |
| `systems/sprites.ts` | Vẽ đồ vật lên canvas riêng; `ITEM_FX` (nhiễu Tivi, số đồng hồ, cánh quạt, đĩa than) | Hưng |
| `systems/lighting.ts` | Nguồn sáng đồ vật cho lớp ánh sáng | Hưng |
| `systems/audio/` | `graph.ts` (AudioContext, `Emitter` phát âm nền nhiều lớp + tiếng lẻ ngẫu nhiên; `marked` báo lúc tiếng lẻ có đánh dấu đang kêu — ánh chớp trước tiếng sấm), `synth.ts` (âm tổng hợp: Tivi, mèo, dế, quạt, thành phố…; gom các module âm thật bên dưới), `dsp.ts` (khối dựng dùng chung: lọc SVF, nhiễu, xung, mode, bọt khí, pan), âm thật theo bản ghi (PRD v6.12): `rain.ts` (mưa trên đất, lá, nước, kính, ngói; `MidOpts.limit` nén đỉnh), `thunder.ts` (sấm), `fire.ts` (lửa lò sưởi), `birds.ts` (chim hót, cu gáy, gõ kiến, hải âu), `waves.ts` (sóng biển), `wind.ts` (gió từng cơn, lá xào xạc), `bell.ts` (chuông xoay báo hết giai đoạn Pomodoro, PRD v6.13), `musicbox.ts` (hộp nhạc lược thép, PRD v6.13), `bed.ts` (hàm thuần: vòng lặp liền mạch, lịch tiếng lẻ — `PoolSpec` có `mono`, `delay`, `marks` —, trộn sẵn), `ambience.ts` (bảng âm nền ba phòng), `metrics.ts` (đo âm: dB, chỗ nối, mức lặp, phổ, `profile` so với bản ghi thật), `lofi.ts` (nhạc Lo-fi: trộn nốt, chuỗi băng từ / đĩa than, PRD v6.14), `lofiInstruments.ts` (hàm thuần: Rhodes, bass, sáo, chuông nhỏ, trống, vang phòng, băng chao, rè đĩa than), `lofiArrange.ts` (hàm thuần: bố cục ~1,5 phút, swing, dẫn bè, bass, giai điệu, trống), `bedRender.ts` (hàm thuần: dựng một âm nền thành mảng mẫu, PRD v6.16), `bedWorker.ts` (Web Worker dựng âm nền), `bedBuilder.ts` (hàng đợi dựng theo ưu tiên, dựng ở luồng chính khi không có worker), `cacheKeep.ts` (hàm thuần: giữ âm đang dùng + 1 âm vừa nghe), `sounds.ts` (âm nền dựng khi cần ở worker, nguồn âm cố định, âm đồ vật, mèo rù rù); nghe A/B ở `/dev/audio` (bản dev); quy chuẩn, số đo bản ghi thật: `docs/AUDIO-STYLE.md` | Hưng (âm Phòng ngủ: Lộc, âm khung cảnh: Nhiên) |
| `systems/interaction.ts`, `systems/drag.ts` | Tỷ lệ hiển thị, vùng bấm cố định, thêm / đặt / xoá đồ, bấm mèo; `drag.ts`: kéo thả, phím mũi tên | Hưng |
| `ui/tray.ts`, `ui/popover.ts`, `ui/popoverPanels.ts`, `ui/dragMeter.ts` | Thanh công cụ, khay đồ vật, bảng âm lượng, khay Khung cảnh; popover (mở / đóng, vị trí) và nội dung từng bảng — thêm bảng mới ở `popoverPanels.ts`; thanh đo Trái / Phải khi kéo | Hưng |
| `ui/pomodoro.ts` | Pomodoro theo vòng, bảng Nhịp học | Thịnh |
| `ui/sleep.ts` | Hẹn giờ ngủ | Lộc |
| `ui/roomNav.ts` | Chuyển phòng, mũi tên / cửa, đổi khung cảnh | Thịnh |
| `tools/capture.ts` | Chụp hàm vẽ cũ thành dữ liệu đồ vật (Bước 2) | Thịnh |

## Hàm thuần (quy tắc nghiệp vụ)

| Module | Engine gọi ở | Quy tắc | Người |
|---|---|---|---|
| `shared/src/spatial.ts`, `catalog.ts`, `scenes.ts`, `roomState.ts`, `migrate.ts` | `core/config.ts` lấy hằng số, danh mục, công thức từ đây; `core/state.ts` cùng định dạng bản lưu (server, đồng bộ `/room-state`) | BR-06, BR-07, BR-12 | Hưng, Nhiên, Thịnh, Lộc |
| `areas/study/engine/pomodoro.ts` | `ui/pomodoro.ts` | BR-01, AC-05.3–05.7 | Thịnh |
| `areas/study/engine/rooms.ts` | `ui/roomNav.ts` (`NAVS`, `switchRoom`) | FR-NAV-01→03, AC-01.2, AC-05.8 | Thịnh |
| `areas/bedroom/engine/sleepTimer.ts` | `ui/sleep.ts` | BR-02, FR-TIME-03 | Lộc |
| `areas/items-audio/engine/placement.ts` | `systems/interaction.ts` (`clampPos`, `addItem`), `ROOMCFG.surfaces/shelves` | BR-03→06, AC-04.2, AC-04.4 | Hưng |
| `areas/items-audio/engine/catPurr.ts`, `catPose.ts` | `systems/audio/sounds.ts`, `systems/sprites.ts` | PRD v5.18 | Hưng |
| `lib/time.ts` | `ui/pomodoro.ts` (tiếng tích tắc) | AC-05.6 | Thịnh |

Thêm quy tắc mới: viết hàm thuần trong thư mục khu vực, test trước, rồi gọi từ engine. File chung (`core/`, `systems/`, `ui/`) sửa qua PR gán Thịnh duyệt.

## Đổi hình

Theo `docs/ENGINE-REFACTOR.md` mục 4 (đồ vật), 4b (phòng) và Bước 5: thay thân hàm vẽ / dữ liệu, giữ tên hàm và tham số, cập nhật ảnh mẫu.

## Hook kiểm thử

`core/roomEngine.ts` gắn `window.__focuspace` (state, ROOM, sleep, pomo, switchRoom, renderFrames, paintItem…) để test E2E đọc trạng thái và vẽ tất định; kiểu khai báo ở `frontend/e2e/focuspaceHook.ts`. Engine báo thông điệp ngắn cho người dùng bằng sự kiện `focuspace:notice` (ví dụ "Phòng đã đầy…"), `Room.tsx` hiện ở ô `role="status"`.
