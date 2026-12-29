# FocuSpace — Tài liệu yêu cầu sản phẩm (PRD)

Căn phòng Semi-Sandbox · Phòng học · Phòng ngủ · Sân vườn

# 1. Thông tin chung (Metadata)

| **Tên sản phẩm / tính năng** | FocuSpace — Căn phòng Semi-Sandbox ba không gian (Phòng học · Phòng ngủ · Sân vườn), bản chính thức |
|---|---|
| **Chủ sở hữu (Product Owner / PM)** | Cao Lê Phúc Thịnh (theo PRD Semi-Sandbox gốc) |
| **Đội ngũ tham gia** | Tuấn Hưng (đồ vật, âm thanh) · Đình Nhiên (Sân vườn) · Tuấn Lộc (Phòng ngủ) · Phúc Thịnh (Phòng học, quản lý repo, các trang còn lại) · chi tiết docs/PLAN.md mục 2 |
| **Phiên bản / trạng thái** | v6.25 (đổi tên module theo nghiệp vụ, không đổi hành vi, 29/12/2026) · v6.24 (bản thử: cửa hàng coin, 29/12/2026) · v6.23 (gom phần riêng của từng phòng vào `ROOMCFG`, không đổi hành vi, 28/12/2026) · v6.22 (sắp xếp lại code, không đổi hành vi, 26/12/2026) · v6.21 (sửa nhỏ: bản lưu quá 25 đồ cắt bớt, hộp thoại code dùng được bằng bàn phím, 09/12/2026) · v6.20 (Xưởng vẽ bố cục ba cột; thêm đổ màu, vẽ đối xứng, làm lại, 09/12/2026) · v6.19 (Thống kê gộp vào trang Tài khoản; Giới thiệu & Liên hệ bỏ khỏi menu, vào từ chân trang, 09/12/2026) · v6.18 (tán cây lớn ở Sân vườn tô thành một khối, texture nhúm lá, màu theo cảnh, 09/12/2026) · v6.17 (bóng cây lớn ở Sân vườn chiếu theo hình tán, có đốm nắng, 09/12/2026) · v6.16 (âm nền dựng ở luồng phụ, chỉ dựng âm đang dùng: hết đứng hình khi bật âm thanh, đổi thời tiết, đổi khung cảnh, 09/12/2026) · v6.15 (hotfix: biển Hoàng hôn nghe rõ con sóng, hết tiếng ầm như núi lửa, 09/12/2026) · v6.14 (nhạc Lo-fi dựng lại: nhạc cụ thật, bài ~1,5 phút, swing, chuỗi băng từ / đĩa than, 09/12/2026) · v6.13 (âm thật: chuông Pomodoro thành chuông xoay, hộp nhạc lược thép, 09/12/2026) · v6.12 (âm thật: mưa, sấm, lửa, chim, sóng, gió dựng theo số đo bản ghi thật, 09/12/2026) · v6.11 (âm nền chống lặp: vòng lặp nhiều lớp, tiếng chim / bọt / hải âu phát ngẫu nhiên, 08/12/2026) · v6.10 (Trang chủ mới: ảnh phòng tràn ngang, 3 tab đổi phòng mờ dần, 07/12/2026) · v6.9 (Phòng ngủ mặc định: thân người nằm Ngắn, mèo nằm sàn dưới cửa sổ, 07/12/2026) · v6.8 (Xưởng vẽ: chọn độ dài thân trên giường Ngắn / Trung / Dài, 07/12/2026) · v6.7 (vẽ lại cây thông ở khung cảnh Rừng và Sông băng, 07/12/2026) · v6.6 (thêm đồ vật Mèo ngồi vẫy đuôi; Xưởng vẽ báo bản nháp vẽ từ hình cũ, 07/12/2026) · v6.5 (Xưởng vẽ: vẽ nhân vật theo từng phòng — Phòng học đầu + thân, Sân vườn đầu + thân + chân, Phòng ngủ đầu ngủ, 06/12/2026) · v6.4 (đầu nhân vật 26×24, Xưởng vẽ chép / dán code thay cho file, 06/12/2026) · v6.3 (vẽ lại 17 đồ vật và 3 phòng theo ART-STYLE, 06/12/2026) · v6.2 (màu vẽ đè của đồ vật, lửa lò sưởi, lông mèo Xám tro theo ART-STYLE, 05/12/2026) · v6.1 (Xưởng vẽ: người dùng tự vẽ đầu nhân vật, 05/12/2026) · v6.0 (FocuSpace v2: Giới thiệu & Liên hệ ghi người phát triển v2, 05/12/2026) · v5.21 (nhãn chữ cho nút thanh công cụ trên thiết bị cảm ứng, AC-01.6, 28/11/2026) · v5.19 (tiếng rù rù làm lại: chậm, trầm, có tiếng "br", không nhiễu, 17/11/2026) · v5.18 (mèo rù rù theo lượt: 10–15 giây sau mỗi 3–5 phút, 17/11/2026) · v5.17 (Giới thiệu & Liên hệ, Trang chủ gọn lại, 17/11/2026) · v5.16 (văn phong lần 2: câu ngắn, tự nhiên hơn, 17/11/2026) · v5.15 (tải trước đủ 4 độ đậm font, chữ 500/600 không còn rơi về font máy, 17/11/2026) · v5.14 (đổi bài nhạc: báo đang chuẩn bị, chuyển 1,5 giây, giữ bài vừa nghe, 16/11/2026) · v5.13 (rù rù 1/5, máy xông bỏ tiếng xì, Thành phố bỏ tiếng nói chuyện, 16/11/2026) · v5.12 (tiếng mèo, máy xông còn 1/10, theo số đo thật, 16/11/2026) · v5.11 (văn phong giao diện đơn giản, 15/11/2026) · v5.10 (chữ chú thích Căn phòng 12 px, 15/11/2026) · v5.9 (font tự host, 15/11/2026) · v5.8 (thống nhất 25 đồ, 15/11/2026) · v5.7 (Pomodoro theo vòng 15/11/2026) · v5.6 (rút gọn 15/11/2026) · v5.0 phê duyệt 07/11/2026 · v5.1 – v5.4 duyệt ở buổi họp kế hoạch 13/11/2026 · v5.5 (sửa giao diện, âm thanh 15/11) chờ duyệt |
| **Tài liệu liên quan** | Tài liệu Kiến trúc giải pháp · API Docs · docs/DATABASE.md · docs/PLAN.md · Final Project Brief CSB25022 · FocuSpace_Diagrams.drawio · Chương 1 Phân tích hệ thống (FocuSpace_Chuong2_PhanTich.docx) |

> **Quy tắc nguồn:** Khi hai nguồn mâu thuẫn, nguồn mới hơn thắng: tài liệu này \> prototype FocuSpace-Semi-Sandbox.html \> PRD .docx cũ. Mọi hành vi giao diện mô tả theo prototype FocuSpace-Semi-Sandbox.html. Yêu cầu của đề bài đồ án môn Web (CSB25022) đứng trên mọi nguồn.

# 2. Tổng quan & Bối cảnh (Overview & Context)

## 2.1 Mục tiêu sản phẩm (Objective)

FocuSpace giải quyết bốn vấn đề của người học và làm việc buổi tối bằng tai nghe:

- **Canvas thiên nhiên tĩnh nhanh nhàm:** các web âm thanh nền dạng “chấm icon trên ảnh phong cảnh” thiếu câu chuyện thị giác và gắn kết cảm xúc.

- **Sandbox hoàn toàn gây kiệt sức vì lựa chọn (Decision Fatigue):** phải tự kê bàn, xếp ghế, chọn kích thước khiến người dùng mất tập trung khỏi việc học.

- **Âm stereo đơn điệu, chói tai:** người đeo tai nghe nhiều giờ khó chịu với âm nền phẳng hoặc gắt.

- **Thiếu chuyển mạch mượt giữa học – nghỉ – ngủ:** người dùng phải đổi qua lại nhiều ứng dụng (Pomodoro, nhạc, hẹn giờ ngủ).

**Lời giải Semi-Sandbox:** cho sẵn ba không gian pixel art dựng hoàn chỉnh; người dùng chỉ tùy biến âm thanh không gian 2D, môi trường (thời tiết, rèm, khung cảnh) và vài đồ vật kéo thả. Mục tiêu: vào phòng là học được ngay, thiết lập dưới 15 giây.

## 2.2 Tầm nhìn (Vision)

“Người bạn học ảo” (Virtual Body Doubling): một không gian ấm cúng người dùng quay lại mỗi ngày để học, nghỉ và ngủ. Chia sẻ ảnh, phòng học nhóm, kết nối dịch vụ nhạc nằm ngoài phạm vi đồ án (7.1).

## 2.3 Phạm vi (Scope)

### Trong phạm vi (In-scope)

- Ba không gian dựng sẵn: Phòng học, Phòng ngủ, Sân vườn; chuyển phòng bằng mũi tên và cửa nhà.

- Đồ vật phát âm và đồ trang trí kéo thả, tự bám bề mặt, giá để đồ, ngăn tủ, giường mèo.

- Âm thanh không gian 2D theo vị trí, Bảng âm lượng có âm lượng tổng (Master).

- Thời tiết cửa sổ, rèm 3 mức, lò sưởi, thảm đổi họa tiết, đèn; 5 khung cảnh Sân vườn có ảnh xem trước.

- Một bộ đếm Pomodoro dùng chung; Hẹn giờ ngủ ở Phòng ngủ.

- Tự động lưu cục bộ; chế độ khách; tài khoản email/mật khẩu tùy chọn và đồng bộ cloud.

- Ghi số liệu để đo KPI (phiên dùng, Pomodoro, lỗi âm thanh).

- Website nhiều trang có thanh điều hướng chung: Trang chủ, Căn phòng, Thư viện, Tài khoản (kèm Thống kê), Xưởng vẽ; Giới thiệu & Liên hệ mở từ chân trang (Tính năng J, v6.19).

- Hai trang động lấy dữ liệu từ PostgreSQL: Thư viện đồ vật và khung cảnh, Thống kê học tập (Tính năng K, L).

- Giao diện dựng bằng Tailwind CSS, responsive cho mobile, tablet và desktop.

- Theo dõi hành vi bằng Google Analytics 4, ghi lỗi bằng Sentry, tối ưu theo Google Lighthouse (Tính năng M).

- Cơ sở dữ liệu có migration và seeder nạp dữ liệu danh mục ban đầu.

### Ngoài phạm vi (Out-of-scope)

- Phòng học nhóm thời gian thực (WebSocket).

- Kết nối Spotify / Apple Music.

- Đăng nhập Google/OAuth (đã chốt chỉ email/mật khẩu).

- Xây/phá tường, di chuyển nhân vật, bàn, ghế, giường, tủ, nhà, cây, xích đu.

- Xoay hoặc đổi kích thước đồ vật; va chạm vật lý.

- File âm thanh thu sẵn (đã chốt âm thanh tổng hợp bằng code).

### Ma trận giới hạn tương tác Semi-Sandbox

| **Thao tác**                                                | **Có?** | **Ghi chú**                                               |
|-------------------------------------------------------------|---------|-----------------------------------------------------------|
| Bật/tắt âm thanh đồ vật                                     | CÓ      | Chuyển mượt 0,2 giây; làm trong popover hoặc Bảng âm lượng |
| Thêm đồ vật từ khay                                         | CÓ      | Khay mở xuống dưới thanh công cụ                          |
| Xóa đồ vật                                                  | CÓ      | Trừ đèn bàn và ly cà phê                                  |
| Di chuyển đồ vật                                            | CÓ      | Theo quy tắc đặt đồ (mục 5, BR-04)                        |
| Đổi chỗ lò sưởi trái/phải                                   | CÓ      | Chọn trong popover, không kéo                             |
| Di chuyển nhân vật, bàn, ghế, giường, tủ, nhà, cây, xích đu | KHÔNG   | Cấu trúc nền tĩnh, giữ điểm nghe cố định                  |
| Xoay, đổi kích thước                                        | KHÔNG   | Giữ pixel art 2D đúng tỷ lệ                               |
| Va chạm vật lý                                              | KHÔNG   | Thứ tự hiển thị theo toạ độ Y                             |

## 2.4 Bối cảnh đồ án môn học

FocuSpace là đồ án cuối kỳ làm theo nhóm của môn Web Design and Development (CSB25022, VNUK), chiếm 50% điểm, làm từ 27/10 đến 27/11/2026, chia 5 sprint (S1–S2 thiết kế và lập kế hoạch, S3–S5 lập trình). Bảng dưới là các ràng buộc của đề bài và cách sản phẩm đáp ứng; bảng đối chiếu đầy đủ từng tiêu chí chấm với tài liệu và phase nằm trong docs/PLAN.md mục 1.

| **Ràng buộc của đề bài** | **Cách FocuSpace đáp ứng** | **Mục trong PRD** |
|---|---|---|
| Website ít nhất 3 trang (trang chủ, trang nội dung, About/Contact), liên kết với nhau | 6 trang, thanh điều hướng chung ở mọi trang | Tính năng J |
| Style bằng Tailwind CSS | Mọi giao diện ngoài canvas dùng utility class của Tailwind | 6.3 |
| Tương tác bằng JavaScript | Kéo thả, popover, mixer, Pomodoro, form đăng ký có kiểm tra dữ liệu, bộ lọc Thư viện | Tính năng A–L |
| Responsive trên nhiều cỡ màn hình | Mobile \< 640 px, tablet 640–1023 px, desktop ≥ 1024 px | 6.3 |
| Cơ sở dữ liệu MySQL/PostgreSQL, thao tác CRUD | PostgreSQL 16; tạo, đọc, sửa, xóa tài khoản và trạng thái phòng | Tính năng H |
| Ít nhất 2 trang động lấy dữ liệu từ cơ sở dữ liệu | Thư viện và Thống kê (thêm Tài khoản) | Tính năng K, L |
| Migration và seeder dữ liệu ban đầu | Prisma migrate; seeder nạp 18 loại đồ vật và 5 khung cảnh lấy từ prototype | BR-12 |
| Tối ưu theo Google Lighthouse | Mục tiêu ≥ 90 cho cả 4 nhóm điểm ở mọi trang | 6.1 |
| Google Analytics và công cụ ghi lỗi (Sentry) | GA4 cho lượt xem và sự kiện; Sentry cho lỗi frontend và backend | Tính năng M |
| Wireframe cho mọi trang chính | Wireframe draw.io cho 6 trang, kèm prototype tương tác của Căn phòng | 5.3 |

# 3. Người dùng mục tiêu & Bài toán

## 3.1 Chân dung người dùng (User Persona)

|                 |                                                                                                                                              |
|-----------------|----------------------------------------------------------------------------------------------------------------------------------------------|
| **Tên / tuổi**  | Linh, 20 tuổi                                                                                                                                |
| **Nghề nghiệp** | Sinh viên CNTT / freelancer                                                                                                                  |
| **Thói quen**   | Học và chạy deadline buổi tối; đeo tai nghe chống ồn liên tục nhiều giờ                                                                      |
| **Nỗi đau**     | Ngột ngạt khi quá yên tĩnh nhưng nhạy cảm với âm chói, stereo đơn điệu; mất thời gian bật nhiều app cho nhạc, Pomodoro, hẹn giờ ngủ          |
| **Kỳ vọng**     | Mở web là có ngay căn phòng pixel ấm áp như đang học cùng một người bạn; nghỉ giữa giờ ở góc ngoài trời; đi ngủ với âm dịu có hẹn giờ tự tắt |

## 3.2 Câu chuyện người dùng (User Stories)

| **Mã** | **Câu chuyện**                                                                                                                                              | **Yêu cầu liên quan**  | **Use case** |
|--------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------|---|
| US-01  | Với tư cách là người dùng bận rộn, tôi muốn căn phòng có sẵn bàn ghế và nhân vật ngồi học ngay khi mở ứng dụng, để không mất thời gian chuẩn bị không gian. | FR-STUDY-01, 08        | UC.01, UC.02 |
| US-02  | Với tư cách là người dùng, tôi muốn bấm vào cửa sổ để đổi thời tiết và kéo rèm, để tạo bầu không khí hợp tâm trạng.                                         | FR-STUDY-02, FR-BED-02 | UC.02 |
| US-03  | Với tư cách là người đeo tai nghe, tôi muốn kéo chiếc Tivi sang góc trái phòng, để tiếng nhiễu sóng phát chủ yếu bên tai trái như thật.                     | FR-ITEM-04, FR-AUD-02  | UC.03, UC.04 |
| US-04  | Với tư cách là người dùng, tôi muốn bật/tắt lò sưởi và chỉnh to nhỏ tiếng củi, để kiểm soát âm nền ấm áp.                                                   | FR-STUDY-03            | UC.02, UC.03 |
| US-05  | Với tư cách là người dùng, tôi muốn kéo thêm một chú mèo ngủ đặt cạnh mình, để có bạn đồng hành ảo kêu rù rù.                                               | FR-ITEM-02, FR-AUD-05  | UC.04 |
| US-06  | Với tư cách là người dùng, tôi muốn phòng được lưu tự động, để khi quay lại căn phòng vẫn nguyên vẹn.                                                       | FR-SAVE-01, 02         | UC.02–UC.04 (include Tự động lưu cục bộ), UC.09 |
| US-07  | Với tư cách là người học theo Pomodoro, tôi muốn một bộ đếm theo vòng (Focus, nghỉ ngắn, nghỉ dài) dùng chung ở Phòng học và Sân vườn, để không mất nhịp khi ra Sân vườn nghỉ. | FR-TIME-01, 02 | UC.05 |
| US-08  | Với tư cách là người dùng sắp đi ngủ, tôi muốn hẹn giờ âm thanh tự nhỏ dần rồi tắt, để không phải dậy tắt máy.                                              | FR-TIME-03             | UC.06 |
| US-09  | Với tư cách là người dùng, tôi muốn ra Sân vườn và chọn khung cảnh có ảnh xem trước, để đổi gió giữa giờ học.                                               | FR-OUT-02, 03          | UC.01, UC.02 |
| US-10  | Với tư cách là người dùng, tôi muốn một bảng chỉnh âm lượng tất cả nguồn âm, để cân bằng nhanh mà không phải bấm từng đồ vật.                               | FR-AUD-04              | UC.03 |
| US-11  | Với tư cách là người dùng nhiều thiết bị, tôi muốn đăng nhập để thấy cùng một căn phòng ở laptop và máy tính bàn.                                           | FR-ACC-02, 03          | UC.08, UC.09 |
| US-12  | Với tư cách là người dùng mới, tôi muốn dùng thử không cần tài khoản, để biết sản phẩm có hợp không trước khi đăng ký.                                      | FR-ACC-01              | UC.01–UC.07 (chế độ khách), UC.08 |
| US-13 | Với tư cách là người dùng mới, tôi muốn xem trang chủ giới thiệu FocuSpace và hình ba không gian, để quyết định có vào thử không. | FR-PAGE-01, 04 | UC.12 |
| US-14 | Với tư cách là người dùng, tôi muốn xem thư viện đồ vật và khung cảnh, lọc theo phòng, để biết có gì trước khi bày phòng. | FR-LIB-01→06 | UC.07 |
| US-15 | Với tư cách là người dùng đã đăng nhập, tôi muốn xem số phút tập trung và số Pomodoro hoàn thành theo ngày, để theo dõi tiến bộ. | FR-STAT-01→06 | UC.10 |
| US-16 | Với tư cách là người dùng, tôi muốn có trang Giới thiệu & Liên hệ, để biết nhóm phát triển và cách gửi góp ý. | FR-PAGE-05 | UC.12 |
| US-17 | Với tư cách là thành viên, tôi muốn đổi tên hiển thị, đăng xuất hoặc xóa tài khoản cùng dữ liệu, để tự quản lý thông tin của mình. | FR-ACC-07, 08 | UC.11 |
| US-18 | Với tư cách là người dùng, tôi muốn tự vẽ nhân vật của mình và đưa vào căn phòng, để căn phòng mang dấu ấn riêng. | FR-PAGE-09 | UC.12 |
| US-19 | Với tư cách là thành viên, tôi muốn đổi coin có được từ các phiên Focus lấy đồ vật đang khóa, để có thêm động lực học đều. | FR-SHOP-01→05 | UC.13 |

## 3.3 Mô hình use case

Hệ thống có hai tác nhân. **Khách** là người dùng chưa đăng nhập, dùng đầy đủ căn phòng ở chế độ local-first và được định danh bằng `clientId` ẩn danh. **Thành viên** là Khách đã đăng nhập bằng email/mật khẩu; quan hệ tổng quát hóa cho Thành viên kế thừa mọi use case của Khách, cộng thêm đồng bộ phòng, thống kê học tập và quản lý tài khoản. Hai use case dùng chung: «include» Tự động lưu cục bộ (UC.02, UC.03, UC.04) và «include» Ghi nhận số liệu sử dụng (UC.05, UC.06).

![Hình 1](images/diagrams/uc-tong-quat.png)

*Hình 1 — Biểu đồ use case tổng quát (nguồn: FocuSpace_Diagrams.drawio, trang UC-TQ)*

| **Mã** | **Tên use case** | **Tác nhân** | **User story** | **FR / BR** | **Ưu tiên** |
|---|---|---|---|---|---|
| UC.01 | Chuyển không gian | Khách, Thành viên | US-01, US-09 | FR-UI-01→06, FR-NAV-01→03, FR-STUDY-01, 08, FR-BED-01, 07, FR-OUT-01, 04, FR-PAGE-03; BR-02 | High |
| UC.02 | Tùy biến môi trường phòng | Khách, Thành viên | US-02, US-04, US-09 | FR-STUDY-02→05, FR-BED-02→05, FR-OUT-02, 03, FR-ITEM-07, FR-SAVE-01, 03 | High |
| UC.03 | Điều chỉnh âm thanh | Khách, Thành viên | US-03, US-04, US-10 | FR-AUD-01→08; BR-07 | High |
| UC.04 | Sắp xếp đồ vật | Khách, Thành viên | US-03, US-05 | FR-ITEM-01→06, 08, FR-STUDY-06, 07, FR-BED-06; BR-03, BR-04, BR-05, BR-06 | High |
| UC.05 | Sử dụng bộ đếm Pomodoro | Khách, Thành viên | US-07 | FR-TIME-01, 02, FR-SAVE-04, FR-TEL-01→03; BR-01 | High |
| UC.06 | Hẹn giờ ngủ | Khách, Thành viên | US-08 | FR-TIME-03, FR-SAVE-04, FR-TEL-01, 03; BR-02 | High |
| UC.07 | Xem Thư viện đồ vật & khung cảnh | Khách, Thành viên | US-14 | FR-LIB-01→06; BR-12 | High |
| UC.08 | Đăng ký / Đăng nhập | Khách | US-11, US-12 | FR-ACC-01, 02; BR-08, BR-09 | High |
| UC.09 | Đồng bộ phòng giữa các thiết bị | Thành viên | US-06, US-11 | FR-SAVE-01, 02, FR-ACC-03→05; BR-06, BR-10 | High |
| UC.10 | Xem Thống kê học tập | Thành viên | US-15 | FR-STAT-01→06; BR-11 | High |
| UC.11 | Quản lý tài khoản | Thành viên | US-17 | FR-ACC-07, 08; BR-11, BR-13 | Medium |
| UC.12 | Xem Trang chủ và Giới thiệu & Liên hệ | Khách, Thành viên | US-13, US-16 | FR-PAGE-01→09, FR-OBS-01→04 | High |
| UC.13 | Tích coin và mua đồ vật | Thành viên (Khách chỉ xem giá) | US-19 | FR-SHOP-01→05; BR-14→16 | Medium |

Mã FR theo bảng mã yêu cầu chức năng ở cuối mục 5.1 (85 mã, 15 nhóm). Đặc tả chi tiết, biểu đồ Activity và Sequence của từng use case: xem *Chương 1 – Phân tích hệ thống*.

# 4. Chỉ số thành công (Success Metrics / KPIs)

## 4.1 North Star Metric

**Thời lượng phiên làm việc sâu (Deep Work) trung bình ≥ 50 phút.** Chỉ số này phản ánh trực tiếp mục tiêu “vào phòng là học được ngay và ở lại học lâu”, và chịu tác động của mọi tính năng cốt lõi: không gian dựng sẵn, âm thanh dịu, Pomodoro.

## 4.2 Chỉ số hỗ trợ (Supporting Metrics)

| **Chỉ số**                                                 | **Mục tiêu**              | **Nguồn dữ liệu**                       |
|------------------------------------------------------------|---------------------------|-----------------------------------------|
| Thời gian thiết lập phòng mặc định (tới thao tác đầu tiên) | \< 15 giây                | usage_sessions.setup_ms                 |
| Độ trễ phản hồi âm thanh không gian khi kéo                | \< 30 ms                  | Kiểm thử hiệu năng                      |
| Tỷ lệ hoàn thành phiên Pomodoro                            | ≥ 70%                     | pomodoro_sessions.outcome               |
| Tương tác đồ vật mỗi phiên (tính cả mixer, đổi khung cảnh) | 2 – 3                     | usage_sessions.interaction_count        |
| Retention D7 / D30                                         | ≥ 32% / ≥ 20%             | usage_sessions theo client_id / user_id |
| Tỷ lệ lỗi Audio Context                                    | \< 0,05% phiên            | client_errors                           |
| Tỷ lệ phiên ngủ hẹn giờ chạy đến hết                       | Chưa đặt ngưỡng (Q-05)    | usage_sessions.sleep_timer\_\*          |
| Tỷ lệ phiên có ghé Sân vườn                                | Chưa đặt ngưỡng (Q-05)    | usage_sessions.visited_out              |
| Tỷ lệ rơi rụng: phiên \< 5 phút                            | Theo dõi, chưa đặt ngưỡng | usage_sessions                          |
| Điểm Google Lighthouse (Performance, Accessibility, Best Practices, SEO) | ≥ 90 mỗi nhóm, ở mọi trang | Báo cáo Lighthouse (docs/lighthouse/) |
| Lượt xem trang; tỷ lệ đi từ Trang chủ vào Căn phòng | Theo dõi, chưa đặt ngưỡng | Google Analytics 4 |
| Lỗi JavaScript và lỗi API chưa xử lý | Không còn lỗi mới chưa xử lý khi nộp bài | Sentry |

# 5. Yêu cầu tính năng chi tiết (Functional Requirements)

Mức ưu tiên: **P0** bắt buộc trong bản nộp, **P1** nên có, **P2** sau đồ án. Toạ độ dùng hệ logic 320×180 điểm ảnh. Mã từng yêu cầu (FR-xx-NN) ở bảng cuối mục 5.1.

## 5.1 Mô tả tính năng (Feature Breakdown)

### Tính năng A — Giao diện chung và chuyển không gian (FR-UI, FR-NAV) · P0

**Use case liên quan:** UC.01 – Chuyển không gian

**Logic hoạt động**

- Bố cục ba hàng: thanh đầu trang · thanh công cụ · sân khấu phòng 16:9 phóng nguyên tỷ lệ 320×180; không có dòng mẹo hay chân trang.

- Thanh đầu trang: header dùng chung với các trang khác (logo, 6 liên kết trang trên một hàng từ 768 px (v6.1), nút ☰ dưới 768 px), Pomodoro mini (Phòng học, Sân vườn; bấm số giờ mở bảng Nhịp học), Hẹn giờ ngủ cùng kiểu Pomodoro mini: bấm số giờ mở bảng Tắt / 15 / 30 / 60 phút, chọn xong bấm Bắt đầu / Tạm dừng (Phòng ngủ, thay chỗ Pomodoro mini). Không còn chip âm thanh và chip lưu (v5.5).

- Thanh công cụ: Đồ vật phát âm thanh, Đồ vật trang trí, Bảng âm lượng, Khung cảnh. Sân vườn chỉ có Bảng âm lượng và Khung cảnh; trong nhà ẩn Khung cảnh. Cạnh thanh công cụ có hai dòng: “Phòng: <tên phòng>” và “Đang có: N nguồn âm thanh”, không có biểu tượng (v5.17: tên phòng chuyển từ thanh đầu trang xuống đây); dòng số nguồn âm cập nhật mỗi 0,7 giây. Trên thiết bị không có chuột (điện thoại, kể cả khi trang tự xoay ngang; tablet), mỗi nút có nhãn chữ 12 px ngay dưới biểu tượng: “Âm thanh”, “Trang trí”, “Âm lượng”, “Khung cảnh”; máy có chuột giữ như prototype, tên nút hiện bằng tooltip khi rê chuột hoặc Tab (v5.21, theo góp ý nhận được #11, #17).

- Điều hướng: Phòng học — mũi tên trái “Ra sân vườn”, mũi tên phải “Sang phòng ngủ”; Phòng ngủ — mũi tên trái “Về phòng học”; Sân vườn — bấm cửa chính ngôi nhà “Vào phòng học”.

- Chuyển phòng: đóng popover/khay, hủy Hẹn giờ ngủ, mờ màn hình 0,3 giây, âm nền cross-fade 0,3 giây; ghi nhớ phòng đang ở.

- Tone màu theo phòng: Phòng học nâu gỗ, Phòng ngủ tím than, Sân vườn xanh rêu.

**Luồng chính (Happy path)**

1.  Người dùng mở trang, thấy Phòng học (hoặc phòng đã ở lần trước).

2.  Bấm mũi tên phải, màn hình mờ 0,3 giây, Phòng ngủ hiện ra với âm nền của Phòng ngủ.

3.  Bấm mũi tên trái về Phòng học, rồi mũi tên trái lần nữa ra Sân vườn.

4.  Ở Sân vườn bấm cửa nhà để vào lại Phòng học.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Bấm liên tục khi đang chuyển: lệnh mới bị bỏ qua cho tới khi chuyển xong.

- Đang hẹn giờ ngủ mà rời Phòng ngủ: hẹn giờ bị hủy.

- Màn hình \< 720 px: sân khấu chiếm hết chiều rộng, mũi tên thu nhỏ 40–44 px, khay rộng toàn màn hình trừ lề 16 px.

- Escape đóng popover và khay đang mở.

![Hình 2](images/prd-hinh-1.png)

*Hình 2 — Phòng học: thanh đầu trang, thanh công cụ và hai mũi tên chuyển phòng*

### Tính năng B — Phòng học (FR-STUDY) · P0

**Use case liên quan:** UC.02 – Tùy biến môi trường phòng

**Logic hoạt động**

- Cảnh tĩnh: tường gỗ, bàn hộp (mặt bàn x 92–228, y 115), nhân vật ngồi học có nhịp chớp mắt/lật sách, tranh 52×40, giá để đồ 3 tầng lệch. Điểm nghe tại nhân vật (160, 100).

- Cửa sổ lớn: 4 thời tiết Thoáng đãng, Mưa rơi, Sấm giông, Hoàng hôn; rèm Mở / Che một phần / Che kín; công tắc và âm lượng âm ngoài trời.

- Lò sưởi: bật/tắt lửa và tiếng củi (tắt lửa thì chỉ còn củi, không còn than đỏ nhấp nháy), âm lượng, vị trí Bên trái/Bên phải; mặt trên lò là bề mặt đặt đồ; lò ở bên trái thì tranh tự dời sang x 58.

- Thảm dưới bàn: 4 họa tiết Đỏ rượu (mặc định), Xanh rêu, Xanh lam, Kem len.

- Tai nghe trên tai nhân vật: bật/tắt, âm lượng, 3 bài Lo-fi có tên (Chiều mưa, Cà phê sáng, Đêm thư viện), mỗi bài khoảng 1,5 phút gồm mở đầu – A – B – A – nghỉ trống – B – (A – B) – kết (v6.14; trước: ~1 phút, mở đầu – A – B – A – kết); dùng chung với Sân vườn, phát thẳng vào tai, không có tiếng rè.

- Đèn bàn, ly cà phê chỉ trượt dọc mặt bàn, không xóa được. Khay Âm thanh: Tivi cũ, Mèo ngủ, Đồng hồ Pomodoro.

- Mặc định lần đầu: Mưa rơi, rèm mở, âm cửa sổ 60%, lò sưởi bên phải đang cháy 50%, thảm Đỏ rượu, đèn bàn bật, ly cà phê, chậu cây lớn ở (296, 125), giá trống, tai nghe tắt.

**Luồng chính (Happy path)**

1.  Bấm cửa sổ → chọn Sấm giông → tiếng mưa lớn và sấm, có chớp.

2.  Bấm lò sưởi → chọn Bên trái → lò và đồ trên mặt lò chuyển sang trái, tranh dời sang phải.

3.  Bấm tai nghe → bật nhạc bài 2 → nốt nhạc bay lên trên đầu nhân vật.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Rèm Che kín: ánh sáng ngoài trời gần như tắt nhưng âm thanh vẫn theo công tắc riêng.

- Người dùng cố xóa đèn bàn hoặc ly cà phê: không có nút xóa; thả lên thanh công cụ cũng không xóa.

### Tính năng C — Phòng ngủ (FR-BED) · P0

**Use case liên quan:** UC.02 – Tùy biến môi trường phòng

**Logic hoạt động**

- Cảnh tĩnh: giường và tủ đầu giường bên phải, giá treo tường 3 tầng bên trái, cửa sổ giữa tường, dây đèn nhấp nháy, người ngủ có nhịp thở. Điểm nghe tại gối (286, 92).

- Cửa sổ: Đêm sao (tiếng dế), Mưa đêm (mưa êm trên mái), Tuyết rơi (tuyết rơi lặng, gió khẽ ngoài hiên); rèm 3 mức; công tắc và âm lượng.

- Đèn ngủ bật/tắt; tắt thì phòng tối hẳn, chỉ còn ánh trăng.

- Đồng hồ treo tường gỗ tròn 25×25: kim quay thuận chiều; bật/tắt tiếng tích tắc (mặc định tắt, mỗi giây một tiếng "tách" nhỏ) và âm lượng; popover có Hẹn giờ ngủ (các mức có sẵn, không có nút chỉnh). Không có Pomodoro.

- Thảm dưới giường: Tím sao, Xanh đêm, Hồng nhạt, Kem len.

- Chỗ đặt đồ: 3 tầng giá, ngăn trên tủ đầu giường, mặt tủ, mặt chăn. Khay Âm thanh: Radio, Máy xông tinh dầu, Đĩa than, Hộp nhạc, Quạt bàn, Mèo ngủ, Đồng hồ Pomodoro.

- Mặc định lần đầu: Đêm sao, đèn ngủ bật, Radio trong ngăn tủ (tắt), máy xông trên mặt tủ (bật), mèo nằm sàn dưới cửa sổ (bật 50%) (v6.9).

**Luồng chính (Happy path)**

1.  Vào Phòng ngủ → đặt Hẹn giờ ngủ 30 phút.

2.  Kéo Đĩa than lên giá treo tường → tự khớp vào tầng giá → bấm đĩa chọn bài Lofi Sleep 2.

3.  Tắt đèn ngủ → phòng tối, chỉ còn ánh trăng qua cửa sổ.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Đồ cao hơn 28 px không khớp lên giá, đứng trên sàn.

- Ngăn tủ đầu giường có độ hút ±9 px (nhỏ hơn giá 13 px) để không hút nhầm đồ đặt trên mặt tủ.

![Hình 3](images/prd-hinh-2.png)

*Hình 3 — Phòng ngủ: Hẹn giờ ngủ trên thanh đầu trang, giá treo tường, tủ đầu giường*

### Tính năng D — Sân vườn (FR-OUT) · P0

**Use case liên quan:** UC.02 – Tùy biến môi trường phòng; UC.01 – Chuyển không gian (vào/ra Sân vườn)

**Logic hoạt động**

- Cảnh: người ngồi xích đu đọc sách dưới cây lớn, nhà gỗ bên phải có cửa sổ nhìn vào Phòng học và Phòng ngủ, ống khói có khói. Riêng Bãi biển: người ngồi ghế sọc đọc sách thay cho xích đu. Lá rơi ở Thành phố, Khu rừng, Đồi ven biển; Núi băng có tuyết rơi; Khu rừng có táo chín trên tán cây. Không có đồ vật kéo thả, không có Hẹn giờ ngủ. Điểm nghe (160, 100).

- 5 khung cảnh, mỗi cảnh một âm nền lặp riêng: Thành phố (buổi tối, xe cộ lofi chill êm dịu; 30–50 giây có một tiếng còi xe rất nhỏ ở xa, trung bình 40 giây; v5.13 bỏ tiếng người nói chuyện), Khu rừng (gió xào xạc lá, chim hót — mặc định), Bãi biển (bình minh, sóng vỗ bờ, hải âu), Núi băng (hồ núi, suối băng róc rách êm, gió xa, tuyết rơi), Đồi ven biển (biển xa, mây trôi, gió nhẹ).

- Icon Khung cảnh mở lưới ảnh xem trước 16:9 kèm tên và mô tả âm; bấm là đổi ngay. Công tắc và âm lượng âm khung cảnh dùng chung cho mọi cảnh.

- Tai nghe dùng chung trạng thái với Phòng học; Pomodoro mini dùng chung bộ đếm.

**Luồng chính (Happy path)**

1.  Từ Phòng học bấm mũi tên trái → Sân vườn với cảnh Khu rừng.

2.  Bấm icon Khung cảnh → chọn Bãi biển → hình và âm sóng biển đổi ngay.

3.  Bấm tai nghe của người ngồi xích đu → nhạc Lo-fi tiếp tục như ở Phòng học.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Âm cảnh chưa dựng xong (v6.16: chỉ dựng cảnh đang chọn, ở luồng phụ; trước: dựng sẵn cả 5 cảnh sau cú nhấp đầu tiên): cảnh vẫn đổi hình ngay, âm cảnh cũ phát tiếp tới khi âm mới dựng xong (0,3–1,3 giây) rồi chuyển, không giật.

- Đổi cảnh liên tục: âm cũ cross-fade ra, không chồng nhiều lớp.

![Hình 4](images/prd-hinh-3.png)

*Hình 4 — Sân vườn: khay Khung cảnh với 5 ảnh xem trước*

### Tính năng E — Hệ thống đồ vật kéo thả (FR-ITEM) · P0/P1

**Use case liên quan:** UC.04 – Sắp xếp đồ vật

**Logic hoạt động**

- Danh mục: Tivi cũ 26×26, Mèo ngủ 24×13, Đồng hồ Pomodoro 24×12, Radio 20×12, Máy xông 14×16, Đĩa than 26×16, Hộp nhạc 14×16, Quạt bàn 18×22 (phát âm); Chậu cây lớn 24×50, Giường mèo 30×10 (chỉ Phòng ngủ), Chậu cây, Xương rồng, Chồng sách, Khung ảnh, Nến (trang trí); Đèn bàn, Ly cà phê (cố định trên bàn).

- Thêm: kéo thẻ từ khay thả vào phòng; bấm thẻ hoặc focus thẻ rồi Enter/Space thì đồ được đặt xuống sàn ở vị trí ngang ngẫu nhiên. Xóa: thả lên thanh công cụ (“Thả để xóa”), nút “Xóa khỏi phòng”, hoặc phím Delete/Backspace.

- Phím mũi tên dịch 2 đơn vị (Shift: 8); thứ tự hiển thị theo toạ độ Y.

- Popover đồ phát âm: công tắc, âm lượng, chọn bài (Radio, Đĩa than), thanh Trái/Phải (chỉ có chữ Trái, Phải ở hai đầu và chấm vị trí), nút Xóa (v5.17 bỏ chữ "Trái 83%" ở giữa thanh và dòng "Suy giảm theo khoảng cách … · cách điểm nghe … px"). Đồng hồ Pomodoro có thêm bảng Pomodoro. Khung ảnh có “Đổi bức tranh khác” (10 tranh pixel tự vẽ).

- Giường mèo: mèo kéo lại gần thì tự nằm vào; kéo giường thì mèo đi theo (P1).

**Luồng chính (Happy path)**

1.  Mở khay Âm thanh → kéo Tivi cũ vào góc trái phòng.

2.  Thanh Trái/Phải trong popover cho thấy âm lệch trái; tai trái nghe rõ hơn.

3.  Kéo Tivi lên tầng giá → tự khớp, trượt dọc tầng; kéo xuống sàn → gỡ khớp.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Thả đồ ra ngoài phòng: đồ bị giữ trong khung phòng.

- Chậu cây lớn không lên được bàn/giá và không đứng đè sau bàn.

- Hai đồ trên cùng tầng giá có thể chồng nhau (Q-01).

- Phòng đã có 25 đồ vật (BR-06): không thêm, chỉ hiện thông báo **“Phòng đã đầy — hãy xóa bớt đồ để thêm mới”** (Q-16).

![Hình 5](images/prd-hinh-4.png)

*Hình 5 — Khay Đồ vật phát âm thanh mở xuống dưới thanh công cụ*

### Tính năng F — Âm thanh không gian & Bảng âm lượng (FR-AUD) · P0

**Use case liên quan:** UC.03 – Điều chỉnh âm thanh

**Logic hoạt động**

- Mỗi nguồn âm có chuỗi: nguồn lặp liền mạch (âm nền gồm vài vòng lặp độ dài lệch nhau cộng tiếng lẻ phát ngẫu nhiên, v6.11) → (lọc highpass 120 Hz, chỉ âm ngoài cửa sổ và tivi) → âm lượng người dùng → suy giảm khoảng cách → cân bằng trái/phải → chuyển phòng → hẹn giờ ngủ → Master.

- **Âm thật (v6.12):** mưa, sấm, lửa, chim, sóng biển, gió dựng bằng code theo cách âm sinh ra ngoài đời (giọt chạm bề mặt, sóng xung kích của tia sét, thớ gỗ nứt, âm tiết chim, con sóng đổ, cơn gió) và chỉnh cho khớp số đo bản ghi thật (Wikimedia Commons, chỉ đo, không chép vào repo): trọng tâm phổ, số tiếng nổi mỗi giây, độ lên xuống theo cơn, tương quan hai tai. Không dùng file âm thanh. Unit test kiểm tra số đo nằm trong khoảng của bản ghi thật, độ to lệch ≤ 1,5 dB so với trước, không lặp lộ, chỗ nối liền.
- **Chuông, hộp nhạc (v6.13):** chuông báo hết giai đoạn Pomodoro là chuông xoay nhỏ (singing bowl) gõ hai tiếng, có tiếng rung rinh; hộp nhạc là lược thép gảy bởi trống quay: mỗi nốt có tiếng "tíc", nốt cao tắt nhanh hơn, nhịp hơi lệch như hộp thật; bài dài 36 giây mới lặp lại. Cùng cách làm và cách kiểm tra như v6.12.
- **Nhạc Lo-fi (v6.14):** 6 bài (3 tai nghe / radio, 3 đĩa than) giữ tên, nhịp, vòng hợp âm, tiếng giai điệu, kiểu trống; dựng lại theo số đo 8 bài lo-fi thật (Purrple Cat, CC BY 4.0, chỉ đo): nhạc cụ có họa âm như đàn thật, nhịp swing và lệch tay người, tiếng băng từ (chao cao độ, bão hoà, xì nhẹ) hoặc đĩa than (rè, vết bụi lặp mỗi vòng quay). Mỗi bài ~1,5 phút. Unit test kiểm tra nhạc cụ, bố cục, swing, dẫn bè, giai điệu theo khoảng số đo bài thật.

- **Âm nền (v5.5):** nguồn phát nhạc và âm liên tục không tính khoảng cách, không lệch tai: radio, đĩa than, hộp nhạc, tiếng tích tắc (Đồng hồ Pomodoro, đồng hồ treo tường), âm ngoài cửa sổ (Phòng học, Phòng ngủ) và lò sưởi. Các nguồn này có Gdist = 0,8 cố định và Pan = 0 ở mọi vị trí; popover ghi "Âm nền · nghe đều hai tai" thay cho thanh Trái/Phải. Các nguồn còn lại (Tivi, mèo, máy xông, quạt) vẫn theo công thức dưới đây.

- Tiếng rè rãnh đĩa chỉ có ở đĩa than; tai nghe và radio phát nhạc sạch. Rù rù của mèo bằng 1/15 mức gốc, tức 1/5 mức v5.11 (v5.12 hạ còn 1/10, v5.13 tăng lại gấp đôi); tiếng máy xông tinh dầu bằng 1/10 mức v5.11; mọi âm của khung cảnh Sân vườn bằng 50% mức cũ.

- Công thức: d = √((x−Lx)² + (y−Ly)²); Gdist = max(0,15; 1 − d/Dmax), Dmax = √(320² + 180²); Pan = clamp((x−Lx) / max(40; x\<Lx ? Lx : 320−Lx); −1; 1).

- Mọi thay đổi bật/tắt, âm lượng chuyển mượt 0,2 giây (Master 0,1 giây), không có tiếng nổ.

- Bảng âm lượng: hàng đầu “Âm lượng tổng” mặc định 80%; bên dưới là mọi nguồn âm của phòng hiện tại, mỗi hàng có công tắc và thanh trượt.

- Tiếng mèo (v5.18): rù rù theo lượt — bật mèo hoặc vào phòng thì rù rù ngay một lượt 10–15 giây, rồi im 3–5 phút, lặp lại (mỗi con một lịch riêng; đầu và cuối lượt to/nhỏ dần 2 giây). Tiếng rù rù (v5.19, chọn sau khi nghe thử, đối chiếu một bản ghi mèo thật): khoảng 24 nhịp rung mỗi giây (hít vào 25,5), khoảng cách và độ to mỗi nhịp lệch ngẫu nhiên như mèo thật; mỗi nhịp là một đợt rung mềm gồm vài âm trầm 110–460 Hz đổi cao độ ngẫu nhiên, vào nhanh rồi ra mềm, bên trong có rung con khoảng 60 lần/giây tạo tiếng "br"; không có tiếng hơi hay nhiễu; nhịp thở 3,6 giây (hít vào 40% nhỏ hơn, thở ra 60%), trũng nhẹ lúc đổi chiều hơi thở; không nhấp nhô to nhỏ theo nhịp như nguồn khác.

- Tiếng máy xông tinh dầu (v5.12): như máy siêu âm thật, rất êm; chỉ có tiếng ùng ục khẽ, không có tiếng xì hơi sương (v5.13) (trung bình khoảng 2 lần/giây, cách nhau không đều, đôi khi 2–3 bọt liền nhau, bọt trầm 200–600 Hz). Bấm vào mèo: mèo mở mắt, kêu “meo” một tiếng kèm chữ “Meow!”, rồi ngủ tiếp và rù rù trở lại.

- Âm thanh tổng hợp bằng code; AudioContext chỉ bật sau cú nhấp/phím đầu tiên, và mọi âm thanh (kể cả nhạc Lo-fi) cũng chỉ dựng từ lúc đó, mỗi nguồn một tác vụ riêng (v5.5, tối ưu Lighthouse: Tuấn Hưng, H12).

**Luồng chính (Happy path)**

1.  Người dùng nhấp lần đầu vào phòng → AudioContext chạy, âm thanh bắt đầu phát.

2.  Mở Bảng âm lượng → kéo Master xuống 50% → mọi âm nhỏ lại ở cả ba không gian.

3.  Tắt riêng tiếng lò sưởi ngay trong mixer.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Trình duyệt chặn tự phát âm: chưa có âm cho tới cú nhấp đầu, không báo lỗi.

- Không tạo được AudioContext (trình duyệt cũ): app vẫn chạy phần hình, ghi lỗi vào telemetry.

- Đồ ở góc xa nhất vẫn nghe được (gain ≥ 0,15).

![Hình 6](images/prd-hinh-5.png)

*Hình 6 — Bảng âm lượng với hàng Master ở đầu*

### Tính năng G — Pomodoro và Hẹn giờ ngủ (FR-TIME) · P0

**Use case liên quan:** UC.05 – Sử dụng bộ đếm Pomodoro; UC.06 – Hẹn giờ ngủ

**Logic hoạt động**

- Một bộ đếm Pomodoro theo vòng, dùng chung ở Phòng học và Sân vườn: Focus → nghỉ ngắn, lặp lại; đủ số phiên của nhịp thì nghỉ dài rồi bắt đầu vòng mới. Hết mỗi giai đoạn: chuông nhẹ, chuyển giai đoạn kế tiếp và dừng chờ bấm Bắt đầu.

- **Nhịp học (v5.7):** bấm số giờ ở Pomodoro mini mở bảng Nhịp học (điện thoại: bảng trượt từ dưới lên) với 4 lựa chọn: Cổ điển 25 / 5 phút, nghỉ dài 15 sau 4 phiên (mặc định); Sâu 50 / 10, nghỉ dài 30 sau 2 phiên; Nhẹ 15 / 3, nghỉ dài 10 sau 4 phiên; Tùy chỉnh (tự đặt Focus, nghỉ ngắn, nghỉ dài trong 1–120 phút, nghỉ dài sau 4 phiên). Đang dừng thì áp dụng ngay; đang chạy thì phiên hiện tại giữ nguyên, nhịp mới áp dụng từ phiên sau. Bảng có thanh tiến trình của vòng, nút "Bỏ qua lượt nghỉ" (khi đang nghỉ) và "Đặt lại vòng". Nhịp đã chọn lưu trên trình duyệt (khóa `focuspace.pomo.v1`). Không còn nút ▲▼ chỉnh từng phút.

- **Header:** Pomodoro mini hiện giai đoạn (Focus / Nghỉ ngắn / Nghỉ dài), chấm tiến độ trong vòng, số giờ và nút Bắt đầu / Tạm dừng. Vào Phòng ngủ thì Pomodoro tự tạm dừng (giữ số giờ còn lại) và ô Hẹn giờ ngủ thế chỗ; quay lại Phòng học hoặc Sân vườn bấm Bắt đầu để chạy tiếp.

- **Tiếng tích tắc (v5.5):** Đồng hồ Pomodoro chỉ kêu khi bộ đếm đang chạy, mỗi lần số giây giảm một tiếng "tách" nhỏ (khoảng 1,1 kHz); tạm dừng là im. Đồng hồ mới đặt vào phòng mặc định tắt tiếng.

- Hiển thị ở Pomodoro mini (Phòng học, Sân vườn) và popover Đồng hồ Pomodoro (đồ vật; chỉ có Bắt đầu / Tạm dừng và Đặt lại vòng). Màn hình đồng hồ xanh lá khi Focus, xanh dương khi Nghỉ, dấu hai chấm nhấp nháy khi chạy.

- Hẹn giờ ngủ (chỉ Phòng ngủ): ô trên header cùng kiểu Pomodoro mini (nhãn, số giờ, nút Bắt đầu / Tạm dừng); bấm số giờ mở bảng chọn Tắt / 15 / 30 / 60 phút, chọn xong hiện số phút và chờ bấm Bắt đầu; tạm dừng trong 2 phút cuối thì âm thanh trở lại mức bình thường; chọn Tắt để huỷ; popover đồng hồ treo tường có cùng các lựa chọn; không có nút chỉnh từng phút; 2 phút cuối âm tổng giảm dần về 0; hết giờ hiện “Hết giờ ngủ · chạm để bật lại âm thanh” ngay trong ô Hẹn giờ ngủ.

**Luồng chính (Happy path)**

1.  Bấm Bắt đầu ở Pomodoro mini trong Phòng học.

2.  Ra Sân vườn: Pomodoro mini vẫn đếm cùng thời gian.

3.  Hết 25 phút: chuông nhẹ, chuyển sang Nghỉ ngắn 5 phút; sau phiên Focus thứ 4 là Nghỉ dài 15 phút.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Tab bị ẩn: bộ đếm tính theo thời điểm kết thúc nên không bị trôi.

- Tải lại trang: bộ đếm Pomodoro và Hẹn giờ ngủ không được giữ, nhịp học đã chọn vẫn giữ (FR-SAVE-04); phiên Pomodoro đang chạy được ghi kết quả `abandoned`.

- Kết quả phiên Pomodoro: `completed` khi hết giờ; `reset` khi bấm Đặt lại; `abandoned` khi phiên đang chạy mà người dùng tải lại hoặc đóng tab — ghi vào lô gửi ngay lúc rời trang bằng `fetch keepalive`. Bấm "Bỏ qua lượt nghỉ" khi lượt nghỉ đang mở ghi `reset`.

### Tính năng H — Lưu trữ, tài khoản và đồng bộ (FR-SAVE, FR-ACC) · P0/P1

**Use case liên quan:** UC.08 – Đăng ký / Đăng nhập; UC.09 – Đồng bộ phòng giữa các thiết bị; UC.11 – Quản lý tài khoản

**Logic hoạt động**

- Mọi thay đổi tự lưu vào LocalStorage sau 250 ms (v5.5: bỏ chip lưu ở header; lưu bị chặn thì ghi cảnh báo ở console).

- Tải dữ liệu cũ không lỗi, không mất đồ: đồ trong “ngăn” kiểu cũ thành đồ vật đứng đúng chỗ trên giá; thêm lại đèn/ly nếu thiếu; giá trị lạ về mặc định.

- Chế độ khách dùng đầy đủ không cần đăng nhập. Tài khoản email + mật khẩu (≥ 8 ký tự) và tên hiển thị.

- Khi đăng nhập: tải phòng khi mở app, đẩy lên sau mỗi thay đổi (2 giây) và khi đóng tab.

- Lần đầu đăng nhập trên máy có dữ liệu khách: tài khoản chưa có phòng thì tải phòng của máy lên; cả hai đều có thì hỏi “Giữ phòng trên máy này” hoặc “Dùng phòng đã lưu trên tài khoản”.

- Hai thiết bị cùng sửa: bản gửi sau mang số phiên bản; nếu cloud mới hơn thì tải bản cloud và báo “Phòng đã được cập nhật từ thiết bị khác” (P1). Mỗi lần ghi tăng revision thêm 1; server trả 409 REVISION_CONFLICT kèm bản hiện có khi baseRevision cũ (UC.09 – extend Xử lý xung đột phiên bản). Xóa tài khoản (P1). Quên mật khẩu (P2).

- Trang Tài khoản (/account): form Đăng nhập / Đăng ký kiểm tra dữ liệu ngay khi nhập (email hợp lệ, mật khẩu ≥ 8 ký tự, tên hiển thị 1–40 ký tự) và hiện lỗi từ server cạnh ô nhập; khi đã đăng nhập hiện email, ngày tạo, đổi tên hiển thị, đăng xuất, xóa tài khoản (có hộp thoại xác nhận) ở cột Hồ sơ, bên cạnh là phần Thống kê học tập (Tính năng L, v6.19).

**Luồng chính (Happy path)**

1.  Linh dùng thử ở chế độ khách, sắp xếp phòng.

2.  Đăng ký tài khoản → phòng hiện tại được tải lên tài khoản.

3.  Mở máy khác, đăng nhập → thấy đúng căn phòng.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Mất mạng: vẫn dùng và lưu cục bộ, chip báo “Đang ngoại tuyến”; có mạng lại thì tự đồng bộ.

- Phiên đăng nhập hết hạn — ở Căn phòng: thử `POST /auth/refresh`; thất bại thì quay về chế độ khách, không xóa dữ liệu cục bộ (UC.09 ngoại lệ 3). Ở Thống kê và Tài khoản: chuyển về form đăng nhập ở trang Tài khoản (UC.10, UC.11 ngoại lệ 3).

- LocalStorage bị chặn (chế độ riêng tư): app vẫn chạy, báo không lưu được.

### Tính năng I — Đo lường KPI (FR-TEL) · P1

**Use case liên quan:** «include» Ghi nhận số liệu sử dụng (UC.05, UC.06)

**Logic hoạt động**

- Ghi phiên sử dụng: bắt đầu/kết thúc, thời gian tới thao tác đầu tiên, số lần tương tác, không gian đã ghé, phiên ngủ hẹn giờ chạy hết hay không.

- Ghi phiên Pomodoro (chế độ, thời lượng, hoàn thành / đặt lại / bỏ dở) và lỗi Audio Context. Kết quả theo quy tắc ở Tính năng G: `completed` (hết giờ), `reset` (bấm Đặt lại), `abandoned` (phiên đang chạy khi tải lại hoặc đóng tab; gửi trong lô lúc rời trang bằng `fetch keepalive`). Lô gửi lỗi được giữ trên trình duyệt để lần sau gửi lại; chỉ gửi theo chu kỳ khi có thay đổi.

- Gửi theo lô mỗi 60 giây hoặc khi ẩn tab; khách dùng id ẩn danh của trình duyệt.

**Luồng chính (Happy path)**

1.  Phiên kết thúc → lô cuối cùng gửi lên khi ẩn tab.

2.  Báo cáo KPI tính từ dữ liệu đã ghi.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Gửi lỗi: bỏ qua, không ảnh hưởng trải nghiệm.

- Gửi trùng lô: server bỏ trùng theo id.

### Tính năng J — Website nhiều trang và điều hướng (FR-PAGE) · P0

**Use case liên quan:** UC.12 – Xem Trang chủ và Giới thiệu & Liên hệ

**Logic hoạt động**

- 6 trang, mỗi trang có URL và tiêu đề trình duyệt riêng: Trang chủ (/), Căn phòng (/room), Thư viện (/library), Tài khoản (/account, kèm Thống kê), Giới thiệu & Liên hệ (/about), Xưởng vẽ (/studio, v6.1). /stats cũ chuyển về /account#thong-ke (v6.19).

- Header dùng chung cho mọi trang, kể cả Căn phòng (v5.5): logo (ô vuông amber + chữ FocuSpace) về Trang chủ; 4 liên kết Căn phòng, Thư viện, Tài khoản, Xưởng vẽ (v6.19) nằm một hàng từ 768 px, trang hiện tại gạch chân màu amber; dưới 768 px thu thành nút ☰ mở danh sách dọc. Header các trang thường dính ở đầu khi cuộn.

- Toàn site dùng một font Be Vietnam Pro (v5.5).

- Căn phòng giữ bố cục của prototype (Tính năng A), dùng header chung ở trên. Điện thoại dựng dọc (màn ≤ 720 px, màn cảm ứng): cả trang tự xoay 90° để Căn phòng luôn nằm ngang.

- Trang chủ: tên và câu giới thiệu sản phẩm, hình xem trước ba không gian vẽ bằng code, nút “Vào phòng”, mục “Tính năng chính” gồm ba điểm nổi bật (Phòng dựng sẵn, Âm thanh theo vị trí, Pomodoro và hẹn giờ ngủ), nút “Xem thư viện”. (v5.5: bỏ ô “Pixel art · Lo-fi · Semi-Sandbox” và hai nút “Bắt đầu học ngay”, “Tìm hiểu thêm” ở cuối trang.)

- Giới thiệu & Liên hệ (không có trên thanh điều hướng; mở từ liên kết "Liên hệ" ở chân trang mọi trang, v6.19): mục tiêu dự án, cách dùng nhanh, người phát triển v2 (Cao Lê Phúc Thịnh, phát triển một mình) và bảng thành viên phiên bản đầu (đồ án Nhóm 2) kèm phần đã làm, không ghi email từng thành viên; liên hệ qua email của người phát triển và liên kết repo GitHub (https://github.com/CaoLePhucThinh2203/FocuSpace-v2); mục Quyền riêng tư nói rõ GA4 và Sentry không nhận dữ liệu cá nhân (Q-14).

- Xưởng vẽ (v6.1, khác prototype: prototype không có trang này, đầu nhân vật vẽ bằng code): người dùng vẽ lại đầu nhân vật trong Căn phòng (tóc và mặt, 26×24 pixel từ v6.4, trước đó 22×20; không gồm tai nghe) theo từng pixel. Có 3 hình: mắt mở và chớp mắt (Phòng học, Sân vườn), ngủ (Phòng ngủ, xoay 90°); mỗi hình tối đa 8 khung, tối đa 16 màu. Công cụ: bút, tẩy, hút màu, hoàn tác, thêm màu, lớp mờ khung trước, xem trước 1× và 4× có hoạt hoạ. Bản đang vẽ tự lưu trong trình duyệt. Nút "Dùng cho phòng của tôi" lưu vào LocalStorage khoá `focuspace.character.v1` (không đồng bộ tài khoản, không qua API); mở Căn phòng là thấy nhân vật mới; tai nghe, áo, tay vẫn vẽ bằng code đè lên. "Về nhân vật mặc định" đưa về đầu cũ. "Chép code" chép code nhân vật (định dạng như `engine/data/characters/head.ts`) vào clipboard; ô "Nhập code nhân vật" + nút "Nhập code" đọc lại code dán vào (v6.4, thay cho xuất / nhập file .ts ở v6.1): trang chỉ đọc dữ liệu JSON trong code, không chạy code; code sai định dạng, sai kích thước, thiếu hình hoặc quá 16 màu bị từ chối kèm lý do. Đầu tự vẽ cỡ cũ 22×20 (lưu trong trình duyệt hoặc code cũ) tự được nới ra 26×24 (thêm 2 cột trong suốt mỗi bên, 4 hàng ở dưới), vị trí trong phòng không đổi. Đầu mặc định chuyển nguyên từ hình vẽ bằng code cũ thành dữ liệu pixel (`engine/data/characters/head.ts`), nhìn trong phòng không đổi.
- Xưởng vẽ theo từng phòng (v6.5, khác prototype; thay cho phần "đầu nhân vật 26×24" ở trên): người dùng vẽ 3 hình nhân vật, chọn ở ô "Hình nhân vật". (1) Phòng học 38×44, góc trên trái (141, 71): đầu, tai nghe, áo, tay, cuốn sách; vẽ sau bàn, đè lên mặt bàn (hàng cuối là mép bàn y 114). (2) Sân vườn 38×68, góc trên trái (141, 85): thêm quần, giày; một hình dùng chung cho xích đu (đung đưa theo xích đu) và ghế bãi biển. (3) Phòng ngủ 26×24: đầu ngủ, vẽ thẳng đứng, trong phòng xoay 90° quanh (288, 89). Phòng học, Sân vườn có trạng thái mắt mở và chớp mắt; Phòng ngủ có trạng thái ngủ. Mỗi trạng thái 1–8 khung (1 khung thì đứng yên, ticks ≥ 0 tuỳ ý); hình mặc định có 2 khung, mỗi khung 15 nhịp (1,5 giây) làm nhịp thở. Mỗi hình tối đa 48 màu (nhân vật nhiều chi tiết, khác giới hạn 16 màu của đồ vật). Trang sách lật và nốt nhạc tai nghe engine vẫn vẽ bằng code đè lên hình; tai nghe nay là một phần hình, người dùng tự vẽ. Nút "Đường mốc phòng" bật / tắt các khung nét đứt trên lưới vẽ (mặt bàn, sách, trang lật; ván xích đu, thanh ngang ghế bãi biển; gối, mép chăn), chỉ để căn hình, không có trong hình xuất ra; mốc Phòng ngủ đã xoay ngược −90° cho khớp hình vẽ thẳng đứng. Phòng ngủ vẫn vẽ đứng (dễ vẽ mặt); phần Xem trước có thêm khung "Như trong phòng" vẽ hình đã xoay 90° đúng như engine, kèm gối và mép chăn nét đứt. "Dùng cho phòng của tôi" lưu cả 3 hình vào khoá `focuspace.character.v2` (bỏ khoá v1, không chuyển đầu tự vẽ cũ vì chưa có người dùng). Code nhân vật chứa cả 3 hình (`export const character: CharacterSet = …`). Hình mặc định (`engine/data/characters/defaultCharacter.ts`) chụp đúng từng pixel từ hình vẽ bằng code cũ, nên Phòng học, Phòng ngủ, xích đu nhìn không đổi; khác trước: ghế bãi biển nay dùng chung trang phục xích đu (áo len, quần jean, giày thay cho áo thun cam, quần đùi, chân trần), chân không còn đung đưa ở xích đu và ghế bãi biển.
- Xưởng vẽ bố cục ba cột (v6.20, khác prototype; thay cho bố cục một cột dọc trước đó): dưới tiêu đề là thanh dính đầu trang khi cuộn, gồm 3 tab hình (Phòng học, Sân vườn, Phòng ngủ, kèm hình thu nhỏ; chấm màu báo hình có nháp, chấm đỏ là "nháp cũ"), dòng trạng thái ("Phòng đang dùng nhân vật mặc định / của bạn", "Có thay đổi chưa đưa vào phòng"), nút "Bỏ thay đổi", "Dùng cho phòng của tôi" và menu ⋯ ("Chép code nhân vật", "Nhập code nhân vật…" mở hộp thoại dán code, "Về nhân vật mặc định"). Cột trái: công cụ dạng biểu tượng pixel — Bút (B), Tẩy (E), Đổ màu (G, tô vùng cùng màu nối liền 4 hướng), Hút màu (I) | Vẽ đối xứng (M, mỗi nét tô thêm ô đối xứng qua trục dọc giữa hình, trục hiện trên lưới), Lớp mờ khung trước, Đường mốc phòng | Hoàn tác (Ctrl+Z), Làm lại (Ctrl+Y hoặc Ctrl+Shift+Z). Giữa: trạng thái (Mắt mở, Chớp mắt, Ngủ), phóng to / thu nhỏ / vừa khung; lưới vẽ tự vừa khung (ô 4–40 px); dưới lưới là dải khung hình thu nhỏ, nút thêm khung, menu chép khung trước / xoá khung / tốc độ. Cột phải: Bảng màu (màu đang chọn ô to, sửa mã màu ngay, ô màu không ghi chữ, đếm "x / 48 màu", thêm màu) và Xem trước (hình phóng to, cỡ thật, "Như trong phòng" với Phòng ngủ, nền thử, chạy / dừng); ô chọn độ dài thân trên giường nằm ở phần Xem trước, chỉ hiện khi vẽ Phòng ngủ. Dưới 1024 px các phần xếp dọc, công cụ thành thanh dính đáy màn hình; dưới 768 px dòng trạng thái ẩn, "Bỏ thay đổi" vào menu ⋯. Không đổi dữ liệu lưu, code nhân vật, khoá LocalStorage.

- Chân trang ở mọi trang trừ Căn phòng: tên dự án, môn học (CSB25022, VNUK), “Học kỳ 1, năm học 2026–2027”, liên kết GitHub.

- Chuyển trang không tải lại toàn bộ (định tuyến phía client); mở thẳng một URL vẫn ra đúng trang.

**Luồng chính (Happy path)**

1.  Người dùng mở Trang chủ, đọc giới thiệu, bấm “Vào phòng” → Căn phòng.

2.  Trong Căn phòng bấm logo → menu → Thư viện.

3.  Bấm "Liên hệ" ở chân trang để mở Giới thiệu & Liên hệ.

**Luồng ngoại lệ / lỗi (Edge cases)**

- URL không tồn tại: trang “Không tìm thấy” kèm liên kết về Trang chủ.

- Rời Căn phòng khi đang phát âm thanh: âm tắt dần 0,3 giây; phòng đã tự lưu; Pomodoro vẫn đếm khi chuyển trang trong cùng tab (BR-01).

- Mở Thống kê khi chưa đăng nhập: hiện lời mời đăng nhập và liên kết tới Tài khoản.

### Tính năng K — Trang Thư viện: đồ vật và khung cảnh (FR-LIB) · P0

**Use case liên quan:** UC.07 – Xem Thư viện đồ vật & khung cảnh

**Logic hoạt động**

- Dữ liệu lấy từ cơ sở dữ liệu qua GET /catalog/items và GET /catalog/scenes; bảng item_types và scenes do seeder nạp từ danh mục của prototype (BR-12).

- Hai thẻ: “Đồ vật” (18 loại) và “Khung cảnh” (5 cảnh).

- Thẻ đồ vật: hình pixel vẽ bằng code của engine, tên, mô tả âm thanh (nếu có), kích thước, phòng dùng được, nhóm (Phát âm thanh / Trang trí / Trên bàn).

- Bộ lọc theo phòng (Tất cả / Phòng học / Phòng ngủ) và theo nhóm; mỗi lần đổi bộ lọc gọi lại API với tham số tương ứng; URL giữ tham số lọc (ví dụ ?room=bed&group=sound) để chia sẻ được.

- Thẻ khung cảnh: hình xem trước vẽ bằng code, tên, mô tả âm nền.

**Luồng chính (Happy path)**

1.  Mở Thư viện → thấy đủ 18 đồ vật.

2.  Chọn Phòng ngủ và nhóm Phát âm thanh → còn 7 đồ: Radio, Máy xông tinh dầu, Đĩa than, Hộp nhạc, Quạt bàn, Mèo ngủ, Đồng hồ Pomodoro.

3.  Sang thẻ Khung cảnh → thấy 5 cảnh của Sân vườn.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Đang tải: hiện khung giữ chỗ thay cho thẻ.

- API lỗi hoặc mất mạng: thông báo “Không tải được thư viện” kèm nút Thử lại.

- Bộ lọc không có kết quả: “Không có đồ vật phù hợp”.

### Tính năng L — Thống kê học tập trong trang Tài khoản (FR-STAT) · P0

**Use case liên quan:** UC.10 – Xem Thống kê học tập

**Logic hoạt động**

- Nằm trong trang Tài khoản, cạnh cột Hồ sơ (từ v6.19; trước là trang /stats riêng, nay /stats chuyển về /account#thong-ke). Chỉ hiện khi đã đăng nhập, chỉ dữ liệu của chính người đó (BR-11), lấy qua GET /me/stats; chưa đăng nhập thì trang Tài khoản chỉ có form đăng nhập.

- Chọn khoảng thời gian: 7 ngày (mặc định), 30 ngày, Tất cả.

- 4 ô số liệu: tổng phút tập trung, số Pomodoro Focus hoàn thành, tỷ lệ hoàn thành Focus, số phiên sử dụng.

- Biểu đồ cột số phút tập trung theo ngày, vẽ bằng SVG, không thêm thư viện.

- Bảng 10 phiên Pomodoro gần nhất: thời điểm bắt đầu, chế độ, thời lượng dự kiến, kết quả.

- Số liệu lấy từ telemetry (Tính năng I); chỉ phiên gửi lên khi đã đăng nhập mới được tính cho tài khoản.

**Luồng chính (Happy path)**

1.  Linh đăng nhập, học hai phiên Focus trọn vẹn ở Căn phòng.

2.  Mở Tài khoản → phần Thống kê học tập thấy 50 phút tập trung, 2 Pomodoro hoàn thành.

3.  Chọn 30 ngày → biểu đồ và ô số liệu cập nhật theo khoảng mới.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Chưa có dữ liệu: “Chưa có phiên Pomodoro nào — vào phòng để bắt đầu” kèm nút Vào phòng.

- Telemetry gửi theo lô nên số liệu có thể trễ tới 60 giây; khi mở trang, client gửi ngay lô đang chờ rồi mới tải thống kê.

- Phiên đăng nhập hết hạn: chuyển về form đăng nhập ở trang Tài khoản (UC.10 ngoại lệ 3); ở Căn phòng thì xử lý như Tính năng H (thử `POST /auth/refresh`, thất bại thì về chế độ khách).

### Tính năng M — Theo dõi hành vi và ghi lỗi (FR-OBS) · P0

**Use case liên quan:** UC.12 – Xem Trang chủ và Giới thiệu & Liên hệ (page_view); UC.03 – Điều chỉnh âm thanh (lỗi audio)

**Logic hoạt động**

- Google Analytics 4 ghi lượt xem mỗi trang (kể cả chuyển trang phía client) và các sự kiện: room_switch, item_add, scene_change, pomodoro_start, pomodoro_complete, sleep_timer_set, sign_up, login.

- Không gửi email, tên hay nội dung phòng lên Google Analytics (BR-13); chỉ bật ở bản production khi có mã đo lường.

- Sentry bắt lỗi JavaScript chưa xử lý và lỗi gọi API ở frontend, lỗi 5xx ở backend; gắn phiên bản phát hành và môi trường; không gửi dữ liệu cá nhân.

- Telemetry KPI riêng (Tính năng I) giữ nguyên; Google Analytics và Sentry bổ sung chứ không thay thế.

**Luồng chính (Happy path)**

1.  Người dùng vào Trang chủ rồi Căn phòng → Google Analytics ghi 2 lượt xem trang.

2.  Bấm Bắt đầu Pomodoro → ghi sự kiện pomodoro_start.

3.  Xảy ra một lỗi JavaScript → Sentry nhận báo lỗi kèm trang và phiên bản.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Trình chặn quảng cáo chặn Google Analytics hoặc Sentry: app vẫn chạy bình thường, không báo lỗi.

- Không có mã đo lường hoặc DSN (máy dev): không tải script theo dõi.

### Tính năng N — Cửa hàng coin (FR-SHOP) · P1 (v6.24, khác prototype: prototype không có)

**Use case liên quan:** UC.13 – Tích coin và mua đồ vật

**Logic hoạt động**

- Xong một phiên Focus, trình duyệt gửi số liệu ngay; máy chủ cộng coin (BR-15) và Căn phòng báo “Xong phiên Focus, bạn được N coin”.

- 8 đồ vật có giá (BR-14). Trang Thư viện có thẻ Cửa hàng (/library?tab=shop): lưới 8 món trên nền trơn, mỗi thẻ có một dòng “Đã có”, hoặc giá kèm “Đủ coin” / “Thiếu N” (có vạch tiến độ ở mép dưới thẻ); khách chỉ thấy giá. Bấm một món thì món đó hiện trong phòng mặc định (món dùng được ở hai phòng thì đổi phòng để xem), bên cạnh là nút Mua, hoặc thanh tiến độ, số coin còn thiếu và số phiên Focus 25 phút tương ứng. Chỉ mua được ở màn xem thử này. Thẻ Đồ vật chỉ để tra cứu: hiện giá và đường sang Cửa hàng. Khay trong Căn phòng hiện ổ khóa và giá; bấm vào thì mua ngay trong khay, vì rời phòng giữa phiên Focus sẽ làm phiên bị ghi bỏ dở.

- Khách xem được giá nhưng phải đăng nhập để có coin và mua. Đăng xuất thì các món đã mua khóa lại trên máy đó; đồ đã đặt sẵn trong phòng vẫn còn.

**Luồng ngoại lệ / lỗi (Edge cases)**

- Mất mạng khi xong phiên: số liệu được giữ và gửi lại, coin cộng sau (muộn tối đa 7 ngày).

- Khóa đồ chỉ áp dụng ở giao diện; máy chủ không từ chối phòng có đồ chưa mua (phòng khách cũ vẫn đồng bộ được). Số dư và việc mua do máy chủ quyết định.

### Bảng mã yêu cầu chức năng (FR)

Mỗi gạch đầu dòng ở Tính năng A–M ứng với một hoặc vài mã dưới đây. Mã dùng để truy vết: User Story (3.2) → Use case (3.3) → FR → AC (5.4) → test (`docs/PLAN.md` Phase 0). Mã đã dùng từ v5.0 giữ nguyên nghĩa; FR-ACC-08 và các nhóm FR-PAGE, FR-LIB, FR-STAT, FR-OBS đánh mã mới ở v5.4.

| Mã | Yêu cầu | Ưu tiên | Use case | AC |
|---|---|---|---|---|
| FR-UI-01 | Bố cục ba hàng: thanh đầu trang · thanh công cụ · sân khấu 16:9 phóng nguyên tỷ lệ 320×180 | P0 | UC.01 | AC-NF.3 |
| FR-UI-02 | Thanh đầu trang: header dùng chung (logo, 6 liên kết trang), tên phòng, Pomodoro mini (Phòng học, Sân vườn) hoặc Hẹn giờ ngủ chỉ có lựa chọn (Phòng ngủ); không còn chip âm thanh, chip lưu | P0 | UC.01 | AC-12.4, AC-05.8 |
| FR-UI-03 | Thanh công cụ theo không gian (Đồ vật phát âm, Trang trí, Bảng âm lượng, Khung cảnh) và chip số nguồn âm cập nhật 0,7 giây; trên thiết bị cảm ứng mỗi nút có nhãn chữ dưới biểu tượng | P0 | UC.01 | AC-01.6 |
| FR-UI-04 | Popover và khay: mở một cái mỗi lần; Escape hoặc bấm ra ngoài thì đóng, trạng thái không đổi | P0 | UC.01, UC.02 | AC-02.2 |
| FR-UI-05 | Tone màu theo phòng: Phòng học nâu gỗ, Phòng ngủ tím than, Sân vườn xanh rêu | P0 | UC.01 | AC-01.1 |
| FR-UI-06 | Màn hình < 720 px: sân khấu chiếm hết chiều rộng, mũi tên 40–44 px, khay toàn màn hình trừ lề 16 px | P0 | UC.01 | AC-NF.3 |
| FR-NAV-01 | Chuyển ba không gian: mũi tên ở Phòng học, Phòng ngủ; cửa nhà ở Sân vườn luôn vào Phòng học | P0 | UC.01 | AC-01.1, AC-01.3 |
| FR-NAV-02 | Khi chuyển: đóng popover/khay, hủy Hẹn giờ ngủ, mờ 0,3 giây, cross-fade âm nền 0,3 giây; bỏ qua lệnh mới khi đang chuyển | P0 | UC.01 | AC-01.1, AC-01.2, AC-01.4 |
| FR-NAV-03 | Ghi nhớ phòng đang ở, mở lại vào đúng phòng | P0 | UC.01 | — |
| FR-STUDY-01 | Cảnh tĩnh Phòng học: tường gỗ, bàn, nhân vật ngồi học có hoạt ảnh, tranh, giá 3 tầng; điểm nghe (160, 100) | P0 | UC.01 | — |
| FR-STUDY-02 | Cửa sổ 4 thời tiết, rèm 3 mức, công tắc và âm lượng âm ngoài trời | P0 | UC.02 | AC-02.1 |
| FR-STUDY-03 | Lò sưởi: bật/tắt lửa và tiếng củi (âm nền; tắt lửa thì chỉ còn củi, không vẽ than đỏ), âm lượng, vị trí Trái/Phải (tranh tự dời); đáy chân lò ở hàng sàn 1 (y 120); mặt lò (y 40) là bề mặt đặt đồ | P0 | UC.02, UC.03 | AC-02.4 |
| FR-STUDY-04 | Thảm dưới bàn 4 họa tiết | P0 | UC.02 | — |
| FR-STUDY-05 | Tai nghe nhân vật: bật/tắt, âm lượng, 3 bài Lo-fi có tên (khoảng 1,5 phút mỗi bài, v6.14), dùng chung với Sân vườn | P0 | UC.02, UC.03 | — |
| FR-STUDY-06 | Đèn bàn, ly cà phê chỉ trượt dọc mặt bàn, không xóa được | P0 | UC.04 | AC-04.3 |
| FR-STUDY-07 | Khay Âm thanh Phòng học: Tivi cũ, Mèo ngủ, Đồng hồ Pomodoro | P0 | UC.04 | — |
| FR-STUDY-08 | Trạng thái mặc định lần đầu của Phòng học (Mưa rơi, lò sưởi phải 50%, thảm Đỏ rượu, đèn bàn, ly, chậu cây lớn) | P0 | UC.01 | — |
| FR-BED-01 | Cảnh tĩnh Phòng ngủ: giường, tủ đầu giường, giá treo tường 3 tầng, dây đèn, người ngủ có nhịp thở; điểm nghe (286, 92) | P0 | UC.01 | — |
| FR-BED-02 | Cửa sổ 3 thời tiết (Đêm sao, Mưa đêm, Tuyết rơi), rèm 3 mức, công tắc và âm lượng | P0 | UC.02 | — |
| FR-BED-03 | Đèn ngủ bật/tắt; tắt thì chỉ còn ánh trăng | P0 | UC.02 | — |
| FR-BED-04 | Đồng hồ treo tường: bật/tắt tiếng tích tắc (mặc định tắt), âm lượng; popover có Hẹn giờ ngủ (chỉ các lựa chọn); không có Pomodoro | P0 | UC.02, UC.03, UC.06 | AC-06.3 |
| FR-BED-05 | Thảm dưới giường 4 họa tiết | P0 | UC.02 | — |
| FR-BED-06 | Chỗ đặt đồ (3 tầng giá, ngăn tủ hút ±9 px, mặt tủ, mặt chăn) và khay Âm thanh 7 đồ của Phòng ngủ | P0 | UC.04 | AC-04.4 |
| FR-BED-07 | Trạng thái mặc định lần đầu của Phòng ngủ (Đêm sao, đèn ngủ bật, Radio, máy xông, mèo nằm sàn dưới cửa sổ — v6.9) | P0 | UC.01 | — |
| FR-OUT-01 | Cảnh Sân vườn: xích đu dưới cây, nhà gỗ, ống khói; hiệu ứng lá rơi/tuyết theo khung cảnh | P0 | UC.01 | — |
| FR-OUT-02 | 5 khung cảnh, mỗi cảnh một âm nền lặp riêng; Khu rừng mặc định; đổi cảnh thì cross-fade, không chồng lớp | P0 | UC.02 | AC-02.3 |
| FR-OUT-03 | Khay Khung cảnh: lưới ảnh xem trước 16:9 kèm tên và mô tả âm, bấm là đổi ngay; công tắc và âm lượng chung | P0 | UC.02 | AC-02.3 |
| FR-OUT-04 | Tai nghe và Pomodoro mini dùng chung trạng thái với Phòng học | P0 | UC.01, UC.05 | AC-05.1 |
| FR-ITEM-01 | Danh mục 18 loại đồ vật, mỗi loại thuộc nhóm (phát âm / trang trí / trên bàn) và phòng dùng được | P0 | UC.04, UC.07 | AC-07.1 |
| FR-ITEM-02 | Thêm đồ: kéo thẻ từ khay thả vào phòng, hoặc bấm/Enter/Space để đặt xuống sàn | P0 | UC.04 | AC-04.1 |
| FR-ITEM-03 | Xóa đồ: thả lên thanh công cụ, nút “Xóa khỏi phòng”, phím Delete/Backspace | P0 | UC.04 | AC-04.5 |
| AC-04.6 | UC.04 | Khay "Đồ vật trang trí" đang mở ở Phòng học hoặc Phòng ngủ | Thả thẻ Mèo ngồi vào phòng | Mèo ngồi xuất hiện, vẫy đuôi; không có tiếng; phòng được lưu (unit `items.test.ts`, E2E ảnh mẫu `engine-items.spec.ts`) |
| FR-ITEM-04 | Di chuyển đồ: kéo thả, phím mũi tên 2 đơn vị (Shift: 8); khớp tầng giá; thứ tự vẽ theo toạ độ Y | P0 | UC.04 | AC-04.4, AC-04.5 |
| FR-ITEM-05 | Quy tắc đặt: giữ trong khung phòng, chậu cây lớn chỉ đứng sàn, tối đa 25 đồ mỗi phòng (BR-03→06) | P0 | UC.04 | AC-04.2, AC-04.4 |
| FR-ITEM-06 | Popover đồ phát âm: công tắc, âm lượng, chọn bài (Radio, Đĩa than), thanh Trái/Phải, nút Xóa; Đồng hồ có bảng Pomodoro | P0 | UC.03, UC.04 | AC-03.4 |
| FR-ITEM-07 | Khung ảnh: “Đổi bức tranh khác” (10 tranh pixel) | P0 | UC.02 | — |
| FR-ITEM-08 | Giường mèo: mèo lại gần thì tự nằm vào, kéo giường thì mèo đi theo | P1 | UC.04 | AC-04.4 |
| FR-ITEM-09 | Mèo ngồi (`catsit`, 32×28): đồ trang trí ở khay Đồ vật trang trí, dùng được ở Phòng học và Phòng ngủ, ngồi vẫy đuôi liên tục (10 khung, 0,2 giây mỗi khung); không phát âm thanh, một màu lông, không tự nằm vào Giường mèo. Mèo ngủ giữ nguyên | P1 | UC.04 | AC-04.6 |
| FR-AUD-01 | Chuỗi xử lý mỗi nguồn âm: nguồn lặp → highpass (nếu có) → âm lượng → suy giảm khoảng cách → pan → chuyển phòng → hẹn giờ ngủ → Master | P0 | UC.03 | — |
| FR-AUD-02 | Âm thanh không gian 2D: gain và pan theo vị trí đồ so với điểm nghe; góc xa nhất gain ≥ 0,15. Âm nền (nhạc, tích tắc, cửa sổ, lò sưởi): gain 0,8, pan 0 ở mọi vị trí | P0 | UC.03 | AC-03.3, AC-03.4, AC-03.5 |
| FR-AUD-03 | Mọi thay đổi bật/tắt, âm lượng chuyển mượt 0,2 giây (Master 0,1 giây), không tiếng nổ | P0 | UC.03 | AC-03.2 |
| FR-AUD-04 | Bảng âm lượng: hàng Master (mặc định 80%) và mọi nguồn âm của phòng hiện tại, mỗi hàng có công tắc và thanh trượt | P0 | UC.03 | AC-03.2 |
| FR-AUD-05 | Tiếng mèo rù rù theo lượt: bật mèo hoặc vào phòng thì rù rù ngay 10–15 giây, sau đó im 3–5 phút rồi rù rù 10–15 giây, lặp lại; bấm vào mèo thì mở mắt, kêu “meo”, ngủ tiếp và rù rù luôn một lượt; dòng “Đang có: N nguồn âm thanh” vẫn tính mèo khi công tắc bật | P0 | UC.03, UC.04 | AC-04.1 |
| FR-AUD-06 | Âm thanh tổng hợp bằng code, dựng sau cú nhấp đầu tiên (mỗi nguồn một tác vụ); cảnh đổi hình ngay cả khi âm chưa dựng xong | P0 | UC.03 | — |
| FR-AUD-07 | AudioContext chỉ bật sau cú nhấp/phím đầu tiên; không tạo được thì app vẫn chạy phần hình và ghi lỗi | P0 | UC.03 | AC-03.1 |
| FR-AUD-08 | Đổi bài nhạc (tai nghe, radio, đĩa than): bài chưa dựng thì nút bài đang chọn hiện "Đang chuẩn bị…", bài cũ phát tiếp tới khi bài mới sẵn sàng; chuyển bằng đường cong giữ độ to đều trong 1,5 giây (bài cũ nhỏ dần, bài mới to dần từ đầu bài); ngoài các bài đang dùng, giữ thêm 1 bài vừa nghe trong bộ nhớ để quay lại phát ngay | P1 | UC.03 | AC-03.6 |
| FR-TIME-01 | Pomodoro theo vòng: Focus → nghỉ ngắn, đủ số phiên thì nghỉ dài; 4 nhịp học (Cổ điển 25/5/15 ×4 mặc định, Sâu 50/10/30 ×2, Nhẹ 15/3/10 ×4, Tùy chỉnh 1–120 phút) chọn ở bảng Nhịp học khi bấm số giờ; đổi khi đang chạy áp dụng từ phiên sau; Bắt đầu, Tạm dừng, Bỏ qua lượt nghỉ, Đặt lại vòng; chuông khi hết giai đoạn; tích tắc chỉ khi đang chạy | P0 | UC.05 | AC-05.3, AC-05.4, AC-05.5, AC-05.6, AC-05.7 |
| FR-TIME-02 | Một bộ đếm dùng chung cho Phòng học và Sân vườn (Pomodoro mini, popover Đồng hồ); vào Phòng ngủ thì tự tạm dừng; tính theo thời điểm kết thúc nên không trôi khi tab ẩn | P0 | UC.05 | AC-05.1, AC-05.2, AC-05.8 |
| FR-TIME-03 | Hẹn giờ ngủ (chỉ Phòng ngủ): ô header cùng kiểu Pomodoro mini, bấm số giờ mở bảng Tắt / 15 / 30 / 60 phút, chọn xong bấm Bắt đầu / Tạm dừng; không có nút chỉnh; 2 phút cuối âm tổng giảm dần; hết giờ hiện thông báo trong ô Hẹn giờ ngủ, chạm để bật lại | P0 | UC.06 | AC-06.1, AC-06.2, AC-06.3 |
| FR-SAVE-01 | Tự lưu LocalStorage sau 250 ms | P0 | UC.02–UC.04, UC.09 | AC-02.1 |
| FR-SAVE-02 | Tải dữ liệu cũ không lỗi, không mất đồ (migrate về RoomState v4; giá trị lạ về mặc định) | P0 | UC.09 | — |
| FR-SAVE-03 | LocalStorage bị chặn: app vẫn chạy, ghi cảnh báo ở console | P0 | UC.02–UC.04 | — |
| FR-SAVE-04 | Bộ đếm Pomodoro và Hẹn giờ ngủ không giữ qua lần tải lại (phiên đang chạy ghi `abandoned`); nhịp học đã chọn lưu ở `focuspace.pomo.v1` | P0 | UC.05, UC.06 | — |
| FR-ACC-01 | Chế độ khách dùng Căn phòng không cần tài khoản, trừ 8 đồ vật phải mua bằng coin (v6.24, BR-14) | P0 | UC.01–UC.07, UC.08 | AC-11.2 |
| FR-ACC-02 | Đăng ký / đăng nhập bằng email + mật khẩu (≥ 8 ký tự) và tên hiển thị (1–40 ký tự); form kiểm tra ngay khi nhập | P0 | UC.08 | AC-08.1→08.4 |
| FR-ACC-03 | Đồng bộ phòng: tải khi mở app, đẩy lên 2 giây sau thay đổi và khi đóng tab; mất mạng thì chờ, có mạng tự đẩy; phiên hết hạn thì làm mới, thất bại về chế độ khách | P0 | UC.09 | AC-09.1, AC-09.4 |
| FR-ACC-04 | Hợp nhất lần đầu trên máy có dữ liệu khách: tài khoản chưa có phòng thì tải lên; cả hai có thì hỏi giữ bản nào | P0 | UC.09 | AC-08.1, AC-09.3 |
| FR-ACC-05 | Xử lý xung đột hai thiết bị theo revision: 409 REVISION_CONFLICT, áp bản server và báo người dùng | P1 | UC.09 | AC-09.2 |
| FR-ACC-06 | Quên mật khẩu qua email | P2 | — | — |
| FR-ACC-07 | Xóa tài khoản và toàn bộ dữ liệu trên server, có hộp thoại xác nhận bằng mật khẩu | P1 | UC.11 | AC-11.3 |
| FR-ACC-08 | Trang Tài khoản khi đã đăng nhập: xem email, ngày tạo; đổi tên hiển thị; đăng xuất (phòng cục bộ giữ nguyên) | P0 | UC.11 | AC-11.1, AC-11.2 |
| FR-TEL-01 | Ghi phiên sử dụng: bắt đầu/kết thúc, thời gian tới thao tác đầu, số tương tác, không gian đã ghé, hẹn giờ ngủ chạy hết hay không | P1 | UC.05, UC.06 | — |
| FR-TEL-02 | Ghi phiên Pomodoro: chế độ, thời lượng, kết quả `completed` / `reset` / `abandoned` | P1 | UC.05 | AC-05.3, AC-05.4 |
| FR-TEL-03 | Ghi lỗi AudioContext; gửi theo lô mỗi 60 giây hoặc khi ẩn tab, id ẩn danh cho khách, server bỏ trùng theo id | P1 | UC.03, UC.05, UC.06 | — |
| FR-PAGE-01 | 6 trang có URL và tiêu đề riêng (/, /room, /library, /account, /about, /studio), /stats cũ chuyển về /account#thong-ke (v6.19); định tuyến phía client, mở thẳng URL vẫn đúng trang | P0 | UC.12 | AC-12.1 |
| FR-PAGE-02 | Header chung mọi trang (kể cả Căn phòng): logo, 4 liên kết một hàng từ 768 px (v6.19), trạng thái đăng nhập, đánh dấu trang hiện tại; < 768 px thu thành nút ☰ | P0 | UC.12 | AC-12.4 |
| FR-PAGE-03 | Căn phòng giữ bố cục prototype, dùng header chung; điện thoại dựng dọc tự xoay ngang | P0 | UC.01, UC.12 | AC-01.5 |
| FR-PAGE-04 | Trang chủ: giới thiệu, hình xem trước ba không gian vẽ bằng code, nút “Vào phòng”, ba điểm nổi bật, liên kết Thư viện; ảnh phòng tràn ngang làm nền phần đầu, 3 tab Phòng học / Phòng ngủ / Sân vườn đổi ảnh mờ dần (v6.10) | P0 | UC.12 | AC-12.1, AC-12.11 |
| FR-PAGE-05 | Giới thiệu & Liên hệ (mở từ liên kết "Liên hệ" ở chân trang, không có trên menu, v6.19): mục tiêu, cách dùng nhanh, người phát triển v2, thành viên phiên bản đầu và phần đã làm, email liên hệ, link GitHub, mục Quyền riêng tư | P0 | UC.12 | AC-12.2, AC-12.12 |
| FR-PAGE-06 | Chân trang (trừ Căn phòng): tên dự án, môn học, năm học, link GitHub | P0 | UC.12 | — |
| FR-PAGE-07 | URL không tồn tại: trang “Không tìm thấy” kèm liên kết về Trang chủ | P0 | UC.12 | AC-12.3 |
| FR-PAGE-08 | Rời Căn phòng: âm tắt dần 0,3 giây, phòng đã tự lưu, Pomodoro vẫn đếm trong cùng tab | P0 | UC.12, UC.05 | — |
| FR-PAGE-09 | Xưởng vẽ (/studio, mục cuối trên menu, sau Tài khoản): vẽ nhân vật theo pixel, 3 hình theo phòng (Phòng học 38×44 đầu + thân, Sân vườn 38×68 đầu + thân + chân, Phòng ngủ 26×24 đầu ngủ) có đường mốc phòng, dùng cho Căn phòng qua LocalStorage, chép / dán code nhân vật chỉ đọc như dữ liệu (v6.5); bản nháp vẽ từ hình gốc đã đổi thì báo và cho bỏ riêng nháp đó, không tự xoá (v6.6); chọn độ dài thân người nằm dưới chăn ở Phòng ngủ: Ngắn, Trung, Dài, lưu cùng nhân vật và trong code nhân vật (v6.8); mặc định Ngắn (v6.9); bố cục ba cột, thanh trên dính đầu trang, lưới tự vừa khung, thêm đổ màu, vẽ đối xứng, làm lại (v6.20) | P1 | UC.12 | AC-12.7, AC-12.8, AC-12.9, AC-12.10, AC-12.13 |
| FR-LIB-01 | Thư viện lấy dữ liệu từ CSDL qua GET /catalog/items, GET /catalog/scenes (bảng do seeder nạp) | P0 | UC.07 | AC-07.1, AC-07.3 |
| FR-LIB-02 | Hai thẻ “Đồ vật” (18 loại) và “Khung cảnh” (5 cảnh) | P0 | UC.07 | AC-07.1, AC-07.3 |
| FR-LIB-03 | Thẻ đồ vật: hình pixel vẽ bằng code, tên, mô tả âm, kích thước, phòng dùng được, nhóm | P0 | UC.07 | AC-07.1 |
| FR-LIB-04 | Bộ lọc theo phòng và nhóm; gọi lại API theo tham số; URL giữ tham số lọc | P0 | UC.07 | AC-07.2 |
| FR-LIB-05 | Thẻ khung cảnh: hình xem trước vẽ bằng code, tên, mô tả âm nền | P0 | UC.07 | AC-07.3 |
| FR-LIB-06 | Trạng thái đang tải (khung giữ chỗ), lỗi (“Không tải được thư viện” + Thử lại), rỗng (“Không có đồ vật phù hợp”) | P0 | UC.07 | AC-07.4 |
| FR-STAT-01 | Nằm trong trang Tài khoản (v6.19); chỉ người đã đăng nhập, chỉ dữ liệu của chính mình, qua GET /me/stats; chưa đăng nhập thì chỉ hiện form đăng nhập | P0 | UC.10 | AC-10.3 |
| FR-STAT-02 | Chọn khoảng thời gian: 7 ngày (mặc định), 30 ngày, Tất cả | P0 | UC.10 | AC-10.2 |
| FR-STAT-03 | 4 ô số liệu: tổng phút tập trung, số Focus hoàn thành, tỷ lệ hoàn thành, số phiên sử dụng | P0 | UC.10 | AC-10.1 |
| FR-STAT-04 | Biểu đồ cột phút tập trung theo ngày, vẽ bằng SVG | P0 | UC.10 | AC-10.1 |
| FR-STAT-05 | Bảng 10 phiên Pomodoro gần nhất: bắt đầu, chế độ, thời lượng dự kiến, kết quả | P0 | UC.10 | AC-10.1 |
| FR-STAT-06 | Gửi ngay lô telemetry đang chờ trước khi tải; chưa có dữ liệu thì hiện lời mời vào phòng; phiên hết hạn thì về form đăng nhập | P0 | UC.10 | — |
| FR-OBS-01 | Google Analytics 4 ghi lượt xem mỗi trang (cả chuyển trang phía client) và 8 sự kiện chính | P0 | UC.12 | AC-NF.2 |
| FR-OBS-02 | Không gửi email, tên, nội dung phòng lên GA4 (BR-13); chỉ bật ở production khi có mã đo lường | P0 | UC.12 | AC-NF.2 |
| FR-OBS-03 | Sentry bắt lỗi JavaScript, lỗi gọi API ở frontend và lỗi 5xx ở backend, gắn phiên bản và môi trường, không gửi dữ liệu cá nhân | P0 | UC.03, UC.12 | AC-NF.2 |
| FR-OBS-04 | Bị trình chặn quảng cáo chặn hoặc thiếu mã/DSN: app chạy bình thường, không tải script theo dõi | P0 | UC.12 | — |
| FR-SHOP-01 | Cộng coin khi hoàn thành phiên Focus, báo số coin trong Căn phòng | P1 | UC.13 | AC-13.1 |
| FR-SHOP-02 | Thẻ Cửa hàng trong Thư viện hiện số dư, giá, trạng thái từng món; bấm một món để xem thử trong phòng rồi mua; nút Quay lại của trình duyệt về lưới | P1 | UC.13 | AC-13.2, AC-13.3 |
| FR-SHOP-03 | Khay trong Căn phòng hiện ổ khóa, giá và mua được tại chỗ | P1 | UC.13 | AC-13.4 |
| FR-SHOP-04 | Khách xem giá, được mời đăng nhập; không đặt được đồ đang khóa | P1 | UC.13 | AC-13.5 |
| FR-SHOP-05 | Máy chủ giữ sổ coin và đồ đã mua; mỗi phiên cộng một lần, mua trùng không bị trừ hai lần | P1 | UC.13 | AC-13.1→13.3 |

## 5.2 Quy tắc nghiệp vụ (Business Rules)

| **Mã** | **Quy tắc**                                                                                                                                                                                                                                                                                                                                                           |
|--------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| BR-01  | Chỉ có một bộ đếm Pomodoro cho cả ứng dụng; mọi nơi hiển thị đọc cùng bộ đếm. Bộ đếm chạy ở Phòng học và Sân vườn; vào Phòng ngủ thì tự tạm dừng. |
| BR-02  | Hẹn giờ ngủ chỉ tồn tại trong Phòng ngủ; rời Phòng ngủ là hủy.                                                                                                                                                                                                                                                                                                        |
| BR-03  | Đèn bàn và ly cà phê luôn có đúng 1 cái, chỉ nằm trên mặt bàn, không xóa được.                                                                                                                                                                                                                                                                                        |
| BR-04  | Thứ tự đặt đồ: (1) đèn/ly chỉ trượt mặt bàn → (2) mèo gần giường mèo (±4 px ngang, đáy ±14 px) thì nằm vào → (3) chậu cây lớn chỉ đứng sàn (đáy y 138–178; trước bàn Phòng học đáy ≥ 160) → (4) đồ cao ≤ 28 px gần tầng giá (≤ 13 px; ngăn tủ 9 px) thì khớp → (5) bề mặt: phía trên thì đặt sát mặt, phía trước thì đứng sàn → (6) còn lại đứng sàn (đáy y 112–178). |
| BR-05  | Giường mèo chỉ đặt được trong Phòng ngủ.                                                                                                                                                                                                                                                                                                                              |
| BR-06  | Tối đa 25 đồ vật mỗi phòng; tổng dữ liệu phòng ≤ 64 KB. Bản lưu cũ quá 25 đồ (thời giới hạn 40) thì khi mở phòng và khi đồng bộ giữ 25 đồ đầu, cắt phần thừa ở cuối (v6.21).                                                                                                                                                                                                                                                                                                               |
| BR-07  | Master 80% = mức chuẩn; gain = (bật ? 1 : 0) × âm lượng / 0,8 × 0,75.                                                                                                                                                                                                                                                                                                 |
| BR-08  | Mật khẩu ≥ 8 ký tự; email không phân biệt hoa thường và là duy nhất.                                                                                                                                                                                                                                                                                                  |
| BR-09  | Đăng ký tối đa 10 lần mỗi 15 phút cho mỗi IP; đăng nhập tối đa 10 lần mỗi 15 phút theo IP + email (khớp API 4.2–4.3).                                                                                                                                                                                                                                                                                                             |
| BR-10  | Khi chọn giữ một bên lúc hợp nhất, bên kia bị ghi đè hoàn toàn, không trộn từng đồ vật.                                                                                                                                                                                                                                                                               |
| BR-11 | Trang Thống kê và Tài khoản chỉ hiển thị dữ liệu của người đang đăng nhập. |
| BR-12 | Danh mục đồ vật và khung cảnh có một nguồn duy nhất là shared/catalog; seeder nạp vào cơ sở dữ liệu, trang Thư viện đọc từ cơ sở dữ liệu. Seeder không tạo người dùng hay số liệu mẫu. |
| BR-13 | Không gửi dữ liệu cá nhân (email, tên hiển thị, nội dung phòng) tới Google Analytics và Sentry. |
| BR-14 | Đồ có giá thì khóa tới khi mua: Xương rồng, Khung ảnh, Giường mèo 50 coin; Quạt bàn, Tivi cũ, Mèo ngồi 150; Đĩa than, Hộp nhạc 300. Đồ có trong phòng mặc định luôn miễn phí. Giá khai báo ở shared/catalog. |
| BR-15 | 1 coin cho mỗi phút của phiên Focus hoàn thành, tính theo thời lượng đã đặt (không tính lúc tạm dừng); phiên từ 10 phút, tối đa 120 coin một phiên và 240 coin một ngày (giờ Việt Nam). Phiên nghỉ, bỏ dở, đặt lại, chồng giờ nhau hoặc chưa đủ thời gian thì không có coin. |
| BR-16 | Tài khoản có trước khi mở cửa hàng được giữ miễn phí cả 8 món. |

## 5.3 Trạng thái UI/UX (Wireframes & Mockups)

Bản thiết kế đã duyệt là prototype tương tác prototype/FocuSpace-Semi-Sandbox.html (một file HTML, mở trực tiếp bằng trình duyệt). Các trang còn lại (Tính năng J–L) có wireframe bản desktop và mobile vẽ bằng draw.io trong S1 (27/10 – 07/11/2026), nhóm duyệt cùng PRD v5.0 ngày 07/11/2026: docs/wireframes/FocuSpace_Wireframes.drawio (7 trang: Trang chủ, Căn phòng, Thư viện, Thống kê, Tài khoản, Giới thiệu & Liên hệ, 404), PNG cùng thư mục. Hình 1 là biểu đồ use case; các hình 2–6 ở trên chụp từ prototype; hình dưới là Sân vườn ở trạng thái mặc định.

![Hình 7](images/prd-hinh-6.png)

*Hình 7 — Sân vườn (cảnh Khu rừng mặc định)*

### Bố cục các trang (cơ sở cho wireframe)

| **Trang (URL)** | **Bố cục chính** | **Dữ liệu** | **Use case** |
|---|---|---|---|
| Trang chủ (/) | Thanh điều hướng · khối giới thiệu và nút Vào phòng · hình ba không gian · ba điểm nổi bật · chân trang | Tĩnh | UC.12 |
| Căn phòng (/room) | Như prototype: thanh đầu trang · thanh công cụ · sân khấu phòng 16:9 | LocalStorage, /room-state | UC.01–UC.06, UC.09 |
| Thư viện (/library) | Thanh điều hướng · thẻ Đồ vật / Khung cảnh / Cửa hàng (v6.24) · bộ lọc · lưới thẻ (4 cột desktop, 2 cột tablet, 1 cột mobile) · chân trang | /catalog/items, /catalog/scenes | UC.07 |
| Tài khoản (/account) | Thanh điều hướng · form Đăng nhập / Đăng ký (chuyển qua lại) hoặc hai cột: Hồ sơ (thông tin tài khoản, đổi tên, đăng xuất, xóa) và Thống kê học tập (chọn khoảng thời gian · 4 ô số liệu · biểu đồ cột theo ngày · bảng phiên gần nhất, v6.19) · chân trang | /auth/*, /me, /me/stats | UC.08, UC.10, UC.11 |
| Giới thiệu & Liên hệ (/about, mở từ chân trang) | Thanh điều hướng · mục tiêu · cách dùng nhanh · thành viên nhóm · liên hệ · chân trang | Tĩnh | UC.12 |

## 5.4 Tiêu chí nghiệm thu (Acceptance Criteria)

Mỗi tiêu chí viết theo dạng **Cho trước – Khi – Thì**, kiểm được bằng test tự động: mỗi AC là một `test` trong file E2E `ucXX-<tên>.spec.ts` (PLAN Phase 0), trừ các dòng ghi *(unit)* hoặc *(integration)*. Một use case đạt khi mọi AC của nó đạt. Nguồn: Tính năng A–M ở 5.1, quy tắc ở 5.2 và đặc tả use case ở Chương 1.

| **Mã** | **Use case** | **Cho trước** | **Khi** | **Thì** |
|---|---|---|---|---|
| AC-01.1 | UC.01 | Đang ở Phòng học | Bấm mũi tên "Sang phòng ngủ" | Trong ≤ 0,3 giây hiển thị Phòng ngủ, tone tím than, âm nền đổi bằng cross-fade; tải lại trang vẫn mở Phòng ngủ |
| AC-01.2 | UC.01 | Đang chuyển phòng | Bấm mũi tên lần nữa | Lệnh mới bị bỏ qua, chỉ một lần chuyển xảy ra |
| AC-01.3 | UC.01 | Đang ở Sân vườn | Bấm cửa nhà | Luôn vào Phòng học (Q-07) |
| AC-01.4 | UC.01 | Hẹn giờ ngủ đang chạy ở Phòng ngủ | Chuyển sang Phòng học | Hẹn giờ ngủ bị hủy (BR-02) |
| AC-01.5 | UC.01 | Điện thoại cảm ứng dựng dọc (375 × 812) | Mở /room | Cả trang xoay 90°, Căn phòng nằm ngang; kéo đồ và popover đúng vị trí ngón tay |
| AC-01.6 | UC.01 | Thiết bị cảm ứng không có chuột (điện thoại 375 × 812, tablet 768 × 1024) | Mở /room, chuyển ra Sân vườn | Trong nhà 3 nút có nhãn “Âm thanh”, “Trang trí”, “Âm lượng”; Sân vườn có “Âm lượng”, “Khung cảnh”; nhãn không đè lên phòng; máy có chuột không có nhãn, rê chuột vẫn hiện tooltip; hai mũi tên chuyển phòng không đổi |
| AC-02.1 | UC.02 | Đang ở Phòng học | Bấm cửa sổ, chọn "Sấm giông" | Cửa sổ vẽ mưa lớn có chớp, âm mưa/sấm bật trong 0,2 giây; sau 250 ms LocalStorage có thời tiết mới |
| AC-02.2 | UC.02 | Popover đang mở | Nhấn Escape | Popover đóng, trạng thái không đổi |
| AC-02.3 | UC.02 | Đang ở Sân vườn | Mở "Khung cảnh", chọn "Bãi biển" | Hình đổi ngay, âm nền đổi sang sóng biển; lựa chọn được lưu |
| AC-02.4 | UC.02 | Lò sưởi bên phải | Chọn "Bên trái" | Lò sưởi và đồ trên mặt lò dời sang trái, tranh dời tới x 58 |
| AC-03.1 | UC.03 | Mới mở trang, chưa nhấp | Nhấp lần đầu vào phòng | AudioContext chuyển sang trạng thái `running`, âm thanh bắt đầu phát |
| AC-03.2 | UC.03 | Bảng âm lượng đang mở | Kéo Master xuống 50% | Mọi nguồn âm nhỏ lại tương ứng trong 0,1 giây, không tiếng nổ |
| AC-03.3 | UC.03 *(unit)* | Một nguồn âm bật, âm lượng v, Master 80% | Tính gain | gain = v / 0,8 × 0,75 (BR-07); đồ ở góc xa nhất có gain khoảng cách ≥ 0,15 |
| AC-03.4 | UC.03 | Đặt Tivi ở góc trái | Mở popover Tivi | Thanh Trái/Phải lệch trái; pan cập nhật < 30 ms khi kéo |
| AC-03.5 | UC.03 | Radio, đĩa than, hộp nhạc, đồng hồ, cửa sổ, lò sưởi đang phát | Kéo nguồn tới bất kỳ vị trí nào | Gain khoảng cách giữ 0,8 và pan = 0; Tivi, mèo vẫn đổi theo vị trí |
| AC-03.6 | UC.03 | Tai nghe đang phát "Chiều mưa" | Chọn "Cà phê sáng", chờ, rồi chọn lại "Chiều mưa" | Trong lúc dựng, nút "Cà phê sáng" hiện "Đang chuẩn bị…" và bài cũ vẫn phát; bài mới vào bằng chuyển 1,5 giây; chọn lại "Chiều mưa" thì phát ngay, không hiện "Đang chuẩn bị…" |
| AC-04.1 | UC.04 | Khay "Đồ vật phát âm thanh" đang mở | Kéo thẻ Mèo ngủ thả vào phòng | Mèo xuất hiện ở vị trí hợp lệ, rù rù ngay một lượt; phòng được lưu |
| AC-04.2 | UC.04 | Phòng đã có 25 đồ vật | Thả hoặc bấm thêm một đồ | Không thêm; chỉ hiện thông báo "Phòng đã đầy — hãy xóa bớt đồ để thêm mới" (BR-06, Q-16) |
| AC-04.3 | UC.04 | Đèn bàn trên mặt bàn | Thả đèn lên thanh công cụ | Đèn không bị xóa, quay về mặt bàn (BR-03) |
| AC-04.4 | UC.04 *(unit)* | Đồ cao ≤ 28 px gần tầng giá ≤ 13 px | Thả đồ | Đồ khớp vào tầng giá; chậu cây lớn chỉ đứng sàn; giường mèo chỉ đặt được ở Phòng ngủ (BR-04, BR-05) |
| AC-04.5 | UC.04 | Một đồ vật đang được chọn | Nhấn mũi tên phải / Shift + mũi tên phải / Delete | Đồ dịch 2 / 8 đơn vị; Delete xóa đồ (trừ đèn bàn, ly cà phê) |
| AC-05.1 | UC.05 | Bộ đếm ở Focus 25:00 | Bấm "Bắt đầu", chuyển sang Sân vườn | Pomodoro mini ở Sân vườn hiện cùng thời gian còn lại (BR-01) |
| AC-05.2 | UC.05 *(unit)* | Bộ đếm đang chạy | Tab bị ẩn 5 phút rồi hiện lại | Thời gian còn lại đúng theo đồng hồ thực, không trôi |
| AC-05.3 | UC.05 | Focus chạy hết giờ (nhịp Cổ điển) | — | Phát chuông, chuyển Nghỉ ngắn 5:00 và dừng chờ Bắt đầu; telemetry ghi phiên `completed` |
| AC-05.4 | UC.05 | Bộ đếm đang ở giữa vòng | Bấm "Đặt lại vòng" | Về phiên Focus đầu tiên của nhịp đang chọn (mặc định 25:00), chấm tiến độ về 0; telemetry ghi phiên `reset` |
| AC-05.5 | UC.05 | Bộ đếm đang dừng ở Focus 25:00 | Bấm số giờ, chọn nhịp "Sâu"; rồi Bắt đầu và chọn "Nhẹ" | Hiện 50:00 ngay; khi đang chạy, phiên 50 phút giữ nguyên và bảng ghi "nhịp mới áp dụng từ phiên sau" |
| AC-05.6 | UC.05 *(unit)* | Có Đồng hồ Pomodoro bật tiếng tích tắc | Bộ đếm chạy, rồi tạm dừng | Mỗi lần số giây giảm có đúng một tiếng tích tắc; tạm dừng thì im |
| AC-05.7 | UC.05 | Nhịp Cổ điển, bắt đầu vòng | Lần lượt hết 8 giai đoạn | Focus → Nghỉ ngắn ×3, sau Focus thứ 4 là Nghỉ dài 15:00; hết Nghỉ dài bắt đầu vòng mới (0 / 4 phiên) |
| AC-05.8 | UC.05, UC.01 | Pomodoro đang chạy ở Phòng học | Chuyển sang Phòng ngủ | Pomodoro tự tạm dừng, ẩn khỏi header, ô Hẹn giờ ngủ hiện; quay lại Phòng học thấy đúng số giờ còn lại lúc dừng |
| AC-06.1 | UC.06 | Đang ở Phòng ngủ | Chọn Hẹn giờ ngủ 15 phút rồi bấm Bắt đầu | Bắt đầu đếm ngược; 2 phút cuối âm tổng giảm dần về 0; hết giờ ô Hẹn giờ ngủ hiện "Hết giờ ngủ · chạm để bật lại âm thanh" |
| AC-06.2 | UC.06 | Đã hết giờ ngủ | Chạm vào thông báo | Âm tổng trở lại mức trước khi hẹn giờ |
| AC-06.3 | UC.06 | Đang ở Phòng ngủ, hẹn giờ tắt | Bấm số giờ, chọn "15 phút", bấm "Bắt đầu"; rồi chọn "Tắt" | Bảng có 4 lựa chọn Tắt / 15 / 30 / 60 phút và đóng sau khi chọn; hiện 15:00 kèm nút Bắt đầu; bấm thì đếm ngược, nút đổi thành Tạm dừng; chọn Tắt thì về --:-- và nút ẩn |
| AC-07.1 | UC.07 | CSDL đã chạy seeder | Mở /library | Hiển thị đủ 18 đồ vật đọc từ `GET /catalog/items` |
| AC-07.2 | UC.07 | Đang ở /library | Lọc "Phòng ngủ" + "Phát âm thanh" | URL thành `?room=bed&group=sound`, hiển thị đúng 7 đồ vật |
| AC-07.3 | UC.07 | Đang ở /library | Chọn thẻ "Khung cảnh" | Hiển thị 5 khung cảnh từ `GET /catalog/scenes` |
| AC-07.4 | UC.07 | API không phản hồi | Mở /library | Hiện "Không tải được thư viện" kèm nút Thử lại |
| AC-08.1 | UC.08 | Khách có phòng đã chỉnh trên máy | Đăng ký tài khoản mới hợp lệ | Đăng nhập luôn; phòng hiện tại được tải lên tài khoản (revision 1) |
| AC-08.2 | UC.08 | Form Đăng ký | Nhập mật khẩu 7 ký tự | Lỗi hiện cạnh ô ngay khi nhập, không gửi request |
| AC-08.3 | UC.08 *(integration)* | Đã sai 10 lần trong 15 phút | Đăng nhập lần thứ 11 | 429 RATE_LIMITED, thông báo "Bạn thử quá nhiều lần. Vui lòng đợi rồi thử lại." (BR-09) |
| AC-08.4 | UC.08 | Có tài khoản | Đăng nhập sai mật khẩu | Thông báo "Email hoặc mật khẩu không đúng." |
| AC-09.1 | UC.09 | Thành viên đăng nhập trên máy A và máy B | Đổi thời tiết ở máy A, chờ 2 giây, mở lại máy B | Máy B hiển thị đúng thời tiết mới |
| AC-09.2 | UC.09 | Máy B đang giữ revision cũ | Máy B sửa phòng | Nhận 409, áp bản mới nhất, báo "Phòng đã được cập nhật từ thiết bị khác." |
| AC-09.3 | UC.09 | Lần đầu đăng nhập, cả máy và tài khoản đều có phòng | — | Hộp thoại hỏi "Giữ phòng trên máy này" / "Dùng phòng đã lưu trên tài khoản"; bên không chọn bị ghi đè hoàn toàn (BR-10) |
| AC-09.4 | UC.09 | Đã đăng nhập | Mất mạng rồi sửa phòng | Vẫn lưu cục bộ, chip "Đang ngoại tuyến"; có mạng lại thì tự đồng bộ |
| AC-10.1 | UC.10 | Thành viên đã hoàn thành 2 phiên Focus | Mở /account | Phần Thống kê học tập hiện 50 phút tập trung, 2 Pomodoro hoàn thành, biểu đồ cột theo ngày, bảng phiên gần nhất |
| AC-10.2 | UC.10 | Đang ở /account, đã đăng nhập | Chọn "30 ngày" | Ô số liệu và biểu đồ cập nhật theo khoảng mới |
| AC-10.3 | UC.10 | Chưa đăng nhập | Mở /stats hoặc /account | /stats chuyển về /account#thong-ke; chỉ hiện form đăng nhập, không có phần Thống kê (BR-11, v6.19) |
| AC-11.1 | UC.11 | Đã đăng nhập | Đổi tên hiển thị thành tên hợp lệ, bấm Lưu | Tên mới hiển thị; tên rỗng hoặc > 40 ký tự bị báo lỗi cạnh ô |
| AC-11.2 | UC.11 | Đã đăng nhập | Bấm Đăng xuất | Về chế độ khách, phòng cục bộ giữ nguyên |
| AC-11.3 | UC.11 | Đã đăng nhập | Xóa tài khoản, nhập đúng mật khẩu | Tài khoản và phòng trên server bị xóa; nhập sai mật khẩu thì báo "Mật khẩu không đúng." |
| AC-12.1 | UC.12 | — | Mở / và bấm "Vào phòng" | Chuyển tới /room không tải lại toàn trang |
| AC-12.2 | UC.12 | — | Mở /about | Hiện mục tiêu, cách dùng nhanh, thành viên nhóm, liên hệ |
| AC-12.3 | UC.12 | — | Mở URL không tồn tại | Hiện trang "Không tìm thấy" kèm liên kết về Trang chủ |
| AC-12.5 | UC.12 | — | Mở / | Không còn ô "Pixel art · Lo-fi · Semi-Sandbox"; tiêu đề "Tính năng chính" (v5.16; trước đó "Mô tả & Tính năng"); không còn nút "Bắt đầu học ngay", "Tìm hiểu thêm" |
| AC-12.6 | UC.12 | — | Mở /, /about, /library, /room | Mọi chữ hiện thật bằng font Be Vietnam Pro ở cả 4 độ đậm 400, 500, 600, 700 (kiểm tra font trình duyệt dùng để vẽ chữ, không chỉ khai báo CSS); không gọi Google Fonts |
| AC-12.4 | UC.12 | Màn hình 375 px / ≥ 768 px | Mở bất kỳ trang nào | Dưới 768 px header thu thành nút ☰; từ 768 px 4 liên kết nằm một hàng (v6.19); không có thanh cuộn ngang |
| AC-12.7 | UC.12 | Ở /studio, chưa có nhân vật riêng | Chọn một hình (Phòng học, Sân vườn hoặc Phòng ngủ), tô lại một ô rồi bấm "Dùng cho phòng của tôi", mở /room | Chỉ phòng của hình đó vẽ nhân vật mới, 2 phòng kia không đổi (v6.5); bấm "Về nhân vật mặc định" (trong menu ⋯, v6.20) rồi dùng lại thì phòng như cũ và khoá LocalStorage bị xoá |
| AC-12.8 | UC.12 | Ở /studio | Chọn "Chép code nhân vật" trong menu ⋯, dán lại code đó vào hộp "Nhập code nhân vật…" (v6.20); dán một đoạn không phải code nhân vật | Code dán lại cho đúng cả 3 hình đã chép (v6.5); code lạ bị từ chối kèm lý do, không chạy code dán vào (v6.4) |
| AC-12.9 | UC.12 | Ở /studio có bản nháp một hình vẽ từ hình gốc khác hình gốc hiện tại (vd. nhân vật mặc định hoặc nhân vật đã lưu đổi sau khi bắt đầu vẽ) | Mở hình đó | Hiện "Bản nháp này vẽ từ hình cũ" kèm nút "Bỏ bản nháp này"; tab hình có dấu "nháp cũ" (v6.20; trước là ô chọn hình); bấm nút thì về hình gốc hiện tại, nháp các hình khác giữ nguyên (v6.6) |
| AC-12.10 | UC.12 | Ở /studio | Mở tab Phòng ngủ (ô chọn độ dài ở phần Xem trước, v6.20), chọn độ dài thân trên giường Trung hoặc Dài rồi bấm "Dùng cho phòng của tôi"; sau đó chọn lại Ngắn | Phòng ngủ: đầu, vai giữ nguyên, phần thân dưới chăn dài ra (Dài dài hơn Trung); Phòng học, Sân vườn không đổi. Chọn lại Ngắn thì như nhân vật mặc định. Chép / dán code giữ đúng độ dài; nhân vật, code không ghi độ dài là Ngắn (v6.8, v6.9) |
| AC-12.11 | UC.12 | — | Mở / rồi bấm lần lượt các tab Phòng ngủ, Sân vườn, Phòng học | Tiêu đề "Không gian ảo giúp tập trung", đoạn "Có ba phòng: …" và dòng "Để trải nghiệm tốt nhất, hãy đeo tai nghe" nằm trên ảnh phòng tràn ngang; tab vừa bấm được chọn, ảnh phòng đó hiện dần (0,7 giây) thay ảnh cũ, chỉ ảnh đang hiện được trình đọc màn hình đọc; phần Tính năng chính có 3 mục kèm hình đồ vật (v6.10) |
| AC-12.12 | UC.12 | — | Mở một trang bất kỳ, bấm "Liên hệ" ở chân trang | Thanh điều hướng không có mục Giới thiệu & Liên hệ; bấm "Liên hệ" mở /about tới mục Liên hệ (v6.19) |
| AC-12.13 | UC.12 | Ở /studio, màn 375 px, 768 px, 1280 px | Mở trang; ở hình Phòng học bật Vẽ đối xứng tô một ô, tắt rồi Đổ màu vào vùng trong suốt, bấm Hoàn tác, Ctrl+Y | Có tab 3 hình, nút "Dùng cho phòng của tôi" và thanh công cụ (Bút, Tẩy, Đổ màu, Hút màu, Vẽ đối xứng, Hoàn tác, Làm lại) nằm trong màn hình; lưới rộng hơn 200 px, không cuộn ngang. Ô tô và ô đối xứng qua trục giữa cùng đổi màu; đổ màu tô kín vùng nối liền; Hoàn tác trả lại như trước khi đổ, Ctrl+Y đổ lại, sau đó "Làm lại" bị khoá (v6.20) |
| AC-13.1 | UC.13 | Đã đăng nhập, số dư 0 | Hoàn thành phiên Focus 25 phút | Căn phòng báo được 25 coin; gửi trùng số liệu không cộng thêm (integration `shop.test.ts`, E2E `uc13-cua-hang.spec.ts`) |
| AC-13.2 | UC.13 | Có 200 coin | Ở thẻ Cửa hàng bấm Tivi cũ, thấy Tivi cũ trong Phòng học, bấm Mua Tivi cũ rồi quay lại lưới | Còn 50 coin, thẻ Tivi cũ hiện “Đã có” |
| AC-13.3 | UC.13 | Có 149 coin | Mua Tivi cũ (150 coin) | Không mua được, không trừ coin; Cửa hàng hiện “Còn thiếu 1 coin” |
| AC-13.4 | UC.13 | Có 150 coin, ở Căn phòng | Bấm Tivi cũ đang khóa trong khay rồi bấm Mua | Tivi cũ mở khóa ngay trong khay và đặt được vào phòng |
| AC-13.5 | UC.13 | Khách, ở Căn phòng | Bấm món đang khóa trong khay | Hiện lời mời đăng nhập; không đặt được món đó |
| AC-NF.1 | — | Bản build production | Chạy Lighthouse mobile cho 6 trang | Performance, Accessibility, Best Practices, SEO đều ≥ 90 (6.1) |
| AC-NF.2 | — | Có `VITE_GA_ID`, `VITE_SENTRY_DSN`, `SENTRY_DSN` | Duyệt các trang, gây một lỗi thử | GA4 Realtime thấy lượt xem theo route; Sentry nhận lỗi frontend và backend; không có email, tên hiển thị trong dữ liệu gửi đi (BR-13) |
| AC-NF.3 | — | Màn hình 375, 768, 1280 px | Mở 6 trang | Bố cục đúng wireframe, không vỡ, không cuộn ngang (6.3) |

# 6. Yêu cầu phi chức năng (Non-Functional Requirements)

## 6.1 Hiệu năng (Performance)

- Lần tải đầu: First Contentful Paint \< 2 giây trên mạng 4G; gói JS frontend nén \< 300 KB.

- Kéo đồ vật: âm thanh cập nhật trái/phải và suy giảm \< 30 ms.

- Hoạt họa 10 FPS; nền tĩnh vẽ một lần; dừng vẽ khi tab ẩn.

- Phiên 4–8 giờ không rò bộ nhớ (hủy nguồn âm, bộ hẹn giờ khi rời phòng hoặc xóa đồ).

- Dựng âm thanh không làm đứng hình (v6.16): âm nền dựng ở Web Worker, không tác vụ nào trên luồng chính dài quá 200 ms khi bật âm thanh, đổi thời tiết, đổi phòng, đổi khung cảnh (E2E `audio-perf.spec.ts`); chỉ giữ trong bộ nhớ âm đang dùng ở ba phòng + 1 âm vừa nghe.

- API: p95 \< 300 ms; khoảng 50 người dùng đồng thời (Q-10).

- Google Lighthouse (cấu hình mobile): Performance, Accessibility, Best Practices và SEO đều ≥ 90 ở cả 6 trang; đo trước và sau khi tối ưu, lưu báo cáo vào docs/lighthouse/.

- Tách mã theo trang: engine vẽ và âm thanh chỉ tải ở Căn phòng; v5.5 (15/11/2026, Tuấn Hưng – H12): đo Lighthouse /room bản triển khai được Hiệu suất 60, Total Blocking Time 6,2 giây do dựng toàn bộ âm thanh lúc mở trang, nên đổi sang dựng âm thanh sau cú nhấp đầu tiên (trình duyệt vẫn chưa cho phát tiếng trước cú nhấp) và tải font Google không chặn hiển thị; thay quyết định cách 2 ngày 13/11/2026; hình xem trước ở Trang chủ chỉ vẽ khi cuộn tới; Tailwind chỉ giữ các class được dùng. v5.9 (15/11/2026, H12): font Be Vietnam Pro tự host trong `frontend/public/fonts/` (giấy phép OFL, 12 file woff2 theo bộ chữ Latin / Latin mở rộng / tiếng Việt, `font-display: optional`, tải trước đủ 4 độ đậm đang dùng 400, 500, 600, 700 của bộ Latin và tiếng Việt — v5.15; trước đó chỉ tải trước 400 và 700 nên chữ nét 500, 600 như menu, nút, giờ Pomodoro thường hiện bằng font máy) thay cho CSS Google Fonts chặn hiển thị — FCP giảm khoảng 0,6 giây; bỏ khối siêu dữ liệu `caBX` trong 17 ảnh xem trước đồ vật (−98 KiB, điểm ảnh giữ nguyên).

- Mỗi trang có thẻ title và meta description riêng; html lang="vi"; mọi nút và hình có nhãn truy cập.

- Chữ trên trang tối thiểu 12 px (Lighthouse "legible font sizes"): v5.10 nâng nhãn vùng bấm, nhãn mũi tên chuyển phòng, tooltip thanh công cụ và nhãn "Focus" / "Hẹn giờ ngủ" trên header Căn phòng từ 11 px (prototype) lên 12 px.

## 6.2 Bảo mật & Quyền riêng tư (Security & Compliance)

- Toàn bộ kết nối qua HTTPS.

- Mật khẩu băm Argon2id; không lưu mật khẩu gốc.

- Refresh token chỉ nằm trong cookie httpOnly, Secure (SameSite=None ở production, Lax ở máy dev); server chỉ lưu bản băm; xoay vòng mỗi lần dùng.

- Giới hạn tần suất đăng nhập/đăng ký; validate mọi dữ liệu gửi lên.

- Google Analytics và Sentry không nhận dữ liệu cá nhân (BR-13); không làm banner xin đồng ý, trang Giới thiệu có mục Quyền riêng tư (Q-14).

- Dữ liệu cá nhân tối thiểu: email, tên hiển thị, trạng thái phòng; telemetry của khách dùng id ẩn danh. Người dùng xóa được tài khoản và toàn bộ dữ liệu.


## 6.3 Khả năng mở rộng & Tương thích

- Trình duyệt: Chrome, Edge, Firefox, Safari — 2 phiên bản mới nhất; desktop và mobile web (iOS Safari, Android Chrome). Không có app native.

- Responsive 3 cỡ: mobile \< 640 px, tablet 640–1023 px, desktop ≥ 1024 px (mốc mặc định của Tailwind); trang Căn phòng giữ thêm mốc 720 px của prototype (bố cục co về một cột, mũi tên chuyển phòng thu nhỏ); điện thoại cảm ứng dựng dọc thì xoay cả trang 90° (v5.5). Header dùng mốc 768 px. Kiểm thử ở 375, 768 và 1280 px.

- Giao diện ngoài canvas dùng Tailwind CSS (utility class); bảng màu theo phòng và các font pixel khai báo trong cấu hình Tailwind, lấy đúng giá trị từ prototype.

- Dùng được bằng bàn phím: mọi nút, thẻ khay, đồ vật focus được.

- Không dùng hình ảnh, nhạc có bản quyền; đồ họa và âm thanh tạo bằng code.

- Backend không lưu trạng thái phiên trong bộ nhớ nên chạy được nhiều bản song song.

# 7. Kế hoạch phát hành & Cột mốc (Release Plan & Roadmap)

## 7.1 Phân kỳ ra mắt (Phasing)

| **Giai đoạn**                  | **Nội dung**                                                                                                                                                                                                               |
|--------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Phase 1 — MVP (bản chính thức) | Toàn bộ yêu cầu P0 và P1: ba không gian, đồ vật, âm thanh không gian, mixer, Pomodoro, Hẹn giờ ngủ, lưu cục bộ, chế độ khách, tài khoản email/mật khẩu, đồng bộ cloud, xử lý xung đột hai thiết bị, xóa tài khoản, đo KPI; website 6 trang bằng Tailwind, Thư viện và Thống kê lấy dữ liệu từ cơ sở dữ liệu, seeder danh mục, Google Analytics, Sentry, tối ưu Lighthouse. |
| Phase 2 — Nâng cao             | Quên mật khẩu qua email (FR-ACC-06); tự xếp đồ trên giá (Q-01); âm nền theo cảnh mới (Q-02); chụp/chia sẻ ảnh góc pixel (Q-06).                                                                                            |
| Sau Phase 2 (roadmap)          | Phòng học nhóm thời gian thực; kết nối Spotify / Apple Music.                                                                                                                                                              |

## 7.2 Mốc thời gian (Milestones)

Bắt đầu 27/10/2026 (họp khởi động), demo cho giảng viên 15/11/2026, nộp bài 27/11/2026. Năm sprint: S1 (27/10–07/11) và S2 (08–12/11) thiết kế, lập kế hoạch — đã xong; S3 (13–17/11), S4 (18–22/11), S5 (23–27/11) lập trình. Lịch chi tiết, phân vai và bảng đối chiếu tiêu chí chấm: docs/PLAN.md §1–§3.

# 8. Các vấn đề cần lưu ý & Rủi ro

## 8.1 Quyết định đã chốt

Mọi câu hỏi mở đã chốt (Q-03, Q-04, Q-07 trước 07/11; còn lại ở buổi họp 13/11/2026):

| **Mã** | **Quyết định** |
|---|---|
| Q-01 | Đồ trên cùng tầng giá được chồng nhau như prototype |
| Q-02 | Giữ âm nền hiện tại của 5 khung cảnh |
| Q-03 | Âm thanh tổng hợp bằng code, không dùng file |
| Q-04 | Chỉ đăng nhập email/mật khẩu, không OAuth |
| Q-05 | KPI phiên ngủ và tỷ lệ ghé Sân vườn: chỉ đo, không đặt ngưỡng |
| Q-06 | Không làm chụp/chia sẻ ảnh trong bản nộp (Phase 2) |
| Q-07 | Cửa nhà ở Sân vườn luôn vào Phòng học |
| Q-08 | Không có mốc ra mắt riêng; mốc cuối là nộp đồ án 27/11/2026 |
| Q-09 | Giữ độ lệch trái/phải cửa sổ Phòng ngủ ≈ −0,44 như prototype |
| Q-10 | Khoảng 50 người dùng đồng thời; dữ liệu cá nhân chỉ gồm email, tên hiển thị, mật khẩu băm |
| Q-11 | Bắt đầu 27/10/2026, hoàn thành 27/11/2026 |
| Q-12 | Phân vai: Tuấn Hưng (đồ vật, âm thanh), Đình Nhiên (Sân vườn), Tuấn Lộc (Phòng ngủ), Phúc Thịnh (Phòng học, repo, các trang còn lại) |
| Q-13 | Không có tài khoản demo hay số liệu mẫu; nhóm tự dùng thật vài ngày trước khi quay video |
| Q-14 | Không làm banner đồng ý GA4; trang Giới thiệu có mục Quyền riêng tư |
| Q-15 | Liên hệ v2: caolephucthinh2203@gmail.com; repo https://github.com/CaoLePhucThinh2203/FocuSpace-v2 (v6.0). Bản đồ án dùng email trường của 4 thành viên và repo https://github.com/CaoLePhucThinh2203/FocuSpace |
| Q-16 | Thông báo khi đủ 25 đồ vật (G12 giảm từ 40): “Phòng đã đầy — hãy xóa bớt đồ để thêm mới” |
| Q-17 | Bảng mã FR cuối mục 5.1; đổi tên, đăng xuất = FR-ACC-08; xóa tài khoản = FR-ACC-07 |

## 8.2 Rủi ro và phương án dự phòng

| **Rủi ro**                                                          | **Ảnh hưởng**                  | **Phương án dự phòng**                                                                           |
|---------------------------------------------------------------------|--------------------------------|--------------------------------------------------------------------------------------------------|
| Chồng lấn âm thanh: mưa to + lửa + tivi + lofi gây ù tai ở dải trầm | Trải nghiệm tai nghe kém       | Lọc highpass 120 Hz cho âm ngoài cửa sổ và tivi; Master và mixer để người dùng cân bằng nhanh                |
| Người dùng nghe bằng loa laptop không cảm nhận được trái/phải       | Giảm giá trị tính năng cốt lõi | Chú thích “Đeo tai nghe để nghe rõ âm thanh không gian 2D” ở Trang chủ (v5.5 bỏ chip âm thanh)   |
| Trình duyệt chặn tự phát âm (autoplay policy)                       | Không có âm khi mở trang       | Chỉ bật AudioContext sau cú nhấp đầu (v5.5 bỏ chip hướng dẫn theo yêu cầu)                       |
| Âm tổng hợp bằng code tốn CPU trên máy yếu                          | Giật khi mở trang              | Dựng nhạc nền bằng OfflineAudioContext, dựng lần lượt từng cảnh; đo trên máy cấu hình thấp ở UAT |
| Rò bộ nhớ trong phiên dài 4–8 giờ                                   | Nóng máy, tab bị đóng          | Hủy nguồn âm và bộ hẹn giờ khi rời phòng; test chạy 6 giờ tăng tốc ở Phase 8                     |
| Mất dữ liệu khi đổi cấu trúc lưu trữ                                | Người dùng mất phòng           | Hàm migrate có test cho mọi định dạng cũ; giá trị lạ về mặc định thay vì báo lỗi                 |
| Hai thiết bị ghi đè lẫn nhau                                        | Mất chỉnh sửa                  | Số phiên bản + mã 409; client tải bản mới và thông báo                                           |
| API hoặc database ngừng hoạt động                                   | Không đồng bộ được             | Kiến trúc local-first: app vẫn chạy và lưu cục bộ, tự đồng bộ lại khi có mạng                    |
| Giả định “người bạn học ảo” không tạo động lực như kỳ vọng          | KPI phiên thấp                 | Thu phản hồi UAT về nhân vật, nhịp thở/lật sách để chỉnh hoạt ảnh                                |
| Phạm vi lớn so với 2 tuần lập trình (S3–S5) | Trễ hạn nộp | Làm P0 trước theo thứ tự sprint; dời P1 (xung đột hai thiết bị, xóa tài khoản) nếu trễ; cuối mỗi sprint luôn có bản chạy được |
| Trang Căn phòng tải nặng làm điểm Lighthouse thấp | Mất điểm tối ưu | Tách mã theo trang, title và meta description cho từng trang, dựng âm thanh sau cú nhấp đầu tiên, font không chặn hiển thị (v5.5, Tuấn Hưng – H12), đo Lighthouse mỗi sprint |
| Trình chặn quảng cáo chặn Google Analytics | Thiếu số liệu hành vi | Telemetry riêng vẫn ghi KPI; không chức năng nào phụ thuộc Google Analytics |

# 9. Lịch sử thay đổi

| **Phiên bản** | **Ngày** | **Thay đổi** |
|---|---|---|
| v5.0 | 07/11/2026 | Bản đã phê duyệt. |
| v5.1–v5.4 | 10–13/11/2026 | Bổ sung theo đề bài CSB25022 (2.4, Tính năng J–M); đồng bộ Chương 1 (3.3 use case, cột UC); 5.4 Tiêu chí nghiệm thu; bảng 85 mã FR; lịch 27/10 → 27/11; chốt Q-01 → Q-17; Lighthouse cách 2. Duyệt ở buổi họp 13/11. |
| v5.5 | 15/11/2026 | Sửa theo góp ý giao diện và âm thanh: một font Be Vietnam Pro; header dùng chung, menu 1 hàng từ 768 px; Trang chủ "Mô tả & Tính năng"; bỏ chip âm thanh, chip lưu; âm nền; 6 bài Lo-fi; chỉnh ±1/±10 phút cho Pomodoro, Hẹn giờ ngủ; điện thoại dựng dọc tự xoay ngang; Lighthouse /room dựng âm thanh sau cú nhấp đầu. FR và AC liên quan: FR-UI-02, FR-SAVE-01/03, FR-AUD-02/06, FR-TIME-01/03, FR-PAGE-02/03; AC-01.5, 03.5, 05.5, 05.6, 06.3, 12.4–12.6. |
| v5.6 | 15/11/2026 | Rút gọn: bỏ bảng thông tin trùng ở đầu, ghi chú [Cần xác nhận] đã có lời giải; 7.2 dẫn sang PLAN; 8.1 thành bảng quyết định đã chốt; 6.2 cookie SameSite=None theo cách triển khai. |
| v5.7 | 15/11/2026 | Pomodoro theo vòng của kỹ thuật Pomodoro: thêm nghỉ dài, chấm tiến độ, bảng Nhịp học (Cổ điển, Sâu, Nhẹ, Tùy chỉnh) mở từ số giờ ở header; bỏ nút ▲▼ ±1/±10 ở Pomodoro và Hẹn giờ ngủ; Hẹn giờ ngủ trên header cùng kiểu Pomodoro mini, bảng chọn Tắt / 15 / 30 / 60 phút (bỏ mức 45), chọn xong bấm Bắt đầu / Tạm dừng; vào Phòng ngủ thì Pomodoro tự tạm dừng, ô Hẹn giờ ngủ thế chỗ. Sửa US-07, BR-01, Tính năng G, FR-UI-02, FR-TIME-01→03, FR-SAVE-04, AC-05.3→05.5, AC-06.3; thêm AC-05.7, AC-05.8. |
| v5.8 | 15/11/2026 | Thống nhất giới hạn đồ vật với code (G12): BR-06, FR-ITEM-05, Tính năng E, AC-04.2, Q-16 đổi 40 → 25 đồ mỗi phòng; đủ 25 đồ thì không thêm, chỉ hiện thông báo “Phòng đã đầy — hãy xóa bớt đồ để thêm mới”. Tính năng G, I: bỏ nhãn [Đề xuất] — `abandoned` gửi bằng `fetch keepalive` khi rời trang (N10); Bỏ qua lượt nghỉ ghi `reset`. |
| v5.9 | 15/11/2026 | 6.1: font Be Vietnam Pro tự host, bỏ CSS Google Fonts chặn hiển thị; ảnh xem trước đồ vật bỏ siêu dữ liệu `caBX`. Không đổi FR, AC (AC-12.6 vẫn một font Be Vietnam Pro). |
| v5.10 | 15/11/2026 | 6.1: chữ chú thích Căn phòng (nhãn vùng bấm, nhãn mũi tên, tooltip thanh công cụ, nhãn Focus / Hẹn giờ ngủ) 11 px → 12 px để đạt Lighthouse "legible font sizes"; khác prototype 1 px. Không đổi FR, AC. |
| v5.11 | 15/11/2026 | Văn phong giao diện đơn giản, thực tế: tên phòng hiển thị Phòng học / Phòng ngủ / Sân vườn (thay Góc học tập ấm áp / Phòng ngủ yên tĩnh / Sân vườn · xích đu dưới gốc cây); Tivi CRT → Tivi cũ; Volume mixer → Bảng âm lượng, “Âm lượng tổng (Master)” → “Âm lượng tổng”; mô tả 17 đồ vật và 5 khung cảnh nói thẳng âm thanh phát ra (ví dụ Máy xông tinh dầu: “Tiếng bọt nước”); viết lại lời giới thiệu Trang chủ, Giới thiệu & Liên hệ. Không đổi FR, AC (chỉ đổi chữ hiển thị). |
| v5.12 | 16/11/2026 | 5.1 âm thanh: tiếng rù rù của mèo và tiếng máy xông tinh dầu còn 1/10 mức cũ; rù rù dựng theo số đo mèo nhà (thở ra 22 Hz, hít vào 24 Hz, nhịp thở 2,5 giây, ngắt ngắn khi đổi chiều); máy xông đổi từ ~10 tiếng bọt/giây sang tiếng xì nhẹ và ùng ục thưa ~2 lần/giây, bọt trầm hơn. |
| v5.13 | 16/11/2026 | 5.1 âm thanh: rù rù của mèo tăng lại gấp đôi (1/5 mức v5.11); máy xông bỏ tiếng xì hơi sương, chỉ còn tiếng ùng ục; khung cảnh Thành phố bỏ tiếng người nói chuyện, chỉ còn tiếng còi xe, 30–50 giây một lần (trước đây trung bình ~60 giây một tiếng còi). |
| v5.14 | 16/11/2026 | Đổi bài nhạc (FR-AUD-08, AC-03.6): nút bài đang dựng hiện "Đang chuẩn bị…"; chuyển bài 1,5 giây theo đường cong giữ độ to đều (trước: 0,3 giây, tuyến tính, hụt giữa chừng); giữ thêm 1 bài vừa nghe trong bộ nhớ (khoảng 20–27 MB) để quay lại phát ngay. |
| v5.15 | 17/11/2026 | 6.1, AC-12.6: tải trước thêm độ đậm 500, 600 (bộ Latin, tiếng Việt). Trước đó với `font-display: optional` chỉ 400 và 700 được tải trước, nên menu, nút, tên phòng, giờ Pomodoro (nét 500, 600) thường hiện bằng Segoe UI; AC-12.6 nay kiểm tra font thật trình duyệt dùng. |
| v5.16 | 17/11/2026 | Văn phong lần 2 (câu ngắn, tự nhiên): Trang chủ "Không gian ảo giúp tập trung.", "Để trải nghiệm tốt nhất, hãy đeo tai nghe.", nút "Xem thư viện", mục "Tính năng chính"; Giới thiệu, Thư viện, Tài khoản, Thống kê gọn lại ("Có lỗi, hãy thử lại.", ô "Số lần vào phòng", cột "Thời lượng", Thống kê lỗi có nút Thử lại như Thư viện); Căn phòng: tên tab "FocuSpace — Căn phòng", chip "Đang ngoại tuyến", hộp thoại hợp nhất ngắn hơn, "Đang phát N âm thanh", hết giờ ngủ hiện "Hết giờ ngủ · chạm để bật lại âm thanh" (AC-06.1); bỏ dấu thống nhất "Tùy", "tỏa". |
| v5.17 | 17/11/2026 | Trang Giới thiệu & Liên hệ (FR-PAGE-05, bố cục không đổi): mục Về FocuSpace chỉ còn 1 câu giới thiệu (bỏ 4 cặp "vấn đề → lời giải"); Cách dùng nhanh 5 bước ngắn; vai trò thành viên không dùng tên công cụ; Quyền riêng tư 2 câu; ô liên hệ "Email" ghi rõ trưởng nhóm Phúc Thịnh. Trang chủ: mục "Có 3 không gian" mô tả 3 phòng cùng một kiểu; 3 điểm nổi bật (Phòng dựng sẵn, Âm thanh theo vị trí, Pomodoro và hẹn giờ ngủ) mỗi thẻ còn một câu ngắn. Thư viện: ảnh đồ vật bỏ viền. Căn phòng: dòng "Phòng: …" chuyển xuống cạnh thanh công cụ, dòng dưới ghi "Đang có: N nguồn âm thanh", bỏ chấm xanh; popover đồ phát âm bỏ chữ "Trái 83%" ở giữa thanh Trái/Phải và dòng số suy giảm, khoảng cách (FR-ITEM-06). |
| v5.18 | 17/11/2026 | FR-AUD-05, mô tả tiếng mèo: mèo không còn rù rù liên tục mà theo lượt — bật mèo hoặc vào phòng thì rù rù ngay 10–15 giây, sau đó im 3–5 phút rồi rù rù 10–15 giây, lặp lại, mỗi con một lịch riêng; bấm vào mèo thì sau tiếng "meo" rù rù luôn một lượt. Thời lượng ở `areas/items-audio/engine/catPurr.ts` (unit test), E2E `uc03-meo-ru-ru.spec.ts`. |
| v5.19 | 17/11/2026 | Tiếng rù rù của mèo làm lại sau nhiều vòng nghe thử: bản cũ nghe dồn dập, như tiếng gõ trống hoặc tiếng điện. Nay mỗi nhịp là một đợt rung mềm gồm 7 âm trầm 110–460 Hz (âm 460 Hz rất nhỏ cho bớt đục) đổi cao độ ngẫu nhiên, khoảng 24 nhịp/giây không đều, có tiếng "br" (vào nhanh, rung con ~60 lần/giây), không nhiễu; nhịp thở 3,6 giây; độ to trung bình giữ như cũ. |
| v5.20 | 17/11/2026 | Mục 5.3 và bảng đáp ứng đề bài: wireframe 6 trang vẽ bằng draw.io (`docs/wireframes/FocuSpace_Wireframes.drawio`), bỏ nhắc tới Figma. Không đổi yêu cầu chức năng. |
| v5.21 | 28/11/2026 | Thanh công cụ Căn phòng (mục 5, FR-UI-03): trên thiết bị không có chuột (`@media (hover: none)`), mỗi nút có nhãn chữ 12 px dưới biểu tượng (“Âm thanh”, “Trang trí”, “Âm lượng”, “Khung cảnh”), cùng màu chữ chính; thêm AC-01.6. Theo góp ý nhận được #11 (Nhóm 3), #17 (Nhóm 4) và bản chấm thử lần 2 (#181). Khác prototype: prototype ẩn chú thích nút trên màn hẹp; máy có chuột giữ như prototype. |
| v6.0 | 05/12/2026 | FocuSpace v2 (phát triển tiếp sau đồ án, một người): Giới thiệu & Liên hệ (FR-PAGE-05, mục 5, Q-15) ghi người phát triển v2, bảng thành viên phiên bản đầu không còn email, liên hệ caolephucthinh2203@gmail.com, repo FocuSpace-v2; chân trang ghi "FocuSpace v2 · Phát triển tiếp từ đồ án Nhóm 2". |
| v6.1 | 05/12/2026 | Thêm trang Xưởng vẽ (/studio, FR-PAGE-09, US-18, AC-12.7, AC-12.8): người dùng tự vẽ đầu nhân vật, dùng cho Căn phòng qua LocalStorage `focuspace.character.v1`, xuất / nhập file .ts. Menu 6 liên kết (FR-UI-02, FR-PAGE-01, 02, AC-12.4). Đầu nhân vật nay vẽ từ dữ liệu pixel (`engine/data/characters/head.ts`) thay cho code, hình mặc định giữ nguyên. Khác prototype: prototype không có trang này. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật trang mới. |
| v6.2 | 05/12/2026 | Đồng bộ màu theo `docs/ART-STYLE.md` (khác prototype, không đổi FR, AC): phần code vẽ đè của Tivi (nhiễu sóng, vạch quét), Đồng hồ (chữ số Pomodoro: xanh lá `#8cc26e` khi tập trung, xanh ngọc `#66d9e8` khi nghỉ), Quạt (cánh, trục), Đĩa than (chấm sáng, cần đĩa); lửa lò sưởi Phòng học dùng dải Lửa như nến; màu lông Xám tro của mèo theo bảng (vằn tối hơn thân). |
| v6.3 | 06/12/2026 | Nâng cấp hình Bước 5 (`docs/ART-UPGRADE.md`) theo `docs/ART-STYLE.md`, khác prototype: vẽ lại 17 đồ vật (dữ liệu pixel `engine/data/items/`, giữ kích thước, trạng thái, 3 màu lông mèo); vẽ lại Phòng học, Phòng ngủ, Sân vườn (5 khung cảnh) gồm nền, cửa sổ và bầu trời theo thời tiết, rèm, lò sưởi, giường; nhân vật: áo len, tay, tai nghe theo dải màu mới (đầu mặc định và đầu tự vẽ ở Xưởng vẽ giữ nguyên, FR-PAGE-09). Không đổi bố cục, vùng bấm, điểm nghe, FR, AC. Ảnh wireframe, biểu đồ trong `docs/analysis/` chưa cập nhật hình mới. |
| v6.4 | 06/12/2026 | Đầu nhân vật mặc định vẽ lại cỡ 26×24 (trước 22×20), đặt ở x 147 (tâm ngang vẫn x 160); tai nghe nới ra 2 pixel mỗi bên ôm theo đầu, nốt nhạc dịch theo; đầu ngủ ở Phòng ngủ căn giữa theo cỡ hình. Xưởng vẽ (FR-PAGE-09, AC-12.8): khung vẽ 26×24; bỏ xuất / nhập file .ts, thay bằng "Chép code" và ô "Nhập code nhân vật"; đầu tự vẽ cỡ cũ tự nới ra cỡ mới. Khác prototype. Không đổi CSDL, API. |
| v6.5 | 06/12/2026 | Xưởng vẽ vẽ nhân vật theo từng phòng (FR-PAGE-09, AC-12.7, AC-12.8): Phòng học 38×44 (đầu + thân + tay + sách), Sân vườn 38×68 (thêm chân, dùng chung xích đu và ghế bãi biển), Phòng ngủ 26×24 (đầu ngủ); đường mốc phòng trên lưới vẽ, Phòng ngủ có khung xem trước "Như trong phòng" xoay sẵn; 1–8 khung mỗi trạng thái; tối đa 48 màu mỗi hình; LocalStorage `focuspace.character.v2`, code nhân vật gồm cả 3 hình; bỏ chuyển đầu cũ 22×20. Nhân vật trong phòng vẽ từ hình pixel (tai nghe, áo, tay, sách thành một phần hình), Phòng học vẽ nhân vật sau bàn. Khác prototype: ghế bãi biển đổi trang phục theo xích đu, chân thôi đung đưa. Mèo đổi sang bảng màu mềm hơn (viền nâu `#4a2c24`, tai và mũi hồng, chóp đuôi kem), giữ dáng, kích thước, trạng thái và 3 màu lông Cam / Xám tro / Kem (bảng ở `docs/ART-STYLE.md`). Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.6 | 07/12/2026 | Thêm đồ vật Mèo ngồi `catsit` (FR-ITEM-09, AC-04.6; FR-ITEM-01, FR-LIB-02, AC-07.1 thành 18 loại): hình 32×28, 10 khung vẫy đuôi lấy từ bộ mèo Mochi miễn phí (`Idle.png`, gộp màu còn 7 màu), không có trong prototype. Đồ trang trí, cả hai phòng, không âm thanh, không vào Giường mèo; Mèo ngủ giữ nguyên. Seeder nạp thêm 1 dòng `item_types` (không cần migration, cơ sở dữ liệu đã triển khai phải chạy lại seed); API Phụ lục A thêm loại hợp lệ. Xưởng vẽ (FR-PAGE-09, AC-12.9): mỗi bản nháp lưu kèm dấu hình gốc (LocalStorage `focuspace.studio.draft.base`); nháp vẽ từ hình gốc đã đổi, hoặc nháp cũ không có dấu, được báo kèm nút bỏ riêng nháp đó, không tự xoá. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.7 | 07/12/2026 | Vẽ lại cây thông ở Sân vườn, khác prototype: khung cảnh Rừng có tán nhiều tầng cành rủ, mép răng cưa, 2 lớp gần lộ gốc nâu, cây thưa hơn; khung cảnh Sông băng có thân nâu lộ ở dưới, tuyết phủ lượn theo từng tầng cành, cây cao hơn (hàng xa 18–26, hàng gần 25–34 pixel) và thưa hơn. Vẫn vẽ bằng code (`engine/data/rooms/out.ts`), không dùng ảnh ngoài. Không đổi bố cục, vùng bấm, âm thanh, FR, AC, CSDL, API. Ảnh wireframe, biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.8 | 07/12/2026 | Xưởng vẽ (FR-PAGE-09, AC-12.10): chọn độ dài thân người nằm dưới chăn ở Phòng ngủ, 3 mức Ngắn / Trung / Dài (co phần thân từ vai về phía chân theo tỉ lệ 0,7 / 0,85 / 1; đầu, vai, gối giữ nguyên). Dài là dáng cũ và là mặc định. Lưu cùng nhân vật ở LocalStorage `focuspace.character.v2` (trường `bedLength`, không ghi khi là Dài) và trong code nhân vật; dữ liệu cũ không có trường này là Dài. Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.9 | 07/12/2026 | Phòng ngủ mặc định (FR-BED-07, FR-PAGE-09, AC-12.10): thân người nằm dưới chăn mặc định là Ngắn (trước là Dài); trường `bedLength` không ghi khi là Ngắn, nên nhân vật, code lưu không có trường này (kể cả bản chọn Dài ở v6.8) nay hiện Ngắn. Mèo của phòng lần đầu nằm sàn ngay dưới cửa sổ (x 148, đáy y 128) thay vì trên chăn cuối giường; phòng đã lưu giữ nguyên vị trí mèo. Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.10 | 07/12/2026 | Trang chủ (FR-PAGE-04, AC-12.11) làm lại: ảnh phòng tràn ngang làm nền phần đầu, chữ đè bên trái; 3 tab Phòng học / Phòng ngủ / Sân vườn đổi ảnh mờ dần 0,7 giây (chỉ đổi độ mờ nên giữ cả khi bật giảm chuyển động). Tiêu đề bỏ dấu chấm, câu giới thiệu bắt đầu "Có ba phòng: …", dòng đeo tai nghe cùng cỡ, màu với câu giới thiệu, bỏ dấu chấm cuối các câu ở phần đầu và Tính năng chính. Bỏ mục "Có 3 không gian" (thay bằng tab); 3 tính năng kèm hình Mèo ngồi, Radio, Đồng hồ Pomodoro. 3 ảnh `previews/room-*.webp` chụp lại từ engine hiện tại ở 320×180 (trước 800×450, hình cũ). Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.11 | 08/12/2026 | Âm nền chống lặp (kế hoạch nâng âm thanh, GĐ1; FR-AUD logic hoạt động): âm có tiếng lẻ tách thành nền + lớp riêng. Mưa, mưa trên mái, giông, lò sưởi: hạt mưa / tiếng lép bép là vòng lặp riêng dài 7,9–11,3 giây, lệch với nền 6–12 giây nên ghép lại vài phút mới lặp y hệt (trước: 6–12 giây). Chim hót (Trời quang, Rừng), cu gáy, gõ kiến, hải âu, bọt máy xông: phát ngẫu nhiên lúc chạy từ 1–16 biến thể, không lặp theo chu kỳ (trước: cùng chuỗi tiếng quay lại mỗi 6–16 giây). Mọi vòng lặp nối liền, hết tiếng "tách" ở chỗ nối (mưa trên mái, lò sưởi, Hoàng hôn trước đây có). Dế Đêm sao: chu kỳ mỗi con làm tròn khít vòng lặp 8 giây. Bọt máy xông: mỗi bọt một vị trí giữa hai tai (trước: mỗi tai một chuỗi bọt riêng). Âm sắc, mật độ trung bình, độ to giữ như cũ (lệch ≤ 1 dB, có unit test); chớp sấm vẫn khớp tiếng sấm. Thêm trang dev `/dev/audio` nghe A/B và đo âm. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.14 | 09/12/2026 | Nhạc Lo-fi GĐ4 (FR-STUDY-05 tai nghe, Radio, Đĩa than; logic chọn bài, phát không đổi), đối chiếu số đo 8 bài lo-fi thật (Purrple Cat, CC BY 4.0, chỉ đo, không chép vào repo); 6 bài giữ tên, nhịp, vòng hợp âm, tiếng giai điệu, kiểu trống; độ to lệch ≤ 1,5 dB so với trước. **Nhạc cụ**: phím điện kiểu Rhodes (họa âm bậc 2, 3 mạnh lên khi đánh mạnh, tiếng "ting" lúc búa chạm, nốt trầm ngân lâu hơn, hai lớp độ mạnh), bass gảy, sáo (hơi thở, rung 5 Hz vào dần), chuông nhỏ có mode thanh kim loại; kick hạ cao độ 105–120 → ~50 Hz, snare tối, hi-hat có mode kim loại, chổi quét; mỗi tiếng trống có 4 biến thể (trước: sóng sin / tam giác, trống là nhiễu lọc, mọi cú đánh y hệt). **Bố cục**: bài ~1,5 phút (22–30 ô nhịp tuỳ nhịp): mở đầu không trống – A – B – A' – nghỉ trống – B' – (A″ – B″) – kết, có fill snare trước mỗi đoạn mới (trước: ~1 phút, 16 ô nhịp, mở đầu – A – B – A – kết). **Chơi như người**: swing 0,56–0,66 theo kiểu trống, mỗi nốt lệch 4–8 ms, snare trễ nhẹ, độ mạnh hi-hat thay đổi; hợp âm dẫn bè (chọn thế bấm gần thế trước), rải 10–25 ms; bass ở A1–G#2 (trước: trùng quãng hợp âm); giai điệu 4 ô nhịp, phách mạnh rơi vào nốt hợp âm, A' giữ câu đầu, biến tấu phần sau. **Chuỗi lo-fi**: nhạc lọc tối như băng cũ (trọng tâm phổ ~200–230 Hz, bài thật 180–430 Hz), phím tremolo trái–phải, kick nén nhạc ~1,5 dB, vang phòng nhỏ 1,2 giây, bão hoà nhẹ, băng chao cao độ ~4 cent, mở đầu và đoạn nghỉ trống lọc đục như qua radio, tắt dần 2,5 giây cuối; hai tai không còn mono (L/R ~0,87, trước 1). Tai nghe, radio: tiếng xì băng rất nhỏ; đĩa than: tiếng rè ~6 tiếng/giây, vết bụi lặp mỗi 1,8 giây (một vòng quay 33⅓ vòng/phút), tiếng ù nhỏ (trước: tiếng tách nhiễu đều). Dựng một bài ~3 giây (trộn nốt bằng JS rồi qua OfflineAudioContext). Trang `/dev/audio` thêm 6 bài Lo-fi (dựng cả bài, đo, tải WAV) và số đo bài thật. Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.15 | 09/12/2026 | Hotfix âm Hoàng hôn (cửa sổ Phòng học, FR-AUD): nền ì ầm dưới 350 Hz to quá, át từng con sóng nên nghe như núi lửa phun. Giảm nền (1,2 → 0,8) và tiếng ầm trầm của con sóng (còn 80 %), tăng con sóng (1,6 → 3,3): trọng tâm phổ ~1,2 kHz (trước ~630 Hz; bản ghi sóng thật 850–1 400 Hz), độ to lên xuống ~10 dB theo từng con sóng (trước ~5 dB), độ to chung giữ như cũ (lệch ≤ 1,5 dB). Bãi biển, Đồi ven biển giữ nguyên. Unit test: trọng tâm 850–1 400 Hz, lên xuống 7–14 dB. Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.16 | 09/12/2026 | Hiệu năng âm thanh (FR-AUD, NFR hiệu năng): đo bản build trước khi sửa — hình phòng mượt khi chỉ xem, nhưng sau cú nhấp đầu luồng chính bị chặn 7 lần liền 0,6–1,9 giây (dựng âm nền và dựng sẵn cả 5 khung cảnh), đổi thời tiết lần đầu đứng tới 2,6 giây, bộ nhớ ~720 MB. **Dựng ở luồng phụ**: âm nền (thời tiết, lò sưởi, đồ vật, khung cảnh) dựng ở Web Worker, gửi mảng mẫu về luồng chính không chép; mỗi lần dựng một âm, âm của phòng đang đứng dựng trước; trình duyệt không có worker thì dựng ở luồng chính, nhường luồng sau mỗi vòng lặp. Âm chưa dựng xong thì nguồn âm phát tiếp âm cũ, dựng xong thì chuyển (0,3 giây). **Dựng khi cần**: chỉ dựng âm đang dùng ở ba phòng (không dựng sẵn 5 khung cảnh); giữ thêm 1 âm vừa nghe để quay lại phát ngay, bỏ các âm khác (cùng luật với nhạc Lo-fi, v5.14). Đo lại bản build: tác vụ dài nhất 84 ms, bật âm thanh xong mọi âm nền trong ~2 giây, đổi thời tiết / khung cảnh có âm sau 0,1–1,3 giây, bộ nhớ âm thanh ~205 MB. Âm thanh giữ nguyên từng mẫu. Nhạc Lo-fi giữ cách dựng cũ (cần OfflineAudioContext, trình duyệt không cho dùng trong worker; chặn tối đa ~110 ms). Lỗi dựng âm chỉ ghi ra console (telemetry chưa có loại lỗi này). Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.17 | 09/12/2026 | Hình Sân vườn: bóng cây lớn (khác prototype và v6.16). Trước: hai hình elip xám mờ dưới gốc, không theo hình tán, làm cỏ / tuyết bạc màu, vẽ sau nhà nên nhà không che. Nay (`engine/data/rooms/treeShadow.ts`): chiếu đúng hình tán xuống mặt đất theo phối cảnh (ép dọc 0,42), mép làm mượt (bỏ chấm lẻ, gai răng cưa; mép ngoài nửa bóng liền nét), màu bóng theo nền từng cảnh (Khu rừng xanh rêu, Đồi ven biển xanh ngọc, Núi băng lam, Thành phố tím đêm lệch phải theo ánh trên–trái), ~11 đốm nắng lọt qua khe lá; vẽ một lần vào tiền cảnh, trước nhà gỗ để nhà che phần bóng phía sau, không tốn thêm khi chạy. Bóng xích đu đổi cùng màu bóng của cảnh; bỏ vệt tối vẽ sẵn dưới xích đu ở nền Đồi ven biển. Bãi biển giữ nguyên (không có cây lớn). Trang dev `/design` so sánh bóng cũ / mới. Unit test `treeShadow.test.ts`. Biểu đồ `docs/analysis/` không đổi. |
| v6.18 | 09/12/2026 | Hình Sân vườn: tán cây lớn (khác prototype và v6.17). Trước: tán ghép từ nhiều chùm nhỏ, nhiều chấm lẻ, phần lớn là một màu xanh đậm, chỉ mép trên sáng. Nay (`engine/data/rooms/canopyShade.ts`): cả tán là một khối — ánh sáng chung tính trên một mặt cong dựng từ hình bóng tán (đỉnh, phía trên–trái sáng; lõi, mặt dưới tối; vài mảng sáng tối lớn, mềm); texture là nhúm lá bè ngang rủ chéo ra ngoài, chỉ hiện ở chỗ chuyển giữa hai tông; không chấm lẻ. Màu theo cảnh: Khu rừng, Núi băng xanh dịu (bóng ngả lam lục, sáng ngả vàng lục; Núi băng giữ tuyết trên tán như cũ); Đồi ven biển giữ 5 màu lá cũ; Thành phố màu đêm — lá chìm trong tối, đỉnh tán bắt ánh trăng lạnh từ phía trăng. Hình tán, cành, thân, táo, bóng đổ giữ nguyên; tô một lần mỗi cảnh rồi dùng lại. Trang dev `/design` so sánh trước / sau. Unit test `canopyShade.test.ts`. Biểu đồ `docs/analysis/` không đổi. |
| v6.19 | 09/12/2026 | Trang (FR-PAGE-01, 02, 05, 09, FR-STAT-01, Tính năng L, mục 5): Thống kê học tập gộp vào trang Tài khoản — đã đăng nhập thì /account có hai cột Hồ sơ và Thống kê học tập (màn hẹp xếp dọc); bỏ trang /stats riêng, /stats chuyển về /account#thong-ke. Giới thiệu & Liên hệ bỏ khỏi thanh điều hướng, vào từ liên kết "Liên hệ" ở chân trang. Menu còn 4 mục: Căn phòng, Thư viện, Tài khoản, Xưởng vẽ. Khác prototype. Không đổi CSDL, API. Test: E2E AC-10.3, AC-12.4, AC-12.12 (mới). Biểu đồ, wireframe trong `docs/analysis/`, `docs/wireframes/` chưa cập nhật. |
| v6.20 | 09/12/2026 | Xưởng vẽ (FR-PAGE-09, mục 5 Tính năng J, AC-12.7–12.10 đổi cách thao tác, AC-12.13 mới): bố cục ba cột thay cho một cột dọc — thanh trên dính đầu trang (tab 3 hình có hình thu nhỏ và dấu nháp, trạng thái, Bỏ thay đổi, Dùng cho phòng của tôi, menu ⋯ chứa Chép code / Nhập code / Về mặc định), cột công cụ biểu tượng pixel bên trái, lưới tự vừa khung ở giữa kèm dải khung hình thu nhỏ, bảng màu và xem trước bên phải; điện thoại xếp dọc, công cụ dính đáy màn hình. Thêm công cụ Đổ màu (G), Vẽ đối xứng (M), Làm lại (Ctrl+Y). Chọn trên /design giữa 2 phương án (ba cột / lưới lớn có ngăn kéo), người dùng chọn ba cột. Logic trình vẽ tách thành `components/pixel/usePixelEditor.ts` (trang `/dev/pixel` giữ giao diện cũ), hàm thuần mới `paintPixel`, `floodFill`, `fitCell` trong `engine/pixelEdit.ts`. Khác prototype. Không đổi CSDL, API, dữ liệu lưu. Test: unit pixelEdit (4 mới), E2E studio cập nhật + AC-12.13. Biểu đồ, wireframe trong `docs/analysis/`, `docs/wireframes/` chưa cập nhật. |
| v6.21 | 09/12/2026 | Sửa nhỏ, không đổi giao diện chính. (1) BR-06: bản lưu LocalStorage cũ có hơn 25 đồ một phòng (từ thời giới hạn 40) thì khi mở Căn phòng chỉ giữ 25 đồ đầu; khi đồng bộ `/room-state` cũng cắt như vậy — trước đó server từ chối cả bản lưu vì quá 25 đồ. (2) Xưởng vẽ: hộp thoại "Code nhân vật" đóng bằng Esc, Tab / Shift+Tab chỉ đi vòng trong hộp thoại, đóng xong focus về nút ⋯. (3) Sửa cảnh báo React `shape-rendering` của nút ☰. (4) Ảnh mẫu E2E 4 khung cảnh Sân vườn (Thành phố, Khu rừng, Núi băng, Đồi ven biển) chụp lại theo cây lớn v6.17, v6.18 (quên cập nhật ở bản đó). (5) CI chạy thêm `npm run typecheck`. Không đổi CSDL, API. Test: unit `shared/test/migrate.test.ts` (2 mới, thay 3 `it.todo`), `frontend/src/engine/core/state.test.ts` (mới, 3 test); E2E AC-12.8 thêm bước bàn phím. |
| v6.22 | 26/12/2026 | Sắp xếp lại code theo DRY, KISS, YAGNI, SOLID; **không đổi hình, âm thanh, cách dùng, API, CSDL** (ảnh mẫu khớp từng pixel). Engine lấy kích thước phòng, điểm nghe, công thức Spatial Audio, danh mục đồ vật, khung cảnh từ `shared/` thay vì chép lại; tách popover thành từng bảng, tách kéo thả, tách hình Sân vườn thành 5 phần, tách khối giao diện Xưởng vẽ và trang Tài khoản; bỏ code không còn dùng. Biểu đồ trong `docs/analysis/` không đổi. |
| v6.23 | 28/12/2026 | Gom cách vẽ nền, vẽ một nhịp và các dòng âm lượng riêng của từng phòng vào bảng `ROOMCFG` (`engine/core/roomEngine.ts`), thay cho các nhánh `if` theo phòng ở `roomEngine.ts`, `ui/tray.ts`; **không đổi hình, âm thanh, cách dùng, API, CSDL**. |
| v6.24 | 29/12/2026 | Bản thử **cửa hàng coin** (Tính năng N, US-19, UC.13, FR-SHOP-01→05, BR-14→16, AC-13.1→13.5; đổi FR-ACC-01): phiên Focus hoàn thành cộng coin, 8 đồ vật cũ chuyển thành phải mua, mua ở thẻ Cửa hàng trong Thư viện (xem thử món đồ trong phòng trước khi mua) hoặc ngay trong khay. Thêm bảng `coin_entries`, `user_items`, cột `item_types.price`; API 4.15, 4.16. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.25 | 29/12/2026 | Đổi tên module trong `areas/` theo nghiệp vụ thay cho phân công của nhóm (bedroom, garden, items-audio, study thành auth, catalog, room / room-state, site, stats, studio, telemetry; bảng ở ARCHITECTURE 3.2); **không đổi hình, âm thanh, cách dùng, API, CSDL**. Tài liệu lưu trữ đồ án giữ đường dẫn cũ. |
| v6.13 | 09/12/2026 | Âm thật GĐ3 (FR-TIME-01 chuông, âm đồ vật Hộp nhạc; logic hoạt động không đổi), đối chiếu số đo bản ghi thật trên Wikimedia Commons (chỉ đo, không chép vào repo); độ to giữ như cũ (lệch ≤ 1,5 dB). **Chuông Pomodoro**: chuông xoay nhỏ 4–5 inch cao Sol4 (392 Hz), các mode 1 : 2,8 : 5,25 : 8,2 : 11,6 : 15,3, mode cao tắt nhanh hơn (nốt gốc ngân ~30 giây), mỗi mode là cặp tần số lệch 1–3 Hz nên tiếng rung rinh ~1 lần/giây, tiếng dùi bọc da chạm vành; vẫn gõ hai tiếng, để ngân 7 giây rồi chặn nhẹ trong 2 giây cuối (trước: Sol5 784 Hz, hai bội âm tắt đều trong 3,2 giây, không rung rinh, không tiếng gõ). **Hộp nhạc**: mỗi nốt là răng lược bị gảy: họa âm bậc 2 kém ~10 dB, bậc 3 kém ~20 dB, mode uốn ~6× tắt nhanh, tiếng "tíc" của chốt; nốt tới 900 Hz ngân ~3,6 giây, cao hơn ngắn dần; răng đang ngân bị gảy lại thì bộ giảm âm chặn tiếng cũ; thêm cộng hưởng hộp gỗ; mỗi nốt lệch nhịp ≤ 12 ms, mỗi câu nhanh chậm khác nhau 1–1,5 %. Giai điệu dài 36 giây dạng A – B – A' (mỗi câu 12 giây): A là giai điệu cũ giữ nguyên, B tương phản lên cao kết lửng, A' biến tấu A kết về Đô; bè trầm theo hợp âm C F G C · Am G C G · C G Am C, nâng lên C4–A4 (cũ C3–G3) cho đúng quãng lược hộp nhạc (trước: bội âm ×2,76 / ×5,4 như thanh kim loại treo tự do, mọi nốt ngân ~11 giây, nhịp đều tuyệt đối, cả bài 12 giây lặp y hệt). Trang `/dev/audio` thêm dòng Chuông Pomodoro, số đo bản ghi thật của chuông và hộp nhạc. Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
| v6.12 | 09/12/2026 | Âm thật (kế hoạch nâng âm thanh, GĐ2; FR-AUD logic hoạt động): dựng lại các âm thiên nhiên theo cách âm sinh ra ngoài đời, đối chiếu số đo bản ghi thật; độ to mỗi âm giữ như cũ (lệch ≤ 1,5 dB). **Mưa rơi** (Phòng học): từng giọt chạm đất, lá, vũng nước ở xa / vừa / gần, giọt gần là tiếng lẻ ngẫu nhiên; mưa dày thưa theo cơn (trước: tiếng "bíp" sin). **Mưa đêm** (Phòng ngủ, mưa trên mái): rào rào trên mái ngói + tiếng "lộp" ngói, giọt ngay trên đầu thưa ~1,5/giây. **Sấm giông**: mưa to giật theo cơn gió + sấm thật: 6 tia sét cách 0,9–4,2 km, trung bình 20 giây một tiếng, ì ầm 4–11 giây, sét gần có tiếng "rắc" ở đầu; ánh chớp lóe trước, tiếng sấm tới sau quãng đường / 343 m/s (trước: sấm cố định 2 lần mỗi 12 giây). **Lò sưởi**: ngọn lửa "phù phù" bập bùng, tí tách nhỏ, tiếng tách ~4/giây, "bốp" to ~20/phút, gỗ ướt "xì" ~1,5/phút. **Chim** (Trời quang, Khu rừng): mỗi con một bộ âm tiết riêng, bài hót 1–2 giây; Khu rừng có tiếng vọng; cu gáy, gõ kiến, hải âu (Bãi biển) theo số đo loài thật (trước: tiếng sin quét đều). **Sóng biển** (Hoàng hôn, Bãi biển, Đồi ven biển): từng con sóng dâng – đổ "ào" – bọt tràn "xèo" – nước rút qua cát, 12 con khác nhau, ~8 giây một con, trên nền ì ầm; Đồi ven biển là biển xa (nhỏ, đục) (trước: nhiễu nhấp nhô theo hình sin). **Gió** (Trời quang, Tuyết rơi, Khu rừng, Núi băng, Đồi ven biển): gió đến từng cơn (lên 2,5–4,5 giây, tắt 3,5–6,5 giây), cơn mạnh thì sáng hơn; Khu rừng có tiếng lá xào xạc trôi giữa hai tai; Tuyết rơi nghe từ trong phòng: gió đục, tiếng ù thành phố, xe lội bùn tuyết ở xa phát ngẫu nhiên (trước: nhiễu lọc thấp nhấp nhô hình sin, xe cố định mỗi 20 giây). Núi băng giữ hợp âm Dm9. Giữ nguyên: Tivi, quạt, mèo, hộp nhạc, Thành phố, máy xông. Đo mức lặp bỏ phần lên xuống chậm hơn 1 giây (cơn gió, con sóng không tính là lặp). Trang `/dev/audio` hiện số đo bản ghi thật dưới tên âm. Khác prototype. Không đổi CSDL, API. Biểu đồ trong `docs/analysis/` chưa cập nhật. |
