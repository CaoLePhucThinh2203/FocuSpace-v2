# Bước 5 — Nâng cấp hình Căn phòng

Kế hoạch thay hình đồ vật và ba phòng bằng hình đẹp hơn do chatbot / công cụ khác tạo, **không đụng logic**. Engine đã tách xong (Bước 0–4, `docs/ENGINE-REFACTOR.md`): mọi hình nằm ở `frontend/src/engine/data/`, mỗi phần có hợp đồng (tên hàm, tham số, kích thước) cố định. Đổi hình = thay dữ liệu hoặc thân hàm vẽ, giữ hợp đồng.

## 1. Nguyên tắc

- **Một phần một nhánh** (`feat/art-<phần>`), ví dụ `feat/art-items-decor`, `feat/art-study-static`. Merge khi bạn duyệt hình và test xanh.
- **Giữ hợp đồng:** kích thước đồ vật, tên trạng thái, tên hàm + tham số, vị trí khung cửa sổ / bàn / lò sưởi / giá / thảm (mục 4). Muốn đổi vị trí thì sửa cả vùng bấm, quy tắc đặt đồ trong cùng nhánh (mục 4 ghi chỗ sửa).
- **Lưới logic 320×180, 1 ký tự / 1 ô = 1 pixel logic.** Không vẽ ở mật độ khác (không có đồ vật ×2 cạnh phòng ×1).
- **Không file ảnh.** Hình là dữ liệu pixel (đồ vật) hoặc code vẽ (phòng), đúng quy ước "đồ họa tạo bằng code".
- **Hình tĩnh không dùng `Math.random`** — cần ngẫu nhiên cố định thì dùng `rng(seed)` ở `core/pixel.ts`. Chỉ lớp hoạt hoạ được dùng `Math.random` (lửa, hạt), và đổi chỗ gọi thì ảnh mẫu đổi theo.
- **Ghi PRD:** mỗi lần merge hình mới, thêm dòng lịch sử PRD "đổi hình <phần>, khác prototype".

## 2. Thứ tự làm

| # | Phần | File thay | Định dạng nhận từ chatbot | Ghi chú |
|---|---|---|---|---|
| 5.0 | **Chốt phong cách** | `docs/ART-STYLE.md` (mới) | Bảng màu chung (~24 màu), hướng sáng, độ dày viền, cách đổ bóng, 2–3 ảnh tham khảo mô tả bằng lời | Gửi kèm mọi prompt sau để các phần ăn khớp |
| 5.1 | Đồ trang trí tĩnh: `books`, `plant`, `cactus`, `catbed`, `bigplant`, `frame` (10 tranh) | `data/items/<mã>.ts` | `ItemArt` (mục 3a) | Dễ nhất, làm trước để thử quy trình |
| 5.2 | Đồ trên bàn: `lamp` (on/off), `cup` (2 khung khói) | như trên | `ItemArt` | |
| 5.3 | Đồ phát âm thanh: `tv`, `radio`, `diffuser`, `musicbox`, `fan`, `vinyl`, `clock` | như trên (+ `ITEM_FX` ở `systems/sprites.ts` nếu đổi vùng màn hình / cánh quạt / đĩa) | `ItemArt` | Giữ vùng mà `ITEM_FX` vẽ đè (mục 4) hoặc sửa `ITEM_FX` cùng nhánh |
| 5.4 | `candle` (lửa 2 khung + `light`), `cat` (5 dáng × 2 khung, 3 màu lông) | như trên | `ItemArt` có `variants`, `light` | Mèo nhiều khung nhất, làm cuối nhóm đồ vật |
| 5.5 | Phòng học — lớp tĩnh | `data/rooms/study.ts`: `drawStudyStatic`, `drawStudyDesk`, `STUDY_RUGS` | Code TS (mục 3b) | Tường, sàn, khung cửa sổ, tranh, giá, lò sưởi, ghế, bàn, 4 thảm |
| 5.6 | Phòng học — hoạt hoạ + ánh sáng | `studyAnim.ts` (cửa sổ 4 thời tiết, lửa), `character.ts` (nhân vật là 3 hình pixel theo phòng `data/characters/defaultCharacter.ts`, vị trí và mốc phòng ở `data/characters/layout.ts`; người dùng tự vẽ lại ở Xưởng vẽ `/studio`, PRD v6.5; code chỉ vẽ trang sách lật, nốt nhạc), `curtains.ts` (`drawCurtains`), `study.ts` `drawStudyLight` | Code TS | Nhân vật dùng chung Sân vườn |
| 5.7 | Phòng ngủ | `bed.ts` (`drawBedStatic`, `RUGS`, `drawBedLight`), `bedAnim.ts` | Code TS | |
| 5.8 | Sân vườn, từng khung cảnh | `out.ts` (`drawOutStatic`, `drawOutForeground`, `drawOutLight`) và các phần `outBack.ts`, `outGround.ts`, `outHouse.ts`, `outTree.ts` (`drawApples`), `outShapes.ts`, `outAnim.ts` | Code TS | 5 cảnh: city, forest, beach, glacier, hill — mỗi cảnh một nhánh nhỏ được |
| 5.9 | Hạt (nếu muốn) | `systems/particles.ts` | Code TS | Giữ `createParticles()` tạo mảng một lần |

## 3. Prompt mẫu gửi chatbot

Dán kèm `docs/ART-STYLE.md` (5.0) vào đầu mỗi prompt.

### 3a. Đồ vật (dữ liệu pixel `ItemArt`)

```
Vẽ đồ vật pixel art "<tên>" cho căn phòng lofi ấm, góc nhìn chính diện hơi từ trên xuống.
Kích thước chính xác: <W> × <H> pixel. 1 ký tự = 1 pixel. Nền trong suốt.
Trả về DUY NHẤT một object TypeScript theo kiểu sau, không giải thích:

export const <mã>: ItemArt = {
  type: "<mã>",
  palette: { ".": null, "a": "#rrggbb", ... },      // tối đa 16 màu, mỗi màu một ký tự
  states: {
    "<trạng thái>": { ticks: <số nhịp 100 ms mỗi khung, 0 = đứng yên>, frames: [ [ "<hàng 1>", ..., "<hàng H>" ], ... ] },
  },
};

Bắt buộc:
- Mỗi khung đúng <H> hàng, mỗi hàng đúng <W> ký tự, chỉ dùng ký tự có trong palette, "." là trong suốt.
- Trạng thái và số khung: <copy từ bảng mục 4a>.
- <Nếu có ITEM_FX> Để trống vùng x <..>–<..>, y <..>–<..> (engine vẽ đè <nhiễu sóng / chữ số / cánh quạt>).
- Không vẽ quầng sáng vào hình (ánh sáng khai báo riêng ở "light").
```

### 3b. Phòng (code vẽ)

```
Viết hàm TypeScript vẽ pixel art lên canvas 320×180 (1 đơn vị = 1 pixel logic), phong cách <ART-STYLE>.
Chỉ dùng các hàm có sẵn (import từ "../../core/pixel"):
  R(c, x, y, w, h, màu)            // hình chữ nhật
  disc(c, cx, cy, rx, ry, màu)     // elip đặc
  pline(c, x0, y0, x1, y1, màu)    // đường 1 px
  tri(c, ...)                      // tam giác (xem core/pixel.ts)
  rng(seed) → () => số 0–1         // ngẫu nhiên cố định; KHÔNG dùng Math.random ở lớp tĩnh
Có thể dùng thêm c.save/restore/clip/fillStyle/gradient của Canvas 2D.
Chữ ký giữ nguyên: export function <tên hàm>(c: CanvasRenderingContext2D, <tham số>): void
Không đọc biến toàn cục; mọi trạng thái lấy từ tham số.
Giữ đúng các vị trí sau (vùng bấm và quy tắc đặt đồ dựa vào đây): <copy bảng mục 4b của phòng>.
Trả về toàn bộ file TypeScript.
```

Lớp hoạt hoạ vẽ đè lên lớp tĩnh mỗi 100 ms; lớp ánh sáng là canvas 160×90 phóng ×2 đè lên trên (tối dần theo rèm / thời tiết, đục lỗ sáng ở đèn, lửa, nến). Khi nhờ vẽ ánh sáng, gửi kèm thân hàm `drawStudyLight` / `drawBedLight` / `drawOutLight` hiện tại để chatbot giữ cách ghép.

## 4. Hợp đồng cần giữ

### 4a. Đồ vật (kích thước ở `shared/src/catalog.ts`)

| Mã | W × H | Trạng thái (khung × ticks) | Vùng `ITEM_FX` vẽ đè |
|---|---|---|---|
| `tv` | 26 × 26 | `on` 1, `off` 1 | màn hình x 3–17, y 9–20 (khi bật) |
| `radio` | 20 × 12 | `on` 12 × 1, `off` 1 | |
| `diffuser` | 14 × 16 | `on` 6 × 1, `off` 1 | |
| `musicbox` | 14 × 16 | `on` 24 × 1, `off` 1 | |
| `fan` | 18 × 22 | `on` 1 (không cánh), `off` 1 (cánh đứng yên) | cánh quay tâm (9, 9), dài 6,5 (khi bật) |
| `vinyl` | 26 × 16 | `default` 1 | chấm sáng quanh (11, 5) + cần đĩa (16–24, 0–4) (khi bật) |
| `clock` | 24 × 12 | `default` 1 (màn hình trống) | chữ số Pomodoro từ (4, 3), cao 5 |
| `lamp` | 20 × 24 | `on` 1, `off` 1 | |
| `cup` | 12 × 14 | `default` 2 × 8 | |
| `frame` | 14 × 12 | `art0`…`art9` 1 | |
| `cat` | 24 × 13 | `sleep`, `sleepZzz`, `wakeHalf`, `wakeOpen`, `wakeMeow` 2 × 12; `variants` `"1"` (Xám tro), `"2"` (Kem) | |
| `candle` | 6 × 12 | `lit` 2 × 2; `light` | |
| `books` 14 × 10, `plant` 12 × 16, `cactus` 10 × 14, `catbed` 30 × 10, `bigplant` 24 × 50 | | `default` 1 | |

Đổi kích thước một đồ vật: sửa `shared/src/catalog.ts` + seeder (`TYPES` của engine lấy từ đó), kiểm tra đồ đặt trên giá / mặt bàn vẫn khớp (`placement.test.ts`).

### 4b. Phòng (toạ độ logic 320×180)

| Phòng | Phải giữ | Dùng ở |
|---|---|---|
| Phòng học | ô kính cửa sổ x 124–196, y 18–70; rèm `CURTAIN_GEO.study`; mặt bàn x 92–228, y 115 (thân bàn tới 158); lò sưởi phải x 272–322, y 40–120 (trái: dời −266, `fireDx`, `FY`); 3 tầng giá x 226–268 / 214–262 / 236–270, mặt y 40 / 66 / 92; thảm x 66–254, y 150–176; đầu nhân vật quanh x 146–174, y 73–93 | vùng bấm `ROOMCFG.study.fixed` (`core/roomEngine.ts`), `placement.ts` (`studyGeometry`, `STUDY_SHELVES`), `studyAnim.ts`, `drawStudyLight` |
| Phòng ngủ | ô kính `BW` x 130–190, y 18–68; rèm `CURTAIN_GEO.bed`; đèn ngủ x 285–303, y 96–124; đồng hồ treo tường tâm (227, 38) bán kính 12; thảm x 174–316, y 124–173; giá x 14–66 / 40–100 / 14–66 mặt y 40 / 66 / 92, ngăn tủ x 276–312 mặt y 146; mặt tủ đầu giường x 274–314, y 124; mặt chăn x 200–274, y 91–92; gối (điểm nghe) (286, 92) | `ROOMCFG.bed.fixed`, `placement.ts` (`BED_GEOMETRY`), `bedAnim.ts`, `drawBedLight` |
| Sân vườn | chân trời `HZ` = 104; cửa nhà (nút vào Phòng học) x ≈ 260–282, y ≈ 98–154 — đặt bằng CSS `.nav-door` trong `areas/study/engine/room.css`; người trên xích đu / tai nghe x 146–174, y 87–110 | `ROOMCFG.out.fixed`, `NAVS` (`areas/study/engine/rooms.ts`), `outAnim.ts` |

## 5. Quy trình cho mỗi phần

1. Tạo nhánh: `git switch -c feat/art-<phần>`.
2. Gửi prompt (mục 3) + `ART-STYLE.md` cho chatbot; dán kết quả vào file tương ứng (đồ vật: thay cả file `data/items/<mã>.ts`, giữ dòng `import type { ItemArt } from "../types";`).
3. Kiểm tra nhanh:
   - `npx tsc --noEmit -p frontend/tsconfig.json` — sai kiểu / thiếu tham số.
   - `npm test --workspaces --if-present` — `items.test.ts` (`validateArt`) báo sai kích thước, ký tự lạ, màu sai.
4. Xem hình: `npm run dev` → `/dev/sprites` (đồ vật: mọi trạng thái, zoom 1×–8×, 5 nền) hoặc `/room` (phòng; đổi thời tiết, rèm, đèn, khung cảnh để xem đủ).
5. Chưa ưng: gửi lại chatbot kèm ảnh chụp `/dev/sprites` và ý sửa; lặp bước 2–4. Hoặc tự sửa từng pixel ở `/dev/pixel` (chỉ bản dev; dùng chung trình vẽ `areas/study/components/PixelEditor.tsx` với trang Xưởng vẽ `/studio`): chọn đồ vật / trạng thái / khung / biến thể, tô bằng bảng màu của đồ, đổi hoặc thêm màu, xem trước 1× và 4× chạy theo `ticks`, rồi bấm "Copy ItemArt TS" và dán đè vào `data/items/<mã>.ts`. Bản nháp lưu trong trình duyệt (LocalStorage `focuspace.dev.pixel`); phần `ITEM_FX` không hiện ở trang này.
6. Ưng rồi: cập nhật ảnh mẫu và chạy toàn bộ test:
   - `npx playwright test e2e/engine-golden.spec.ts e2e/engine-items.spec.ts --project=desktop --update-snapshots` (trong `frontend/`), xem lại các ảnh `.png` đổi trong `git diff --stat`.
   - `npx playwright test --workers=2` (149 test).
   - Phòng: `$env:PERF=1; npx playwright test e2e/engine-perf.spec.ts --project=desktop`, ghi số đo vào `ENGINE-REFACTOR.md` mục 7 — hình phòng mới không nên làm `tick()` chậm quá vài lần (vẫn dư nhiều so với 100 ms); lớp tĩnh vẽ nặng thì không sao vì chỉ vẽ lại khi đổi phòng / thảm.
7. Ghi PRD (lịch sử: "đổi hình <phần>"), commit nhỏ (`feat(art): …`), merge main.

## 6. Khi chatbot trả về định dạng khác

- **Đồ vật dạng code vẽ canvas** thay vì `ItemArt`: chuyển sang dữ liệu bằng công cụ chụp (`e2e/capture-items.spec.ts` + `tools/capture.ts`): tạm đặt hàm vẽ mới làm nguồn chụp, khai báo `RECIPES`, chạy `$env:CAPTURE="<mã>"; npx playwright test e2e/capture-items.spec.ts --project=desktop`, công cụ viết lại `data/items/<mã>.ts`.
- **Ảnh PNG / sprite sheet:** không đưa file ảnh vào repo. Đổi ảnh thành `ItemArt` (mỗi màu một ký tự) bằng một script nhỏ đọc pixel rồi in palette + hàng ký tự; ảnh phải đúng kích thước W × H, không khử răng cưa.
- **Phòng dùng gradient / blur nhiều:** được, nhưng đặt ở lớp tĩnh (vẽ một lần) hoặc qua `LayerCache` như quạt sáng cửa sổ (Bước 3), không vẽ lại mỗi nhịp.

## Lịch sử

| Ngày | Thay đổi |
|---|---|
| 05/12/2026 | Bản đầu, sau khi xong Bước 4 của ENGINE-REFACTOR. |
