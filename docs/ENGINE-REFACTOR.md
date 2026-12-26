# Tách và nâng cấp Room Engine

Kế hoạch tách `frontend/src/engine/legacy/roomEngine.js` (≈ 3.460 dòng) thành các module có dữ liệu riêng, cache lớp vẽ và lớp ánh sáng độc lập, **giữ nguyên 100% vẽ bằng code**. Hình ảnh sau này có thể thay bằng dữ liệu hình đẹp hơn (xem mục 4), nhưng việc tách engine không đổi hình.

**Trạng thái:** Bước 0–4 xong (05/12/2026) — `legacy/` đã xoá, engine là các module TypeScript ở `frontend/src/engine/` (mục 3, bảng module ở `frontend/src/engine/README.md`). Việc tiếp theo là Bước 5, nâng cấp hình (mục 9).

## 1. Mục tiêu và giới hạn

**Mục tiêu**

- Engine dễ đọc, dễ sửa: mỗi đồ vật, mỗi phòng, ánh sáng, tương tác, âm thanh nằm ở module riêng, có test.
- Hình của đồ vật mô tả bằng **dữ liệu** (bảng màu + khung hình pixel, hoặc hàm vẽ), để thay hình mà không đụng logic.
- Vẽ nhanh hơn: lớp tĩnh và từng khung hình đồ vật được vẽ sẵn một lần, mỗi khung hình chỉ `drawImage`.

**Không làm trong đợt này**

- Không đổi hình, màu, toạ độ, âm thanh. Mỗi bước phải giống **từng pixel** ảnh mẫu (mục 6, Bước 0).
- Không đổi lưới logic 320×180, không trộn mật độ pixel (đồ vật vẽ ×2 cạnh phòng ×1).
- Không chuyển sang Next.js / SSR. Dự án là Vite + React chạy trên trình duyệt.

## 2. Hiện trạng trước khi tách (05/12/2026)

- Một file `roomEngine.js`: hằng số, state, âm thanh tổng hợp, vẽ 3 phòng, đồ vật, ánh sáng, tương tác, khay, popover, vòng lặp.
- Vòng lặp `requestAnimationFrame` gọi `tick()` mỗi 100 ms; `tick()` tăng `frame`, vẽ lớp hoạt hoạ (`animCv`), ánh sáng (`lightCv`, 160×90), rồi vẽ đồ vật.
- Đã có cache: `deskCache` (bàn học), `fgCache` (nhà + cây Sân vườn), canvas riêng cho cây lớn, đầu nhân vật Phòng ngủ, đồng hồ treo tường; ánh sáng Phòng ngủ dùng `destination-out` ở 160×90 rồi phóng lên.
- Quy tắc nghiệp vụ đã tách, có test: `shared/src/spatial.ts` (gain/pan), `areas/items-audio/engine/placement.ts`, `catPurr.ts`, `areas/bedroom/engine/sleepTimer.ts`, `areas/study/engine/pomodoro.ts`, `rooms.ts`. Danh mục đồ vật (tên, kích thước, phòng, nhóm) ở `shared/src/catalog.ts`, server dùng để seed.
- E2E dựa vào hook `window.__focuspace` (`state`, `ROOM`, `switchRoom`, `pomo`, `itemsById`…). **Giữ nguyên tên và hành vi các hook này.**

## 3. Cấu trúc (sau Bước 4)

```
frontend/src/engine/
├── core/
│   ├── roomEngine.ts        # điều phối: cấu hình phòng, vòng lặp tick(), setupRoom/teardownRoom, hook kiểm thử
│   ├── engine.ts            # kiểu Engine: ngữ cảnh dùng chung, các hệ thống gọi nhau qua đây (không import vòng)
│   ├── config.ts            # hằng số phòng, TYPES, Spatial Audio
│   ├── state.ts             # đọc / chuyển bản lưu LocalStorage focuspace.room.v4
│   ├── viewport.ts          # xoay trang trên điện thoại, toạ độ con trỏ, $, fmt
│   ├── layerCache.ts        # canvas phụ cho lớp tĩnh, vẽ lại khi khoá đổi (Bước 3)
│   ├── pixelRenderer.ts     # dữ liệu pixel → canvas phụ, cache theo `type:biến thể:trạng thái:khung` (Bước 2)
│   └── pixel.ts             # hàm vẽ pixel dùng chung: R, disc, pline, tri, rng (Bước 4b)
├── data/
│   ├── rooms/               # hình phòng bằng code (mục 4b): study.ts, studyAnim.ts, character.ts, bed.ts, bedAnim.ts,
│   │                        #   out.ts (+ outBack, outGround, outHouse, outTree, outShapes), outAnim.ts, curtains.ts
│   └── items/               # 1 file / đồ vật: hình (palette, frames, light) — mục 4
├── systems/
│   ├── sprites.ts           # vẽ đồ vật lên canvas riêng + ITEM_FX (phần vẽ theo giờ / ngẫu nhiên)
│   ├── lighting.ts          # nguồn sáng đồ vật cho lớp ánh sáng 160×90
│   ├── particles.ts         # mưa, giọt nước trên kính, sao, tuyết, lá rơi, khói
│   ├── interaction.ts       # tỷ lệ hiển thị, vùng bấm, thêm / đặt / xoá đồ (gọi placement.ts); kéo thả ở drag.ts
│   └── audio/               # graph.ts (AudioContext, Emitter), synth.ts (âm tổng hợp), lofi.ts, sounds.ts (bộ đệm, nguồn âm, áp mức)
├── ui/                      # tray.ts, popover.ts, popoverPanels.ts, dragMeter.ts, pomodoro.ts, sleep.ts, roomNav.ts (giao diện DOM quanh khung phòng)
└── tools/
    └── capture.ts           # chạy hàm vẽ cũ lên canvas phụ → palette + frames (chuyển đồ vật cũ sang dữ liệu)
```

Chưa làm vì chưa cần (YAGNI): `core/canvas.ts` (OffscreenCanvas), `data/palettes.ts`, `tools/spriteExporter.ts` — trang `/dev/sprites` đã xuất được PNG.

Tên, kích thước, phòng, nhóm của đồ vật **chỉ khai báo ở `shared/src/catalog.ts`**; `data/items/*` chỉ chứa phần hình.

## 4. Dữ liệu hình đồ vật (hợp đồng để thay hình từ nguồn ngoài)

Kiểu chốt ở Bước 2: `frontend/src/engine/data/types.ts`. Ví dụ thật: `frontend/src/engine/data/items/candle.ts` (rút gọn):

```ts
import type { ItemArt } from "../types";

export const candle: ItemArt = {
  "type": "candle",                     // trùng `code` trong shared/src/catalog.ts
  "palette": { ".": null, "a": "#ffb04a", "b": "#ff7a3a", "c": "#ffd36b", "d": "#2a1a14", "e": "#fff6e0", "f": "#efe3c8", "g": "#d8cdb4" },
  "states": {                           // trạng thái đầu tiên là mặc định
    "lit": {
      "ticks": 2,                       // số nhịp engine (100 ms) mỗi khung; 0 = đứng yên
      "frames": [
        ["..ab..", "..cc..", "..cc..", "..d...", ".eeee.", ".ffff.", /* … đủ 12 hàng */],
        ["......", "..aa..", "..cc..", "..d...", ".eeee.", ".ffff.", /* … */],
      ]
    }
  }
};
```

- `variants`: bảng màu thay thế, chỉ ghi ký tự đổi màu. Mèo dùng `"1"`, `"2"` cho màu lông Xám tro, Kem (`cat.ts`).
- Chọn trạng thái là việc của engine: nến, sách chỉ có trạng thái mặc định; mèo chọn bằng hàm thuần `areas/items-audio/engine/catPose.ts` (`sleep`, `sleepZzz`, `wakeHalf`, `wakeOpen`, `wakeMeow`).
- `core/pixelRenderer.ts` giải mã mỗi khung một lần thành canvas phụ (cache `type:biến thể:trạng thái:khung`), mỗi nhịp chỉ `drawImage`; `validateArt` kiểm tra kích thước, ký tự, màu.
- `light` (Bước 3): nguồn sáng của đồ vật trên lớp sáng 160×90 — tâm `x`, `y` (pixel logic tính từ góc trên trái đồ vật), lỗ trong bóng tối `hole: { r, a }`, quầng màu `glow: { r, rgb, a }`, `flicker` (nhân bán kính và độ đậm quầng với hệ số 0,9–1 mỗi nhịp). Nến: `{ x: 3, y: 1, hole: { r: 14, a: 0.85 }, glow: { r: 11, rgb: "255,170,80", a: 0.24 }, flicker: true }`. Đồ có ánh sáng khai báo ở đây, không vẽ quầng vào khung hình.
- Phần hình đổi theo giờ, ngẫu nhiên hoặc góc quay liên tục không ghi được thành khung cố định, nên vẫn vẽ bằng code ở `ITEM_FX` (`systems/sprites.ts`), đè lên khung hình mỗi nhịp: nhiễu sóng + vạch quét Tivi, cánh quạt quay, chấm sáng đĩa than (vẽ lại cần đĩa đè lên), chữ số đồng hồ Pomodoro. Hook `paintItem(cv, type, { fx: false })` bỏ qua phần này (công cụ chụp dùng).
- Chưa có trong kiểu (thêm khi cần): `anchor`, `shadow`.

**Trạng thái của từng đồ vật** (Bước 4a, 17/17 đồ vật là dữ liệu). Thay hình thì giữ đúng tên trạng thái và số khung (hoặc sửa cả phần chọn trạng thái `artPose` trong `systems/sprites.ts`):

| Đồ vật | Trạng thái (số khung × `ticks`) | Engine chọn theo | Vẽ thêm bằng code (`ITEM_FX`) |
|---|---|---|---|
| `tv` | `on` 1, `off` 1 | bật/tắt | nhiễu sóng + vạch quét (khi bật), vùng màn hình x 3–17, y 9–20 |
| `radio` | `on` 12 × 1, `off` 1 | bật/tắt | |
| `diffuser` | `on` 6 × 1, `off` 1 | bật/tắt | |
| `musicbox` | `on` 24 × 1, `off` 1 | bật/tắt | |
| `fan` | `on` 1 (không có cánh), `off` 1 (cánh đứng yên) | bật/tắt | cánh quay + trục (khi bật) |
| `vinyl` | `default` 1 | | chấm sáng + cần đĩa (khi bật) |
| `lamp` | `on` 1, `off` 1 | đèn của phòng (`state.lampOn`) | |
| `cup` | `default` 2 × 8 | | |
| `clock` | `default` 1 (màn hình trống) | | chữ số Pomodoro, x 4, y 3 |
| `frame` | `art0`…`art9` 1 | tranh của từng khung (`art`) | |
| `cat` | `sleep`, `sleepZzz`, `wakeHalf`, `wakeOpen`, `wakeMeow` 2 × 12; biến thể `1`, `2` | `catPose.ts` | |
| `candle` | `lit` 2 × 2; `light` | | |
| `books`, `plant`, `cactus`, `catbed`, `bigplant` | `default` 1 | | |
| `catsit` (PRD v6.6) | `idle` 10 × 2 (vẫy đuôi) | | |

**Quy ước khi đưa hình từ chatbot / công cụ khác vào**

1. Kích thước theo lưới logic 320×180, **1 ký tự = 1 pixel logic**; giữ đúng kích thước trong `catalog.ts` (hoặc đổi cả `catalog.ts` + seeder + vùng bấm trong cùng nhánh). `items.test.ts` báo lỗi nếu lệch.
2. Chỉ dùng ký tự có trong `palette`; `.` là trong suốt; màu dạng `#rrggbb` (hoặc `#rrggbbaa`).
3. Giữ nguyên tên trạng thái (mèo: 5 dáng ở trên, mỗi dáng 2 khung thở); muốn thêm trạng thái thì sửa cả hàm chọn trạng thái.
4. Mở `/dev/sprites` (Bước 1) để xem mọi trạng thái trước khi merge; cập nhật ảnh mẫu (`engine-items.spec.ts` và `engine-golden.spec.ts`, `--update-snapshots`) trong cùng nhánh, ghi PRD là đổi hình.

**Chuyển một đồ vật cũ sang dữ liệu** (`e2e/capture-items.spec.ts`): khai báo cách chụp trong `RECIPES` (trạng thái, `ticks`, nhịp `f` và dữ liệu vẽ từng khung, biến thể), chạy `$env:CAPTURE="tv,radio"; npx playwright test e2e/capture-items.spec.ts --project=desktop`. Công cụ vẽ bằng hàm cũ qua hook `paintItem`, gọi `tools/capture.ts` để lập bảng màu và các hàng ký tự, viết `engine/data/items/<mã>.ts`. Sau đó thêm vào `data/items/index.ts`, xoá hàm vẽ cũ, chạy ảnh mẫu.

## 4b. Hình phòng (hợp đồng để thay hình phòng)

Hình phòng là **module TypeScript gồm các hàm vẽ** (không chụp thành lưới ký tự như đồ vật): phòng có gradient, blur, ánh sáng theo rèm / thời tiết, và hình mới cho phòng sẽ được đưa vào dưới dạng code. Mỗi hàm nhận context canvas và một đối tượng tham số rõ ràng, **không đọc biến toàn cục của engine**; engine (`core/roomEngine.ts`) gom trạng thái rồi gọi.

| File | Hàm | Tham số | Engine gọi khi |
|---|---|---|---|
| `data/rooms/study.ts` | `drawStudyStatic(c, { fireSide, rug })` | phía lò sưởi `"left"`/`"right"`, chỉ số thảm (`STUDY_RUGS`) | vẽ lại lớp tĩnh (đổi phòng, đổi thảm, dời lò) |
| | `drawStudyDesk(c)` | — | một lần, qua `LayerCache` |
| | `drawStudyLight(c, env)` | `weather, lampOn, fireOn, fireSide, curtAmt, lamp {x,y} \| null, flash, flick, spots {hole, glow}` | mỗi nhịp, lên lớp ánh sáng 160×90 |
| `data/rooms/bed.ts` | `drawBedStatic(c, { rug })` | chỉ số thảm (`RUGS`) | vẽ lại lớp tĩnh |
| | `drawBedLight(c, env)` | `weather, lampOn, curtAmt, frame, spots {hole, glow}, cats [{x, y, canvas}]` | mỗi nhịp |
| `data/rooms/studyAnim.ts` | `drawStudyWindow(c, f, { weather, lightning, particles })` | thời tiết `clear`/`rain`/`storm`/`sunset`; `lightning()` có chớp sấm ở nhịp này không; hạt mưa (`systems/particles.ts`) | mỗi nhịp, lớp hoạt hoạ: cảnh ngoài cửa sổ (clip theo ô kính) + song cửa |
| | `drawFire(c, { fireSide, fireOn })` | | mỗi nhịp: củi + lửa (lửa dùng `Math.random`) |
| `data/rooms/character.ts` | `drawStudyCharacter(c, f, blink, flipFrame)`, `drawGardenCharacter(c, f, blink, flipFrame)`, `drawSleepHead(c, f)`, `drawHeadNotes(c, f, ox?, oy?)`, `setCharacter(set)` | nhịp, chớp mắt, trang sách đang lật (-1 = không lật, 0–4) | mỗi nhịp; 3 hình pixel theo phòng (PRD v6.5) |
| `data/rooms/bedAnim.ts` | `drawBedAnim(c, f, { weather, curtAmt, lampOn, particles })` | trời `stars`/`rain`/`wind`, độ kéo rèm, đèn ngủ | mỗi nhịp: bầu trời đêm, rèm, dây đèn, người ngủ, đèn ngủ, đồng hồ treo tường |
| `data/rooms/curtains.ts` | `CURTAIN_GEO`, `curtainWidth`, `glassGap` (hàm thuần, có test); `drawCurtains(c, closed, room)` | hình học rèm hai phòng; độ kéo 0–1 | vẽ rèm (lớp hoạt hoạ) và tính khe kính cho ánh sáng |
| `data/rooms/out.ts` | `drawOutStatic(c, { scene })` | khung cảnh `OutScene`: `"city"`, `"forest"`, `"beach"`, `"glacier"`, `"hill"` | vẽ lại lớp tĩnh (trời, khung cảnh phía sau, mặt đất) khi đổi cảnh; cả ảnh xem trước trong khay Khung cảnh |
| | `drawOutForeground(c, { scene })` | như trên | vẽ nhà gỗ, cây lớn (hoặc dừa, lâu đài cát, ván lướt) vào `fgCache` khi đổi cảnh |
| | `drawOutLight(c, { scene, frame })` | khung cảnh, nhịp | mỗi nhịp, lên lớp ánh sáng 160×90 |
| | `drawApples(c)` | — | mỗi nhịp ở Khu rừng (táo đè lên dây xích đu) |
| | `HZ`, `CLOUDS`, `CITY`, `CARS`, `cloud`, `ety`, `hillTop` | hằng số và hàm hình học | lớp hoạt hoạ dùng (mây, xe, sóng, ánh hồ) |
| `data/rooms/outAnim.ts` | `drawOutAnim(c, f, { scene, headphoneOn, flipFrame, blink, foreground, particles })` | khung cảnh; tai nghe đang phát; nhà + cây đã vẽ sẵn | mỗi nhịp: mây, cảnh động sau cây, tiền cảnh, khói, người trên xích đu / ghế, táo, lá hoặc tuyết |
| `systems/particles.ts` | `createParticles()`, `stepWindowRain`, `drawBedStars`, `stepBedRain`, `stepBedSnow`, `stepLeaves`, `stepSnow`, `drawSmoke` | mảng hạt tạo một lần lúc khởi động | các hàm lớp hoạt hoạ ở trên gọi |

`spots` là nguồn sáng của đồ vật đã tính sẵn (`systems/lighting.ts`, từ `ItemArt.light`); `flick` là độ chập chờn chung của nhịp đó (engine lấy `Math.random` đúng chỗ cũ để ảnh mẫu không đổi). Lớp hoạt hoạ (Bước 4e) theo cùng hợp đồng; vị trí ban đầu của hạt và lửa, sét lấy từ `Math.random`, nên thứ tự gọi trong một nhịp phải giữ: cửa sổ (mưa, sét) → lửa → ánh sáng (`flick`) → đồ vật (nhiễu Tivi).

**Đưa hình phòng mới vào:** viết lại thân các hàm trên, giữ nguyên tên hàm và tham số; giữ kích thước 320×180 (ánh sáng 160×90), vị trí khung cửa sổ (`BW`, `CURTAIN_GEO`), bàn, lò sưởi (`FY`, `fireDx`) — các vị trí này dùng cho vùng bấm và lớp hoạt hoạ; muốn đổi thì sửa cả nơi dùng trong cùng nhánh. Cập nhật ảnh mẫu `engine-golden.spec.ts` và ghi PRD là đổi hình (Bước 5).

## 5. Thứ tự vẽ mỗi khung hình

1. **Lớp tĩnh** (cache): tường, sàn, khung cửa sổ, nội thất cố định. Vẽ lại chỉ khi dirty.
2. **Bóng tiếp xúc** dưới đồ vật người dùng đặt.
3. **Lớp động**: nhân vật, đồ vật có hoạt hoạ, cây cỏ, mưa ngoài cửa sổ (clip theo khung cửa).
4. **Ánh sáng** ở 160×90: phủ màu môi trường, đục / pha sáng tại nguồn sáng, ghép bằng `multiply`, thêm glow bằng `screen` / `lighter`; lượng tử dải sáng 3–4 bậc nếu bị "dán đè".
5. **Hạt và hậu kỳ**: bụi trong tia sáng, tàn lửa, khói cà phê.

Lưu ý: `imageSmoothingEnabled = false` trên mọi context, đặt lại sau khi đổi `width` / `height`; hàm tính toán (cường độ flicker, hitbox, snap, pan) là hàm thuần có unit test.

## 6. Các bước

Mỗi bước: nhánh riêng → ảnh mẫu Bước 0 khớp 100% (trừ bước chủ ý đổi hình) → toàn bộ test xanh → merge. Bước 0–4 **không đổi hình**; chỉ Bước 5 đổi hình.

| Bước | Việc | Xong khi |
|---|---|---|
| **0. Mốc so sánh** ✅ | Hook kiểm thử vẽ tất định (`renderFrames`, dừng vòng lặp); `Math.random` gieo hạt, giờ cố định; E2E `engine-golden.spec.ts` chụp ảnh mẫu các phòng / trạng thái; `engine-perf.spec.ts` đo thời gian `tick()` (CPU chậm 4×) | Chạy 2 lần ảnh giống hệt; số đo ghi vào mục 7 |
| **1. Trang `/dev/sprites`** ✅ | Chỉ bật khi `import.meta.env.DEV`: lưới đồ vật, đổi state, zoom 1×/2×/4×/8×, 5 nền, xuất PNG; vẽ bằng hook `itemTypes`/`paintItem` qua `/room` trong iframe ẩn (ánh sáng thử để Bước 3) | Xem được 17 đồ vật ở mọi trạng thái |
| **2. `pixelRenderer` + `tools/capture`** ✅ | Chuyển 3 đồ vật mẫu (nến, mèo, chồng sách) sang dữ liệu bằng công cụ chụp từ hàm vẽ cũ | Ảnh mẫu khớp; chốt kiểu `ItemArt` |
| **3. `layerCache` + `lighting`** ✅ | Tách cache lớp tĩnh và ánh sáng đang có; nguồn sáng đọc từ dữ liệu đồ vật | Ảnh mẫu khớp; thời gian `tick()` không tăng |
| **4a. 14 đồ vật còn lại** ✅ | Chụp thành dữ liệu; tách phần vẽ theo giờ / ngẫu nhiên thành `ITEM_FX`; xoá `SPRITES`, `DECOR_DRAW`, `ARTS` | Ảnh mẫu 17 đồ vật + 19 phòng khớp; `tick()` không chậm đi |
| **4b-1. Phòng học, Phòng ngủ** ✅ | Lớp tĩnh, bàn học, ánh sáng riêng của phòng ra module code `data/rooms/{study,bed,curtains}.ts` (mục 4b); hàm vẽ pixel ra `core/pixel.ts` | Ảnh mẫu khớp; `tick()` không chậm đi |
| **4b-2. Sân vườn** ✅ | Trời, khung cảnh, mặt đất, nhà gỗ, cây lớn, ánh sáng ra `data/rooms/out.ts` theo cùng hợp đồng; bỏ code chết không được gọi (`pine`, `drawRange`, `hillRock`/`rockBlock`, `drawRiverFront`/`RIVER`, `WF*`, `drawTwigs`) | Ảnh mẫu khớp; ảnh xem trước 5 khung cảnh khớp; `tick()` không chậm đi |
| **4c. `audio`** ✅ | Web Audio, bộ đệm âm thanh tổng hợp, emitter theo không gian, nhạc Lo-fi, đồng hồ tích tắc ra `systems/audio/{graph,synth,lofi,sounds}.ts` | Test âm thanh (UC.03) xanh |
| **4d. `interaction`** ✅ | Kéo thả, vùng bấm, thêm / xoá đồ ra `systems/interaction.ts`; khay, popover, Pomodoro, hẹn giờ ngủ, chuyển phòng ra `ui/{tray,popover,pomodoro,sleep,roomNav}.ts`; hình động phòng ra `data/rooms/{studyAnim,bedAnim,outAnim,character}.ts`; nối các phần bằng đối tượng `Engine` (`core/engine.ts`) | Test UC.02–UC.06 xanh |
| **4e. `particles`, xoá legacy** ✅ | Mưa, tuyết, lá, khói, sao ra `systems/particles.ts`; `ITEM_FX` ra `systems/sprites.ts`; điểm vào `core/roomEngine.ts`; xoá `engine/legacy/` | Hook `__focuspace` giữ nguyên; toàn bộ test xanh |
| **5. Nâng cấp hình** | Thay hình đồ vật (sau đó là phòng) bằng hình mới từ chatbot / công cụ khác theo mục 4: sửa `data/items/<mã>.ts`, xem ở `/dev/sprites`, cập nhật ảnh mẫu, ghi PRD là đổi hình. Kế hoạch chi tiết, mẫu lời nhắc và bảng hợp đồng ở `docs/ART-UPGRADE.md` (mục 9) | Người dùng duyệt hình; test xanh |

## 7. Số đo hiệu năng

Thời gian một lần `tick()` (vẽ lớp hoạt hoạ, ánh sáng, đồ vật), 300 khung hình sau 30 khung làm nóng, Chromium, CPU chậm 4× (`Emulation.setCPUThrottlingRate`), máy Windows của người phát triển. Đo bằng `e2e/engine-perf.spec.ts` (`$env:PERF=1; npx playwright test e2e/engine-perf.spec.ts --project=desktop`). Chỉ tính thời gian JavaScript gửi lệnh vẽ, không tính phần GPU ghép hình.

| Mốc | Phòng học | Phòng ngủ | Sân vườn (Thành phố) |
|---|---|---|---|
| Bước 0, 05/12/2026 | tb 9,3 ms · p95 11 ms · max 15–17 ms | tb 3,5 ms · p95 5 ms · max 6–7 ms | tb 0,4 ms · p95 1 ms |

| Bước 2, 05/12/2026 (đo cùng lúc với code trước Bước 2) | sau: tb 10,5–13 ms · trước: tb 10,6–18 ms | sau: tb 6,1–6,4 ms · trước: tb 6,1–6,8 ms | sau: tb 0,7 ms · trước: tb 0,8–0,9 ms |

Vòng lặp vẽ mỗi 100 ms, nên cả 3 phòng còn dư nhiều. Phòng học tốn nhất; Bước 3 so lại bảng này. Số đo dao động theo tải của máy (lần đo Bước 2 máy bận hơn lúc đo Bước 0), nên chỉ so hai bản đo trong cùng một lúc: Bước 2 không làm chậm đi.

| Bước 3, 05/12/2026 (đo cùng lúc với code trước Bước 3) | sau: tb 1,1–2,5 ms · trước: tb 17,5–18,1 ms | sau: tb 3,0–4,6 ms · trước: tb 5,8–6,2 ms | sau: tb 0,7–1,0 ms · trước: tb 0,7–0,9 ms |

| Bước 4a, 05/12/2026 (đo cùng lúc với code Bước 3) | sau: tb 0,28–0,29 ms · trước: tb 0,63–0,64 ms | sau: tb 1,9–2,0 ms · trước: tb 1,9–2,3 ms | sau: tb 0,44 ms · trước: tb 0,43–0,51 ms |

| Bước 4b-1, 05/12/2026 (đo cùng lúc với code Bước 4a) | sau: tb 0,29 ms · trước: tb 0,29 ms | sau: tb 1,95 ms · trước: tb 1,96 ms | sau: tb 0,42 ms · trước: tb 0,6 ms |

| Bước 4b-2, 05/12/2026 (đo cùng lúc với code Bước 4b-1) | sau: tb 0,34 ms · trước: tb 0,30 ms | sau: tb 2,27 ms · trước: tb 2,35 ms | sau: tb 0,52 ms · trước: tb 0,48 ms |

| Bước 4c–4e, 05/12/2026 (đo cùng lúc với code Bước 4b-2) | sau: tb 0,83 ms · trước: tb 0,84 ms | sau: tb 4,28 ms · trước: tb 4,81 ms | sau: tb 1,15 ms · trước: tb 1,51 ms |

Bước 3 nhanh hơn rõ vì quạt sáng cửa sổ Phòng học (7 lớp gradient + `blur`) và ánh trăng Phòng ngủ (2 canvas có `blur`) trước đây vẽ lại mỗi nhịp, nay chỉ vẽ lại khi rèm hoặc trời đổi (`core/layerCache.ts`).

## 7a. Ảnh mẫu

`e2e/engine-golden.spec.ts`, 19 ảnh ở project `desktop` (1280×800), so khớp từng pixel (`threshold: 0`, `maxDiffPixels: 0`): Phòng học mặc định, 4 thời tiết, phòng tối (rèm đóng, tắt đèn, tắt lò); Phòng ngủ 3 thời tiết, phòng tối, mèo màu lông 1 và 2; Sân vườn 5 khung cảnh; thêm ở Bước 3: Phòng học và Phòng ngủ có 3 cây nến (2 cây sát nhau) và rèm che một nửa. Vẽ tất định nhờ `e2e/engineHarness.ts`: giờ cố định 05/12/2026 21:30, `Math.random` gieo hạt 42 (gieo lại trước khi vẽ), vòng lặp dừng từ lúc tải (`window.__focuspacePauseLoop`), hook `renderFrames(60)` vẽ từ khung hình 0. Chạy 6 lần liên tiếp đều khớp.

- Ảnh mẫu đặt tên theo hệ điều hành (`-win32.png`): chỉ dùng trên máy Windows; CI chưa chạy E2E.
- `e2e/engine-items.spec.ts` (Bước 2, đủ 17 đồ vật từ Bước 4a): mỗi đồ vật một ảnh gồm mọi khung hình ở 1× — nến 8 nhịp, mèo 3 màu lông × (ngủ bật tiếng 60 nhịp, ngủ tắt tiếng 60 nhịp, được bấm 37 nhịp), đồ có bật/tắt chụp cả hai (quạt, đĩa than 60 nhịp; hộp nhạc 48; Tivi, radio 24; máy xông 12), ly cà phê 32 nhịp, đồng hồ 20 nhịp, khung ảnh 10 tranh, đồ tĩnh 1 khung. Math.random gieo lại trước khi vẽ (nhiễu Tivi). Chụp bằng hàm vẽ cũ trước khi chuyển.
- Chủ ý đổi hình thì cập nhật bằng `--update-snapshots` trong cùng nhánh.

## 8. Lịch sử

| Ngày | Thay đổi |
|---|---|
| 05/12/2026 | Bản đầu. |
| 05/12/2026 | Xong Bước 0: hook `renderFrames`, `resumeLoop`, cờ `__focuspacePauseLoop`; 17 ảnh mẫu; số đo mục 7. |
| 05/12/2026 | Xong Bước 1: trang `/dev/sprites` (không có trong bản build), hook `itemTypes`, `paintItem`; E2E `dev-sprites.spec.ts`. |
| 05/12/2026 | Xong Bước 2: kiểu `ItemArt` (`ticks`, `variants`; `light`/`anchor`/`shadow`/`draw` để bước sau), `core/pixelRenderer.ts`, `tools/capture.ts`, `e2e/capture-items.spec.ts`; nến, chồng sách, mèo chuyển sang `engine/data/items/`, dáng mèo tách thành `catPose.ts`; ảnh mẫu `engine-items.spec.ts`. |
| 05/12/2026 | Xong Bước 3: `core/layerCache.ts` (bàn học, quạt sáng cửa sổ, ánh trăng — vẽ lại khi khoá đổi), `systems/lighting.ts` (nguồn sáng đồ vật từ `ItemArt.light`, thay `candleLight`); 2 ảnh mẫu nến + rèm nửa; Phòng học vẽ nhanh hơn khoảng 7–15 lần. |
| 05/12/2026 | Bước 4 chia thành 4a–4e; thêm Bước 5 (nâng cấp hình). Xong Bước 4a: 14 đồ vật còn lại thành dữ liệu (`engine/data/items/`), phần vẽ theo giờ / ngẫu nhiên ở `ITEM_FX`; bảng trạng thái từng đồ vật ở mục 4; ảnh mẫu đủ 17 đồ vật. |
| 05/12/2026 | Bước 4b chia thành 4b-1 (Phòng học, Phòng ngủ) và 4b-2 (Sân vườn). Xong 4b-1: hình phòng là module code `data/rooms/{study,bed,curtains}.ts` với hợp đồng hàm ở mục 4b (để đưa hình phòng mới dạng code vào), `core/pixel.ts`; unit test `curtains.test.ts`; ảnh mẫu khớp, hiệu năng như cũ. |
| 05/12/2026 | Xong 4b-2: hình Sân vườn (5 khung cảnh, nhà gỗ, cây lớn, ánh sáng) là module `data/rooms/out.ts`, thêm vào bảng hợp đồng mục 4b; bỏ code chết không được gọi; ảnh mẫu và ảnh xem trước khung cảnh khớp, hiệu năng như cũ. Xong toàn bộ Bước 4b. |
| 05/12/2026 | Xong Bước 4c–4e: engine chia thành `core/`, `systems/`, `data/rooms/`, `ui/` (bảng ở `frontend/src/engine/README.md`); xoá `engine/legacy/`; ảnh mẫu khớp 36/36, hiệu năng như cũ. Thêm mục 9 và `docs/ART-UPGRADE.md` (kế hoạch Bước 5). |

## 9. Bước 5 — nâng cấp hình

Kế hoạch ở `docs/ART-UPGRADE.md`: nguyên tắc, thứ tự làm (5.0 phong cách chung → 5.1–5.4 đồ vật → 5.5–5.8 phòng → 5.9 hạt), mẫu lời nhắc cho chatbot vẽ hình, bảng hợp đồng (kích thước, trạng thái, vùng `ITEM_FX` của đồ vật; hình học từng phòng) và quy trình đưa từng phần vào.
