# Tách và nâng cấp Room Engine

Kế hoạch tách `frontend/src/engine/legacy/roomEngine.js` (≈ 3.460 dòng) thành các module có dữ liệu riêng, cache lớp vẽ và lớp ánh sáng độc lập, **giữ nguyên 100% vẽ bằng code**. Hình ảnh sau này có thể thay bằng dữ liệu hình đẹp hơn (xem mục 4), nhưng việc tách engine không đổi hình.

## 1. Mục tiêu và giới hạn

**Mục tiêu**

- Engine dễ đọc, dễ sửa: mỗi đồ vật, mỗi phòng, ánh sáng, tương tác, âm thanh nằm ở module riêng, có test.
- Hình của đồ vật mô tả bằng **dữ liệu** (bảng màu + khung hình pixel, hoặc hàm vẽ), để thay hình mà không đụng logic.
- Vẽ nhanh hơn: lớp tĩnh và từng khung hình đồ vật được vẽ sẵn một lần, mỗi khung hình chỉ `drawImage`.

**Không làm trong đợt này**

- Không đổi hình, màu, toạ độ, âm thanh. Mỗi bước phải giống **từng pixel** ảnh mẫu (mục 6, Bước 0).
- Không đổi lưới logic 320×180, không trộn mật độ pixel (đồ vật vẽ ×2 cạnh phòng ×1).
- Không chuyển sang Next.js / SSR. Dự án là Vite + React chạy trên trình duyệt.

## 2. Hiện trạng (05/12/2026)

- Một file `roomEngine.js`: hằng số, state, âm thanh tổng hợp, vẽ 3 phòng, đồ vật, ánh sáng, tương tác, khay, popover, vòng lặp.
- Vòng lặp `requestAnimationFrame` gọi `tick()` mỗi 100 ms; `tick()` tăng `frame`, vẽ lớp hoạt hoạ (`animCv`), ánh sáng (`lightCv`, 160×90), rồi vẽ đồ vật.
- Đã có cache: `deskCache` (bàn học), `fgCache` (nhà + cây Sân vườn), canvas riêng cho cây lớn, đầu nhân vật Phòng ngủ, đồng hồ treo tường; ánh sáng Phòng ngủ dùng `destination-out` ở 160×90 rồi phóng lên.
- Quy tắc nghiệp vụ đã tách, có test: `shared/src/spatial.ts` (gain/pan), `areas/items-audio/engine/placement.ts`, `catPurr.ts`, `areas/bedroom/engine/sleepTimer.ts`, `areas/study/engine/pomodoro.ts`, `rooms.ts`. Danh mục đồ vật (tên, kích thước, phòng, nhóm) ở `shared/src/catalog.ts`, server dùng để seed.
- E2E dựa vào hook `window.__focuspace` (`state`, `ROOM`, `switchRoom`, `pomo`, `itemsById`…). **Giữ nguyên tên và hành vi các hook này.**

## 3. Cấu trúc đích

```
frontend/src/engine/
├── core/
│   ├── roomEngine.ts        # điều phối: vòng lặp, setupRoom/teardownRoom, hook kiểm thử (≈150–200 dòng)
│   ├── layerCache.ts        # canvas phụ cho lớp tĩnh, đánh dấu dirty khi đổi phòng / thời tiết / cảnh / rèm
│   ├── pixelRenderer.ts     # dữ liệu pixel → ImageBitmap, cache theo `itemId:state:frame`
│   └── canvas.ts            # tạo canvas phụ (OffscreenCanvas, fallback <canvas>), luôn tắt imageSmoothing
├── data/
│   ├── palettes.ts          # bảng màu theo phòng / thời tiết
│   ├── rooms/               # study.ts, bed.ts, out.ts (cấu trúc phòng, vùng bấm cố định)
│   └── items/               # 1 file / đồ vật: hình (palette, frames | draw, light, shadow)
├── systems/
│   ├── lighting.ts          # lớp ánh sáng 160×90 + glow; nguồn sáng khai báo trong dữ liệu đồ vật
│   ├── particles.ts         # mưa, tuyết, lá rơi, tàn lửa, khói
│   ├── interaction.ts       # hitbox, kéo thả (gọi placement.ts)
│   └── audio.ts             # Web Audio (gọi shared/spatial.ts)
├── tools/
│   ├── capture.ts           # chạy hàm vẽ cũ lên canvas phụ → palette + frames (chuyển đồ vật cũ sang dữ liệu)
│   └── spriteExporter.ts    # xuất dữ liệu đồ vật ra PNG / sprite sheet
└── legacy/roomEngine.js     # thu nhỏ dần, xoá khi rút hết
```

Tên, kích thước, phòng, nhóm của đồ vật **chỉ khai báo ở `shared/src/catalog.ts`**; `data/items/*` chỉ chứa phần hình.

## 4. Dữ liệu hình đồ vật (hợp đồng để thay hình từ nguồn ngoài)

```ts
// frontend/src/engine/data/items/candle.ts
import type { ItemArt } from "../types";

export const candle: ItemArt = {
  type: "candle",                       // trùng mã trong shared/src/catalog.ts
  anchor: { x: 3, y: 12 },              // điểm neo ở đáy, đơn vị pixel logic
  shadow: { rx: 3, ry: 1, opacity: 0.35 },
  light: { states: ["on"], offset: { x: 3, y: 1 }, radius: 20, color: "#ffb347", intensity: 0.85, flicker: { speed: 0.08, amplitude: 0.12 } },
  palette: { ".": null, w: "#f4ebd9", s: "#d5c3a6", o: "#8c765a", f: "#fff3b0", g: "#ff9f1c" },
  states: {
    off: { fps: 0, frames: [[ /* mỗi phần tử là 1 hàng, mỗi ký tự là 1 pixel theo palette */ ]] },
    on: { fps: 6, frames: [[ /* frame 1 */ ], [ /* frame 2 */ ]] },
  },
  // Thay cho `frames` khi hình phụ thuộc thời gian / ngẫu nhiên (nhiễu Tivi, lửa, mưa):
  // draw?: (ctx, t, state) => void
};
```

**Quy ước khi đưa hình từ chatbot / công cụ khác vào**

1. Kích thước theo lưới logic 320×180, **1 ký tự = 1 pixel logic**; giữ đúng kích thước trong `catalog.ts` (hoặc đổi cả `catalog.ts` + seeder + vùng bấm trong cùng nhánh).
2. Chỉ dùng màu trong `palette` của file; `.` là trong suốt.
3. Đặt `anchor` ở đáy giữa của vật; đồ có ánh sáng khai báo `light` thay vì vẽ quầng sáng vào frame.
4. Hình phụ thuộc thời gian thì viết hàm `draw(ctx, t, state)` thuần, không đụng DOM / Web Audio.
5. Mở `/dev/sprites` (Bước 1) để xem mọi trạng thái trước khi merge; cập nhật ảnh mẫu (Bước 0) trong cùng nhánh, ghi PRD là đổi hình.

## 5. Thứ tự vẽ mỗi khung hình

1. **Lớp tĩnh** (cache): tường, sàn, khung cửa sổ, nội thất cố định. Vẽ lại chỉ khi dirty.
2. **Bóng tiếp xúc** dưới đồ vật người dùng đặt.
3. **Lớp động**: nhân vật, đồ vật có hoạt hoạ, cây cỏ, mưa ngoài cửa sổ (clip theo khung cửa).
4. **Ánh sáng** ở 160×90: phủ màu môi trường, đục / pha sáng tại nguồn sáng, ghép bằng `multiply`, thêm glow bằng `screen` / `lighter`; lượng tử dải sáng 3–4 bậc nếu bị "dán đè".
5. **Hạt và hậu kỳ**: bụi trong tia sáng, tàn lửa, khói cà phê.

Lưu ý: `imageSmoothingEnabled = false` trên mọi context, đặt lại sau khi đổi `width` / `height`; hàm tính toán (cường độ flicker, hitbox, snap, pan) là hàm thuần có unit test.

## 6. Các bước

Mỗi bước: nhánh riêng → ảnh mẫu Bước 0 khớp 100% (trừ bước chủ ý đổi hình) → toàn bộ test xanh → merge.

| Bước | Việc | Xong khi |
|---|---|---|
| **0. Mốc so sánh** ✅ | Hook kiểm thử vẽ tất định (`renderFrames`, dừng vòng lặp); `Math.random` gieo hạt, giờ cố định; E2E `engine-golden.spec.ts` chụp ảnh mẫu các phòng / trạng thái; `engine-perf.spec.ts` đo thời gian `tick()` (CPU chậm 4×) | Chạy 2 lần ảnh giống hệt; số đo ghi vào mục 7 |
| **1. Trang `/dev/sprites`** ✅ | Chỉ bật khi `import.meta.env.DEV`: lưới đồ vật, đổi state, zoom 1×/2×/4×/8×, 5 nền, xuất PNG; vẽ bằng hook `itemTypes`/`paintItem` qua `/room` trong iframe ẩn (ánh sáng thử để Bước 3) | Xem được 17 đồ vật ở mọi trạng thái |
| 2. `pixelRenderer` + `tools/capture` | Chuyển 3 đồ vật mẫu (nến, mèo, chồng sách) sang dữ liệu bằng công cụ chụp từ hàm vẽ cũ | Ảnh mẫu khớp; chốt kiểu `ItemArt` |
| 3. `layerCache` + `lighting` | Tách cache lớp tĩnh và ánh sáng đang có; nguồn sáng đọc từ dữ liệu đồ vật | Ảnh mẫu khớp; thời gian `tick()` không tăng |
| 4. Rút dần | `audio` → `interaction` → 14 đồ vật còn lại → dữ liệu 3 phòng → `particles` | `legacy/roomEngine.js` bị xoá; hook `__focuspace` giữ nguyên |

## 7. Số đo hiệu năng

Thời gian một lần `tick()` (vẽ lớp hoạt hoạ, ánh sáng, đồ vật), 300 khung hình sau 30 khung làm nóng, Chromium, CPU chậm 4× (`Emulation.setCPUThrottlingRate`), máy Windows của người phát triển. Đo bằng `e2e/engine-perf.spec.ts` (`$env:PERF=1; npx playwright test e2e/engine-perf.spec.ts --project=desktop`). Chỉ tính thời gian JavaScript gửi lệnh vẽ, không tính phần GPU ghép hình.

| Mốc | Phòng học | Phòng ngủ | Sân vườn (Thành phố) |
|---|---|---|---|
| Bước 0, 05/12/2026 | tb 9,3 ms · p95 11 ms · max 15–17 ms | tb 3,5 ms · p95 5 ms · max 6–7 ms | tb 0,4 ms · p95 1 ms |

Vòng lặp vẽ mỗi 100 ms, nên cả 3 phòng còn dư nhiều. Phòng học tốn nhất; Bước 3 so lại bảng này.

## 7a. Ảnh mẫu

`e2e/engine-golden.spec.ts`, 17 ảnh ở project `desktop` (1280×800), so khớp từng pixel (`threshold: 0`, `maxDiffPixels: 0`): Phòng học mặc định, 4 thời tiết, phòng tối (rèm đóng, tắt đèn, tắt lò); Phòng ngủ 3 thời tiết, phòng tối, mèo màu lông 1 và 2; Sân vườn 5 khung cảnh. Vẽ tất định nhờ `e2e/engineHarness.ts`: giờ cố định 05/12/2026 21:30, `Math.random` gieo hạt 42 (gieo lại trước khi vẽ), vòng lặp dừng từ lúc tải (`window.__focuspacePauseLoop`), hook `renderFrames(60)` vẽ từ khung hình 0. Chạy 6 lần liên tiếp đều khớp.

- Ảnh mẫu đặt tên theo hệ điều hành (`-win32.png`): chỉ dùng trên máy Windows; CI chưa chạy E2E.
- Chưa phủ đồ vật đặt thêm ngoài đồ mặc định; Bước 2 thêm ảnh mẫu cho đồ vật được chuyển.
- Chủ ý đổi hình thì cập nhật bằng `--update-snapshots` trong cùng nhánh.

## 8. Lịch sử

| Ngày | Thay đổi |
|---|---|
| 05/12/2026 | Bản đầu. |
| 05/12/2026 | Xong Bước 0: hook `renderFrames`, `resumeLoop`, cờ `__focuspacePauseLoop`; 17 ảnh mẫu; số đo mục 7. |
| 05/12/2026 | Xong Bước 1: trang `/dev/sprites` (không có trong bản build), hook `itemTypes`, `paintItem`; E2E `dev-sprites.spec.ts`. |
