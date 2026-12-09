# AUDIO-STYLE — Quy chuẩn âm thanh FocuSpace

Tài liệu chuẩn cho mọi âm trong Căn phòng (`frontend/src/engine/systems/audio/`): âm nền, âm đồ vật, chuông, nhạc Lo-fi. Tổng kết cách đã làm ở kế hoạch nâng âm thanh GĐ0–GĐ4 (PRD v6.11–v6.14). Thêm hoặc sửa âm nào cũng làm theo tài liệu này để âm mới không lệch chất với âm cũ.

---

## 1. Nguyên tắc

- **Chỉ code:** TypeScript + Web Audio API, không dùng file âm thanh, không dùng dịch vụ sinh âm. Âm dựng bằng hàm thuần (không đụng Web Audio) để test được; chỉ phần phát (`graph.ts`, `sounds.ts`, chuỗi cuối của `lofi.ts`) đụng Web Audio.
- **Dựng theo cách âm sinh ra ngoài đời,** không bắt chước bề ngoài: giọt nước chạm bề mặt, thớ gỗ nứt, răng lược bị gảy, sóng xung kích của tia sét, búa gõ thanh kim loại. Âm "nghe na ná" bằng sin quét hoặc nhiễu nhấp nhô hình sin là thứ cần thay.
- **Nghe và đo bản ghi thật trước khi viết code.** Nguồn: Wikimedia Commons hoặc nguồn khác có giấy phép CC. Chỉ đo, không chép bản ghi vào repo, không trộn bản ghi vào âm.
- **Độ to giữ như cũ:** lệch ≤ 1,5 dB so với bản trước (người dùng đã chỉnh mixer theo mức cũ).
- **Số đo chỉ để bắt lỗi rõ ràng và đối chiếu; tai người quyết định.** Nghe bằng tai nghe trước khi commit; người dùng nghe duyệt rồi mới commit.
- **Không lặp lộ:** âm nền phát hàng giờ nên không được nghe thấy cùng một tiếng chim, cùng một cú trống quay lại y hệt.

## 2. Quy trình 7 bước

1. **Chọn 3–8 bản ghi thật** cho mỗi âm, càng giống bối cảnh trong phòng càng tốt (mưa trên mái ngói khác mưa trên đất; gió nghe từ trong phòng đục hơn gió ngoài trời).
2. **Đo** bằng các hàm ở `metrics.ts` (mục 3), ghi khoảng số đo (nhỏ nhất – lớn nhất, không lấy một con số).
3. **Phân tích cơ chế:** âm gồm những tiếng gì, mỗi tiếng sinh ra thế nào, bao nhiêu tiếng mỗi giây, to nhỏ phân bố ra sao, gần xa, trái phải. Tra thêm tài liệu vật lý khi có (nguồn đã dùng: mục 6).
4. **Viết hàm thuần** trong một module riêng (`rain.ts`, `bell.ts`, `lofiInstruments.ts`…), kèm unit test kiểm tra số đo nằm trong khoảng của bản ghi thật (không so khớp từng mẫu).
5. **Ghép vào chỗ phát:** âm nền qua `BedSpec` (`ambience.ts` → `bed.ts` → `graph.ts`), âm một lần qua `sounds.ts`, nhạc qua `lofi.ts`.
6. **Nghe A/B ở `/dev/audio`** (bản dev): so "Hiện tại" với bản ứng viên (`dev/audio/candidates.ts`), đọc số đo cạnh số đo bản ghi thật (`REFERENCE`), tải WAV nếu cần nghe ngoài trình duyệt.
7. **Ghi PRD:** một dòng lịch sử phiên bản mới, nêu rõ "trước: …" và "Khác prototype"; cập nhật FR/AC nếu hành vi đổi; `frontend/src/engine/README.md` nếu thêm module.

## 3. Cách đo (`metrics.ts`)

| Chỉ số | Hàm | Ý nghĩa, ngưỡng |
|---|---|---|
| Độ to | `rmsDb` | dBFS trung bình. So với bản cũ: lệch ≤ 1,5 dB |
| Đỉnh | `peak` | < 1 sau khi trộn; mẫu nhạc cụ trước khi trộn < 2 |
| Lệch DC | `dcOffset` | ≈ 0; lệch thì loa "bụp" khi bật/tắt |
| Chỗ nối | `seamJump` | Cú nhảy ở chỗ nối vòng lặp so với bước nhảy trung bình: ≲ 3–4 thì không nghe tiếng "tách" |
| Mức lặp | `repetition` | Tương quan đường bao độ to với chính nó dời 1,5–30 giây, đã bỏ phần lên xuống chậm hơn 1 giây. Gần 1 = lặp y hệt |
| Dải octave | `profile().bands` | Mức 125 Hz … 16 kHz so với tổng (dB) — bắt âm quá sáng/quá đục |
| Trọng tâm phổ | `profile().centroid` | Hz; cao = sáng/chói |
| Độ phẳng phổ | `profile().flatness` | 1 = nhiễu trắng; gần 0 = có đỉnh rõ |
| Lấm tấm / theo cơn | `profile().env20ms`, `env2s` | Độ lệch chuẩn dB của độ to theo khung 20 ms / 2 giây |
| Tiếng lẻ | `profile().onsets6`, `onsets10` | Số tiếng trên 2 kHz mỗi giây nổi ≥ 6 / ≥ 10 dB trên nền (giọt mưa, tiếng tách lửa, rè đĩa than) |
| Hai tai | `profile().corrLR` | Tương quan trái–phải; 1 = mono |

Lưu ý khi đo:

- Đo trên bản đã trộn đúng như lúc chạy (`mixBed` cho âm nền, `renderLofi` cho nhạc), đủ dài (≥ 30 giây; nhạc: cả bài).
- Cùng một hàm đo cho bản ghi thật và bản dựng. Số đo phụ thuộc cách đo (ví dụ đếm tiếng lách tách theo ngưỡng 6 dB cho 2–10 tiếng/giây, khác số tiếng thực sự rải vào).
- Mức lặp: cơn gió, con sóng dài vài giây làm đường bao giống chính nó dù không lặp; vì vậy `repetition` bỏ phần chậm hơn 1 giây (gió rừng thật: 0,78 nếu không bỏ, 0,24 khi bỏ).

## 4. Số đo bản ghi thật

Số đầy đủ dùng khi viết test; bản rút gọn hiện dưới tên âm ở `/dev/audio` (`REFERENCE` trong `dev/audio/candidates.ts`).

| Âm | Nguồn đo | Số đo |
|---|---|---|
| Mưa | 11 bản ghi, Liu 2019 | Phổ bướu 1–2 kHz (trọng tâm 1,5–3 kHz), trên 8 kHz nhỏ hẳn, dưới 250 Hz nhỏ · giọt nổi 1–20/giây (≥ 10 dB: 0,3–10) · theo cơn 0,4–2 dB · L/R 0,1–0,97 |
| Mưa trên mái ngói | Thu từ gác | Trọng tâm ~1,7 kHz · ~1,5 giọt nổi rõ mỗi giây · L/R ~0,47 |
| Sấm | 7 bản ghi, Few 1969, Ribner & Roy 1982 | 10–40 giây một tiếng · ì ầm 2–25 giây · năng lượng 20–250 Hz · lên xuống 5–10 dB mỗi 1/4 giây · không khí hút ~5 dB/km ở 1 kHz · sét gần có tiếng "rắc" sáng ở đầu · tiếng tới sau D / 343 giây |
| Lửa | 3 bản ghi | Trọng tâm 0,95–4,8 kHz · tiếng tách 15–20/giây (≥ 10 dB: 3,6–7,5), năng lượng 2–8 kHz, tắt ~10 dB sau 10 ms · to hơn 5 dB thì thưa đi 2–4 lần · bập bùng 0,5–2 dB · "phù phù" bướu 300–600 Hz |
| Chim | xeno-canto trên Commons | Bài 1–2,2 giây, 4–13 âm tiết, 3–7 giây một bài · âm tiết 20–170 ms, 1,2–4,2 kHz (oanh tới 7 kHz) · họa âm bậc 2 kém 20–35 dB · cu cu ~520–540 Hz mỗi ~1,55 giây · gõ kiến ~20 nhát/giây · hải âu 1,15–1,6 kHz, họa âm chỉ kém 5–15 dB |
| Sóng biển | 2 bản ghi | Trọng tâm 850–1400 Hz (bướu 63–250 Hz + "xèo" 4–16 kHz) · 5,7–11 giây một con sóng, lên xuống 7–14 dB · L/R 0,1–0,6 |
| Gió rừng | "Wind in forest" | Tiếng lá trội, trọng tâm ~3,4 kHz · cơn 10–20 giây, lên xuống ~10 dB (theo khung 2 giây: 2,6 dB) · gần như không tiếng gõ |
| Gió trống trải | Abisko, đêm có tuyết | Trọng tâm ~460 Hz, tắt nhanh trên 2 kHz · cơn mạnh thì sáng hơn · L/R ~0,2 · nghe từ trong phòng đục hơn |
| Hộp nhạc | "Wooden Christmas Music Box" | Họa âm bậc 2 kém 3–14 dB, bậc 3 kém 15–25 dB · nốt 350–900 Hz ngân 3–4,5 giây, 2 kHz ~1,1 giây · tiếng "tíc" +10–15 dB trên 5 kHz · nhịp lệch ~±10 ms, nhanh chậm 1–2 % · trọng tâm 1,57–1,65 kHz |
| Chuông xoay | 3 bản ghi chuông Tây Tạng | 4–5 inch ~350–360 Hz · mode 1 : 2,8 : 5,3 : 8,2 : 11,6 : 15,3 · T60 25–55 / 13–41 / 6–24 / 5–18 / 5–11 giây · rung rinh 1–3 lần/giây, sâu tới ~6 dB · lúc gõ trọng tâm ~3,6 kHz, 2 giây sau ~0,8 kHz |
| Lo-fi | 8 bài Purrple Cat (CC BY 4.0) | 2,5–3,5 phút · 73–90 BPM · swing 0,5–0,67 · hi-hat 2,5–4,8 tiếng/giây · trọng tâm 180–434 Hz · dải (so với tổng) 63 Hz −3…−9, 1 kHz −11…−21, 8 kHz −25…−39, 16 kHz −37…−46 dB · L/R 0,51–0,98 (giữa ~0,76) · crest 11–19 dB · chao cao độ ~5–6 cent, 1,5–2,6 lần/giây · kick nén nhạc ~1–2 dB · kick 60–130 Hz → 35–80 Hz sau 80 ms, −20 dB sau 0,1–0,3 giây · snare tối (trọng tâm 0,3–1,9 kHz) |
| Đĩa than | Như Lo-fi | 0,4–8 tiếng lách tách mỗi giây · vết bụi lặp mỗi vòng quay (1,8 giây ở 33⅓ vòng/phút) |

## 5. Khối dựng có sẵn

| Module | Dùng cho |
|---|---|
| `dsp.ts` | `svf` / `filterInPlace` (lọc SVF thông thấp, dải, cao), `addNoise`, `slowNoise` (nhiễu chậm tuần hoàn cho cơn), `panGain`, `diskRadius` (khoảng cách nguồn rải đều: gần ít, xa nhiều), `addImpact` (xung va chạm), `addBubble` (bọt khí Minnaert), `addMode` (một mode tắt dần), `addBurst` (đợt nhiễu lọc ngắn) |
| `bed.ts` | `BedSpec` = vòng lặp (`LoopSpec`, nối `xfade` hoặc `exact`) + tiếng lẻ (`PoolSpec`: biến thể, `perMin`, `regular`, `mono`, `delay`, `marks`) + cơn (`Swell`); `renderLoop`, `planEvents`, `planSwell`, `mixBed` |
| `metrics.ts` | Đo (mục 3) |
| `graph.ts` | Phát âm nền: `Emitter` đặt lịch tiếng lẻ, cơn; `marked` báo lúc tiếng có đánh dấu kêu (ánh chớp trước tiếng sấm) |
| `lofiInstruments.ts`, `lofiArrange.ts` | Nhạc cụ, vang phòng, băng chao, rè đĩa than; bố cục, swing, dẫn bè |

**Chống lặp** (GĐ1, PRD v6.11):

- Âm nền = vài vòng lặp có độ dài lệch nhau (ví dụ 7,2 và 11,3 giây) — ghép lại hàng phút mới lặp đúng như cũ.
- Tiếng nổi bật (chim, bọt, hải âu, sấm, giọt gần) là tiếng lẻ phát ngẫu nhiên lúc chạy, mỗi lần chọn một biến thể, khoảng cách kiểu Poisson, độ to ngẫu nhiên; không nằm cố định trong bộ đệm.
- Cơn to/nhỏ (gió giật, mưa dày thưa) chạy lúc phát (`Swell`), không theo vòng lặp.
- Nhạc: mỗi tiếng trống có 4 biến thể, độ mạnh và thời điểm lệch ngẫu nhiên.

## 6. Công thức theo loại âm

- **Vật rắn rung (chuông, hộp nhạc, Rhodes, chuông nhỏ):** tổng các mode `addMode`, mỗi mode một tỉ lệ tần số, độ to, T60. Mode càng cao tắt càng nhanh. Vật không tròn tuyệt đối: mỗi mode là cặp tần số lệch 1–3 Hz → rung rinh. Thêm tiếng gõ ngắn (`addBurst`) lúc chạm. Tỉ lệ mode: chuông xoay 1 : 2,8 : 5,25…, thanh kim loại 1 : 2,756 : 5,404, răng lược hộp nhạc có mode uốn ~6×.
- **Nhiều va chạm nhỏ (mưa, lửa, rè đĩa than):** rất nhiều xung ngắn rải ngẫu nhiên; vị trí rải đều trên mặt đất (`diskRadius`) nên tiếng gần ít, tiếng xa nhiều và đục hơn; độ to theo luật lũy thừa (nhỏ nhiều, to hiếm). Lớp xa là vòng lặp, lớp gần là tiếng lẻ. Nguồn: Liu, Cheng, Tong — SIGGRAPH 2019; van den Doel — ACM TAP 2005 (bọt khí).
- **Nhiễu theo cơn (gió, sóng, ngọn lửa):** nhiễu lọc dải, độ to và tần số lọc chạy theo đường bao chậm. Cơn mạnh thì sáng hơn. Sóng: dâng – đổ – bọt tràn – nước rút, mỗi con một khác. Không dùng hình sin chu kỳ đều.
- **Âm lan xa (sấm):** tổng nhiều sóng xung kích hình chữ N từ các đoạn kênh sét, mỗi đoạn tới muộn theo quãng đường / 343 m/s và bị lọc theo khoảng cách.
- **Sinh vật (chim):** bài hót = chuỗi âm tiết, mỗi âm tiết một đường cao độ, mỗi loài một bộ âm tiết riêng, hay lặp mô-típ; xa thì nhỏ và đục; trong rừng có tiếng vọng.
- **Người chơi nhạc:** swing (nốt chẵn dời tới 0,56–0,66 phách), mỗi nốt lệch 4–8 ms, snare trễ nhẹ, độ mạnh thay đổi, hợp âm rải 10–25 ms, dẫn bè (chọn thế bấm gần thế trước), giai điệu phách mạnh rơi vào nốt hợp âm, câu lặp có biến tấu.
- **Chuỗi lo-fi:** lọc tối (nhạc ~4,5 kHz, trống ~9–12 kHz), kick nén nhạc ~1,5 dB, vang phòng nhỏ, bão hoà nhẹ (`tanh`), băng chao ~4 cent không đều, xì băng hoặc rè đĩa than đặt sau bộ lọc.
- **Không gian:** mỗi tiếng một vị trí trái–phải (`panGain`), tới hai tai lệch nhau chút ít; tương quan hai tai đối chiếu bản ghi (biển, gió trống trải thấp ~0,1–0,6; lò sưởi trước mặt cao).

## 7. Bẫy hiệu năng đã gặp

- **Dựng âm nền trên luồng chính (trước v6.16):** mỗi âm 0,2–1,6 giây làm đứng hình. Âm nền mới khai báo trong `ambience.ts` là đủ: `bedRender.ts` dựng ở Web Worker (`bedWorker.ts`, hàng đợi `bedBuilder.ts`). Công thức âm (`Fill`) phải là hàm thuần, không đụng DOM, Web Audio, `Math.random` (dùng `rng`) để chạy được trong worker.
- **Dựng sẵn âm chưa dùng:** tốn bộ nhớ (5 khung cảnh ~320 MB) và CPU. Chỉ dựng âm đang dùng, giữ thêm 1 âm vừa nghe (`cacheKeep.ts`). Không giữ bảng `ambience()` sau khi dựng: vài công thức giữ bộ đệm trung gian trong closure.
- **Dựng nặng khác chạy trên luồng chính** (nhạc Lo-fi, cần OfflineAudioContext — không có trong worker): chia việc thành đoạn, nhường luồng chính mỗi ~30 ms. Dùng `MessageChannel` để nhường, không dùng `setTimeout` (bị trình duyệt giãn tới ~1 giây khi tab ẩn).
- **OfflineAudioContext chậm khi có nhiều nút:** mỗi nốt một `BufferSource` + `GainNode` làm bài 90 giây mất ~20 giây. Trộn nốt bằng JS vào `Float32Array`, chỉ đưa chuỗi xử lý chung (bão hoà, chao, lọc theo đoạn) qua OfflineAudioContext: ~3 giây.
- **Hàm tốn kém mỗi mẫu:** dùng dao động đệ quy (`addMode`), wavetable (sáo) thay cho `sin`/`exp` từng mẫu; viết thẳng vòng lặp bộ lọc thay cho gọi hàm từng mẫu (`filterInPlace` nhanh ~3 lần).
- **Tiếng vang:** bộ lược + all-pass viết thẳng (kiểu Freeverb) rẻ hơn `ConvolverNode` nhiều lần.
- **Bộ nhớ:** tiếng lẻ dựng mono khi hai tai như nhau (`mono`), vòng lặp dài lệch nhau thay cho một bộ đệm rất dài.
- **Safari cũ:** bộ đệm phải có tần số mẫu ≥ 22 050 Hz.

## 8. Checklist trước khi merge

- [ ] Unit test số đo nằm trong khoảng bản ghi thật; `npm test`, `npm run lint`, `npm run typecheck` đạt.
- [ ] Độ to lệch ≤ 1,5 dB so với bản trước; đỉnh < 1; chỗ nối ≲ 3–4; mức lặp thấp.
- [ ] Nghe A/B ở `/dev/audio` bằng tai nghe, đủ lâu để bắt lặp lộ; người dùng nghe duyệt.
- [ ] Thời gian dựng chấp nhận được, không chặn luồng chính lâu (đo cả khi tab ẩn).
- [ ] PRD: dòng lịch sử phiên bản mới ("trước: …", "Khác prototype"), FR/AC nếu hành vi đổi; `frontend/src/engine/README.md` nếu thêm module; `REFERENCE` ở `dev/audio/candidates.ts` nếu có số đo mới.
