# ART-STYLE — Quy chuẩn đồ họa FocuSpace

Tài liệu chuẩn cho Bước 5 (`ART-UPGRADE.md`). Mọi đồ vật (`data/items/`) và khung cảnh phòng (`data/rooms/`) phải tuân theo quy chuẩn này để không bị lệch tông khi ghép vào nhau.

---

## 1. Thông số kỹ thuật bắt buộc

- **Lưới logic:** `320 × 180` px, mật độ đồng nhất `1×` (1 ký tự = 1 pixel logic). Tuyệt đối không trộn đồ vật `2×` vào phòng `1×`.
- **Khử răng cưa:** Không dùng anti-aliasing mềm. Chuyển sắc bằng dải màu rõ ràng hoặc dither caro `1 px` có kiểm soát.
- **Giới hạn màu:** Tối đa `16` màu cho mỗi đồ vật, tính theo từng biến thể (`cat`: mỗi màu lông tối đa 16 màu, gồm bảng gốc + màu thay của biến thể). Riêng `frame` dùng bảng màu gom gọn chung cho 10 tranh.
- **Cấm dùng:** Đen thuần `#000000` và trắng thuần `#ffffff` ở màu đặc. Được dùng khi có alpha (`#rrggbbaa`) cho lớp bán trong suốt: bóng đổ (`#14122466`), hơi nước, khói (ví dụ hơi cốc `#ffffff61`).
- **Tách ánh sáng khỏi sprite:** Không vẽ quầng sáng (glow) trực tiếp vào mảng pixel đồ vật; chỉ đổi màu bề mặt vật thể nhận sáng (trạng thái `on` / `lit`) và khai báo nguồn sáng riêng ở trường `light` (nến). Quầng sáng đèn bàn, lò sưởi do lớp ánh sáng của phòng vẽ (`systems/lighting.ts` và `drawStudyLight` / `drawBedLight` / `drawOutLight` ở `data/rooms/`).
- **Màu do code vẽ đè (`ITEM_FX`, `systems/sprites.ts`):** Một số đồ vật có phần hình vẽ bằng code mỗi nhịp, màu nằm trong code chứ không trong file `data/items/<mã>.ts`. Khi đổi hình đồ vật đó, đổi các màu này theo bảng màu mới trong cùng nhánh:

  | Đồ vật | Phần vẽ đè | Màu chuẩn |
  |---|---|---|
  | `tv` | Nhiễu sóng + vạch quét | `#c2c6de`, `#7c7a9e`, `#48446b`, `rgba(255,244,214,.30)` |
  | `clock` | Chữ số Pomodoro | `#8cc26e` (tập trung), `#66d9e8` (nghỉ) |
  | `fan` | Cánh quay, trục | `#c2c6de`, `#48446b` |
  | `vinyl` | Chấm sáng, cần đĩa | `#f2d58a`, `#c2c6de`, `#7c7a9e` |

---

## 2. Bảng màu chuẩn (24 màu gốc — Hue-Shifted)

Mọi dải màu đều xoay sắc độ: **vùng tối kéo về tím/xanh lam lạnh**, **vùng sáng kéo về vàng kem/cam ấm**.

### Gỗ & Đất nung (6 màu)
| Vai trò | Hex | Ghi chú |
|---|---|---|
| Gỗ rất tối / Viền khuất sáng | `#231718` | Dùng làm viền sel-out tối và bóng gầm |
| Gỗ tối / Khe ván | `#422823` | Bóng đổ nội bộ, hốc sâu |
| Gỗ trung tính | `#6b4031` | Vỏ TV, radio, hộp nhạc, bàn, sàn |
| Gỗ sáng | `#966144` | Mặt trên chịu sáng |
| Gỗ highlight | `#c4895d` | Cạnh vát 1 px, vân sáng |
| Đất nung / Gạch ấm | `#b85d43` | Chậu cây, đệm mèo, lò sưởi |

### Kem, Giấy & Ánh sáng ấm (5 màu)
| Vai trò | Hex | Ghi chú |
|---|---|---|
| Điểm sáng nhất | `#fff4d6` | Lõi lửa, specular highlight trên gốm/kính |
| Vàng đèn sáng | `#f2d58a` | Mặt trong chao đèn bật, đồng sáng |
| Vàng đồng / Mật ong | `#d9a452` | Núm vặn, khóa hộp nhạc, bìa sách vàng |
| Kem gốm / Giấy sáng | `#e8d8be` | Thân cốc, sáp nến, trang sách, đệm trong |
| Kem gốm / Giấy tối | `#b8a48c` | Mặt khuất sáng của cốc, nến, đĩa lót |

### Cây cối & Tự nhiên (4 màu)
| Vai trò | Hex | Ghi chú |
|---|---|---|
| Lá rất tối | `#1e3b38` | Bóng sâu dưới tán, khe lá (ngả lam) |
| Lá tối | `#2f634d` | Nửa khuất sáng tán cây, thân chao đèn |
| Lá trung tính | `#52945c` | Màu chính tán cây, xương rồng |
| Lá hứng sáng | `#8cc26e` | Đỉnh cụm lá, mép trên-trái (ngả vàng) |

### Đêm, Tím ngủ & Kim loại lạnh (5 màu)
| Vai trò | Hex | Ghi chú |
|---|---|---|
| Tối nhất (thay đen) | `#141224` | Màn hình tắt, đĩa than, nền đêm sâu |
| Bóng lạnh / Tường đêm | `#272442` | Phòng ngủ, bóng đổ trên vải tím |
| Kim loại tối / Vải tím | `#48446b` | Thân quạt, chân đèn, khung màn hình |
| Kim loại trung tính | `#7c7a9e` | Lồng quạt, ăng-ten, cần đĩa than |
| Kim loại sáng / Ánh trăng | `#c2c6de` | Điểm bắt sáng kim loại, tia trăng, chữ Zzz |

### Điểm nhấn (4 màu)
| Vai trò | Hex | Ghi chú |
|---|---|---|
| Đỏ trầm | `#c74a4a` | Bìa sách đỏ, nhãn đĩa than, đèn nguồn |
| Hồng đào | `#e68c7c` | Hoa xương rồng, mũi/miệng mèo, chi tiết vải |
| Xanh lam dịu | `#4a7da8` | Bìa sách xanh, mặt kính, bầu trời |
| Cyan dịu | `#66d9e8` | Đèn LED diffuser, ánh phản chiếu kính |

*(Đồ vật có biến thể riêng như `cat` giữ nguyên cơ chế `variants` cho 3 màu lông Cam / Xám tro / Kem, nhưng độ bão hòa phải nằm cùng dải trầm ấm của bảng màu này.)*

### Dải màu bổ sung (chốt khi làm phần tương ứng)

Bảng 24 màu dành cho đồ vật và nội thất. Các phần dưới đây cần dải màu riêng; khi làm phần nào thì chốt dải màu phần đó rồi mới gửi prompt. Dải mới theo cùng quy tắc xoay sắc (tối ngả tím/lam, sáng ngả vàng/cam), 3–5 bậc mỗi dải.

| Dải | Dùng ở | Trạng thái |
|---|---|---|
| Lửa | `candle`, lửa lò sưởi (`studyAnim.ts`) | Đã chốt (5.4) |
| Màu lông mèo: Cam, Xám tro, Kem | `cat` (`variants` `"1"`, `"2"`) | Đã chốt (5.4) |
| Nhân vật (da, tóc, tai nghe, áo, sách) | Hình mặc định `data/characters/defaultCharacter.ts`: Phòng học 38×44, Sân vườn 38×68, Phòng ngủ 26×24; người dùng tự vẽ ở Xưởng vẽ `/studio` (PRD FR-PAGE-09, v6.5) | Hình mặc định giữ màu cũ; hình người dùng vẽ tự chọn màu, tối đa 48 màu mỗi hình (ngoại lệ của giới hạn 16 màu mục 1) |
| Áo, tay nhân vật | `character.ts` (Phòng học, Sân vườn), người ngủ (`bedAnim.ts`) | Chưa chốt (5.6) |
| Bầu trời theo thời tiết (quang, mưa, giông, hoàng hôn; đêm sao, mưa đêm, tuyết) | cửa sổ Phòng học, Phòng ngủ | Chưa chốt (5.6 / 5.7) |
| Trời, nước, cát, băng, cỏ của từng khung cảnh | `outBack.ts`, `outGround.ts`, `outAnim.ts` | Chưa chốt (5.8) |

#### Lửa (4 bậc — nối `#b85d43` và `#fff4d6`)
| Vai trò | Hex | Ghi chú |
|---|---|---|
| Đỏ cam sâu | `#d45b3b` | Viền ngoài / chân lửa |
| Cam cháy | `#e88743` | Thân lửa ngoài |
| Vàng cam | `#f5b856` | Thân lửa trong, ánh hắt lên sáp |
| Lõi lửa | `#fff4d6` | Dùng lại từ bảng 24 màu gốc |

#### Màu lông mèo (3 biến thể × 4 bậc màu)
| Biến thể | Sáng (`b`) | Chính (`a`) | Bóng thân (`f`) | Vằn / Bóng sâu (`c`) |
|---|---|---|---|---|
| Cam (mặc định) | `#fff3df` | `#eda66c` | `#d08852` | `#c4713f` |
| Xám tro (`"1"`) | `#fff3df` | `#a3a4b8` | `#85869c` | `#74758c` |
| Kem (`"2"`) | `#fff3df` | `#efdcb8` | `#dcc49c` | `#ccb088` |
Bảng màu mềm hơn (PRD v6.5): viền `d` `#4a2c24`, tai trong và mũi `l`, `e` `#f39a9a` (Xám tro `#e09a9a`, Kem `#f0a0a0`), chóp đuôi `n` và đốm sáng mắt `i` kem `#fff3df`, con ngươi `j` `#4a2c24`, miệng `m` `#8a3a3a`; `b` hiện không dùng trong khung hình nào.

#### Mèo ngồi (`catsit`, PRD v6.6)
Lấy từ bộ mèo Mochi miễn phí (`Idle.png`), gộp còn 7 màu: viền `#212121`, kem `#fef5e6`, lông `#fdd5b5`, vằn / bóng `#e6b4a0`, mũi miệng `#d78c77`, má `#eb9486`, đốm sáng mắt `#ffffff`. Giữ màu của bộ mẫu (viền xám đậm, không theo viền nâu của bảng 24 màu) để không sai hình gốc.

#### Da & Áo len nhân vật (dùng cho `character.ts`, `bedAnim.ts`)
| Vai trò | Sáng | Chính | Bóng |
|---|---|---|---|
| Da | `#f7d6b5` | `#e8b892` | `#c48864` |
| Áo len xanh cổ vịt | `#4c8a7a` | `#356b60` | `#1e3b38` |
| Tai nghe (khung + điểm nhấn) | `#7c7a9e` / `#f2d58a` | `#48446b` / `#d9a452` | `#272442` / `#6b4031` |

#### Bầu trời theo thời tiết — Phòng học (`studyAnim.ts`)
| Thời tiết | Dải trời (trên → dưới) | Điểm nhấn |
|---|---|---|
| Quang (`clear`) | `#5c94c8` → `#84b8db` → `#bce0eb` | Mặt trời `#fff4d6` / `#f2d58a`, mây `#fff4d6` + đáy `#c2c6de` |
| Hoàng hôn (`sunset`) | `#48446b` → `#8a4f7d` → `#d46e78` → `#f2a878` | Mặt trời `#fff4d6` / `#f2d58a`, biển `#7c3e68` / `#a84e78` |
| Mưa (`rain`) | `#181a30` → `#222542` → `#2e3254` | Đèn nhà `#f2d58a` / `#d9a452` |
| Giông (`storm`) | `#101020` → `#17182e` → `#22243e` | Chớp `#c2c6de`, tia sét `#fff4d6` |

---

## 3. Hướng sáng, viền và đổ bóng

- **Góc nhìn:** Chính diện hơi nhìn từ trên xuống (~15°–20°), để thấy rõ mặt trên của bàn, nắp hộp, miệng cốc, mặt đĩa than và cạnh trên của sách.
- **Hướng sáng chuẩn cho đồ vật:** Từ **trên–trái** xuống **dưới–phải**. Đồ vật đặt được ở nhiều chỗ (người dùng kéo thả), nên chỉ dùng một hướng sáng cố định này; ánh sáng theo vị trí do lớp ánh sáng của phòng (`systems/lighting.ts`, `drawStudyLight` / `drawBedLight`) phủ lên sau.
- **Hướng sáng theo từng phòng (lớp tĩnh và hoạt hoạ của phòng):**
  - **Phòng học:** Ánh từ cửa sổ giữa đổi theo thời tiết — lạnh nhẹ khi Trời quang / Mưa rơi / Sấm giông, ấm cam khi Hoàng hôn. Ánh ấm mạnh từ lò sưởi; lò sưởi mặc định bên phải nhưng người dùng chuyển được sang trái (`fireSide`), nên vẽ lò sưởi và bóng của nó không phụ thuộc phía. Đèn bàn là đồ vật, vị trí do người dùng đặt; quầng sáng của nó do lớp ánh sáng vẽ theo vị trí.
  - **Phòng ngủ:** Ánh trăng lạnh xiên chéo từ cửa sổ giữa; ánh vàng ấm gom quanh đèn ngủ bên phải và dây đèn trên trần.
  - **Sân vườn:** Mỗi khung cảnh có ánh sáng riêng, theo trời của cảnh đó:
    - **Thành phố:** hoàng hôn chuyển tối (tím → hồng cam ở chân trời), mặt trời / trăng nhỏ phía trên–trái.
    - **Bãi biển:** mặt trời giữa–trái, ánh vàng ấm phản chiếu mặt nước.
    - **Khu rừng, Núi băng, Đồi ven biển:** không thấy mặt trời; ánh trời tản đều từ trên, bóng râm mềm dưới tán cây lớn và xích đu.
    - **Tán cây lớn** (`canopyShade.ts`, PRD v6.18): cả tán là MỘT khối, ánh sáng chung cho cả khối (đỉnh, trên–trái sáng; lõi, mặt dưới tối) — không chia thành nhiều chùm / mảng tự có sáng tối riêng. Texture là nhúm lá rủ xuống, chỉ ở chỗ chuyển tông; không chấm lẻ. Màu lá theo cảnh (`CANOPY_LOOK`).
    - **Bóng cây lớn** (`treeShadow.ts`, PRD v6.17): chiếu đúng hình tán xuống đất theo phối cảnh, mép mượt liền nét (không dither caro, không chấm lẻ), màu bóng theo nền từng cảnh (`SHADOW_LOOK`), có đốm nắng; bóng xích đu cùng màu.
    - Hàng rào chỉ có ở Khu rừng; táo trên cây lớn theo `drawApples`.
- **Viền chọn lọc (Sel-out, độ dày 1 px):**
  - Không kẻ viền đen bao kín 4 cạnh đồ vật nhỏ (`6×12` đến `14×16`).
  - Cạnh trên & trái (hứng sáng): dùng màu sáng hơn thân 1 bậc (bevel highlight 1 px).
  - Cạnh dưới & phải (khuất sáng): dùng màu tối hơn thân 1–2 bậc để tách vật khỏi nền.
- **Đổ bóng nội bộ (Self-shadow):** Mọi chi tiết nhô ra (miệng chậu cây, nắp máy xông, sách tầng trên, chao đèn, viền khung TV) phải có `1 px` bóng đậm ngay bên dưới.
- **Đổ bóng tiếp xúc (Contact shadow):** Dùng màu tối pha alpha (ví dụ `#14122455`) đặt ở hàng đáy đồ vật lớn (`bigplant`) hoặc vẽ ở lớp tĩnh dưới chân bàn/giá sách/giường.

---

## 4. Công thức tả chất liệu ở quy mô 1 px

- **Gỗ:** Vát sáng 1 px ở cạnh trên, tối 1 px ở cạnh đáy; thêm 1–2 vệt vân ngang ngắn 2–4 px lệch 1 bậc màu.
- **Gốm & Kính (`cup`, `diffuser`, `tv` tắt):** Khối trụ/hộp chuyển 3 bậc màu từ trái sang phải + 1 vệt specular dọc 1–2 px màu `#fff4d6` lệch về bên trái.
- **Tán cây (`plant`, `bigplant`):** Không vẽ hình tròn/elip phẳng. Chia thành các cụm lá nhỏ bất đối xứng (cluster) với đỉnh sáng `#8cc26e`, giữa `#52945c`, bụng cụm `#2f634d` và khe tối `#1e3b38`.
- **Vải & Nệm (`catbed`, thảm, rèm):** Chuyển màu mềm bằng các đoạn sọc ngắn hoặc dither thưa ở ranh giới bóng, tránh lặp họa tiết caro đều đặn như gạch lát.

---

## 5. Phong cách tham khảo (mô tả bằng lời)

Chỉ tham khảo tinh thần (tông màu, độ chi tiết, cách tách khối); **không sao chép** nhân vật, đồ vật, bố cục hay bảng màu nguyên bản của các game dưới đây.

1. **Coffee Talk (ban đêm trong quán ấm):** Tông màu trầm ấm, độ tương phản dịu mắt để nhìn lâu không mỏi; đồ vật nhỏ trên quầy (cốc, máy móc, chậu cây) tách khối sắc nét nhờ highlight 1 px ấm áp.
2. **Unpacking (pixel art đồ nội thất nhỏ):** Mỗi món đồ kích thước 10–26 px vẫn nhận diện ngay chất liệu nhờ hình bóng (silhouette) gọn, góc bo 1 px hợp lý và bóng đổ nội bộ rõ ràng.
3. **Stardew Valley (cảnh nội thất gỗ & sân vườn):** Bề mặt gỗ, gạch và tán cây có độ nhiễu tự nhiên vừa phải, bảng màu có hue-shift giúp bóng tối giàu sắc tím/xanh thay vì xám xịt.