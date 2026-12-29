# FocuSpace — Thiết kế Database

> Trạng thái: **Đã duyệt** ở buổi họp kế hoạch 13/11/2026 · rút gọn 14/11/2026. ERD: Kiến trúc Hình 4; Lược đồ quan hệ: Kiến trúc Hình 5 (nguồn `docs/analysis/FocuSpace_Diagrams.drawio`, trang ERD và Relational Schema), khớp từng cột với tài liệu này.

## 1. Tổng quan

- PostgreSQL 16, truy cập qua Prisma.
- Extension: `citext` (email không phân biệt hoa thường), `pgcrypto` (`gen_random_uuid()`).
- Tên bảng/cột `snake_case`; API dùng `camelCase` (Prisma `@map`).
- Thời gian: `timestamptz`, lưu UTC.
- Seeder chỉ nạp dữ liệu danh mục có sẵn trong prototype: 18 loại đồ vật (17 loại của prototype + Mèo ngồi thêm ở PRD v6.6) và 5 khung cảnh (mục 3.7, 3.8). Không tạo người dùng, phòng hay số liệu mẫu (PRD Q-13).
- Đề bài cho phép MySQL hoặc PostgreSQL; dự án dùng PostgreSQL.

## 2. ERD

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "có"
    users ||--o| room_states : "lưu"
    users |o--o{ usage_sessions : "gắn khi đăng nhập"
    usage_sessions ||--o{ pomodoro_sessions : "gồm"
    usage_sessions ||--o{ client_errors : "ghi"

    users {
        uuid id PK
        citext email UK
        text password_hash
        varchar display_name
        timestamptz created_at
        timestamptz updated_at
        timestamptz last_login_at
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        char token_hash UK
        uuid family_id
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }
    room_states {
        uuid user_id PK
        smallint schema_ver
        jsonb data
        int revision
        varchar updated_from
        timestamptz updated_at
    }
    usage_sessions {
        uuid id PK
        varchar client_id
        uuid user_id FK
        timestamptz started_at
        timestamptz ended_at
        int setup_ms
        int interaction_count
        boolean visited_study
        boolean visited_bed
        boolean visited_out
        boolean sleep_timer_set
        boolean sleep_timer_completed
    }
    pomodoro_sessions {
        uuid id PK
        uuid usage_session_id FK
        varchar mode
        int planned_sec
        timestamptz started_at
        timestamptz ended_at
        varchar outcome
    }
    client_errors {
        bigserial id PK
        uuid usage_session_id FK
        varchar kind
        varchar message
        timestamptz occurred_at
    }
    item_types {
        varchar code PK
        varchar name
        varchar description
        varchar item_group
        smallint width
        smallint height
        boolean in_study
        boolean in_bed
        real default_vol
        boolean removable
        int price
        smallint sort_order
    }
    scenes {
        varchar code PK
        varchar name
        varchar description
        boolean is_default
        smallint sort_order
    }
    users ||--o{ coin_entries : "có"
    users ||--o{ user_items : "sở hữu"
    item_types ||--o{ user_items : "được mua"
    coin_entries {
        uuid id PK
        uuid user_id FK
        int amount
        varchar reason
        varchar ref_id
        timestamptz occurred_at
        timestamptz created_at
    }
    user_items {
        uuid user_id PK, FK
        varchar item_code PK, FK
        timestamptz acquired_at
    }
```

`item_types` và `scenes` là bảng danh mục (`user_items` có khóa ngoại tới `item_types`); căn phòng thì không có khóa ngoại: `Item.type` trong `room_states.data` (JSONB) và `out.scene` tham chiếu tới `code` về mặt logic, được kiểm tra bằng schema Zod dùng chung.

### Ánh xạ với biểu đồ lớp (Chương 1, Hình 1.28)

| Lớp thực thể | Bảng / đối tượng | Ánh xạ thuộc tính |
|---|---|---|
| ThanhVien | `users` | id↔id, email↔email, matKhauBam↔password_hash, tenHienThi↔display_name, ngayTao↔created_at, ngayCapNhat↔updated_at, lanDangNhapCuoi↔last_login_at |
| RefreshToken | `refresh_tokens` | id↔id, tokenBam↔token_hash, familyId↔family_id, hetHan↔expires_at, thuHoiLuc↔revoked_at, ngayTao↔created_at |
| BanLuuPhong | `room_states` | schemaVer↔schema_ver, data (= TrangThaiPhong, JSONB)↔data, revision↔revision, capNhatTu↔updated_from, capNhatLuc↔updated_at |
| TrangThaiPhong, KhongGianTrongNha, PhongHoc, PhongNgu, SanVuon, DoVat | Đối tượng `RoomState` (API Phụ lục A; `shared/src/roomState.ts`) | Không phải bảng riêng; nằm trong `room_states.data` và LocalStorage `focuspace.room.v4` |
| LoaiDoVat | `item_types` | ma↔code, ten↔name, moTa↔description, nhom↔item_group, rong↔width, cao↔height, dungOPhongHoc↔in_study, dungOPhongNgu↔in_bed, amLuongMacDinh↔default_vol, xoaDuoc↔removable, thuTu↔sort_order |
| KhungCanh | `scenes` | ma↔code, ten↔name, moTa↔description, macDinh↔is_default, thuTu↔sort_order |
| PhienSuDung | `usage_sessions` | id↔id, clientId↔client_id, (liên kết ThanhVien 0..1)↔user_id, batDau↔started_at, ketThuc↔ended_at, setupMs↔setup_ms, soTuongTac↔interaction_count, daGhePhongHoc/PhongNgu/SanVuon↔visited_study/bed/out, henGioNguDat↔sleep_timer_set, henGioNguHoanThanh↔sleep_timer_completed |
| PhienPomodoro | `pomodoro_sessions` | id↔id, cheDo↔mode, thoiLuongDuKien↔planned_sec, batDau↔started_at, ketThuc↔ended_at, ketQua↔outcome |
| LoiClient | `client_errors` | id (bigserial)↔id, loai↔kind, thongDiep↔message, xayRaLuc↔occurred_at |
| Khach | (chỉ phía trình duyệt) | clientId ẩn danh + LocalStorage |

## 3. Chi tiết bảng

### 3.1 `users`

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| id | uuid | Không | `gen_random_uuid()` | PK |
| email | citext | Không | | UNIQUE; ≤ 254 ký tự (BR-08) |
| password_hash | text | Không | | Argon2id (PRD 6.2) |
| display_name | varchar(40) | Không | | 1–40 ký tự |
| created_at | timestamptz | Không | `now()` | |
| updated_at | timestamptz | Không | `now()` | Prisma `@updatedAt` |
| last_login_at | timestamptz | Có | | Cập nhật khi `POST /auth/login` |

### 3.2 `refresh_tokens`

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| id | uuid | Không | `gen_random_uuid()` | PK |
| user_id | uuid | Không | | FK → users.id, `ON DELETE CASCADE` |
| token_hash | char(64) | Không | | UNIQUE; SHA-256 hex của token 256 bit — chỉ lưu bản băm |
| family_id | uuid | Không | | Chuỗi xoay vòng; dùng lại token đã thu hồi → thu hồi cả family |
| expires_at | timestamptz | Không | | created_at + 30 ngày |
| revoked_at | timestamptz | Có | | Khác NULL = đã thu hồi |
| created_at | timestamptz | Không | `now()` | để audit |

Index: `(user_id)`, `(family_id)`.

### 3.3 `room_states`

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| user_id | uuid | Không | | PK, FK → users.id, `ON DELETE CASCADE` (1 dòng/người dùng) |
| schema_ver | smallint | Không | | Hiện là 4 |
| data | jsonb | Không | | RoomState (API Phụ lục A); `CHECK (octet_length(data::text) <= 65536)` (BR-06) |
| revision | int | Không | | ≥ 1; tăng 1 mỗi lần ghi (optimistic concurrency) |
| updated_from | varchar(64) | Không | | `deviceId` của lần ghi cuối |
| updated_at | timestamptz | Không | `now()` | |

Ghi có kiểm tra revision trong một câu lệnh:

```sql
UPDATE room_states
SET data = $data, schema_ver = $ver, revision = revision + 1, updated_from = $device, updated_at = now()
WHERE user_id = $uid AND (revision = $baseRevision OR $force)
RETURNING revision, updated_at;
-- 0 dòng → đọc bản hiện tại, trả 409 REVISION_CONFLICT
-- chưa có dòng và baseRevision = 0 → INSERT revision = 1
```

### 3.4 `usage_sessions`

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| id | uuid | Không | | PK, client sinh; gửi lại → upsert |
| client_id | varchar(64) | Không | | Id ẩn danh của trình duyệt |
| user_id | uuid | Có | | FK → users.id, `ON DELETE SET NULL` |
| started_at | timestamptz | Không | | |
| ended_at | timestamptz | Có | | NULL = chưa kết thúc |
| setup_ms | int | Có | | ≥ 0; KPI thiết lập < 15 giây |
| interaction_count | int | Không | 0 | ≥ 0 |
| visited_study | boolean | Không | false | từ `sessions[].visited` |
| visited_bed | boolean | Không | false | từ `sessions[].visited` |
| visited_out | boolean | Không | false | PRD 4.2 dùng `usage_sessions.visited_out` |
| sleep_timer_set | boolean | Không | false | PRD 4.2 `sleep_timer_*` |
| sleep_timer_completed | boolean | Không | false | PRD 4.2 `sleep_timer_*` |

Index: `(client_id, started_at)`, `(user_id, started_at)`, `(started_at)`.

Ghi chú: `user_id` NULL khi Khách; gắn khi gửi lô kèm access token; đặt NULL khi xóa tài khoản (UC.11) nhờ `ON DELETE SET NULL` — khớp đặc tả UC.11 (“số liệu telemetry được giữ nhưng tách khỏi tài khoản”).

### 3.5 `pomodoro_sessions`

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| id | uuid | Không | | PK, client sinh; upsert |
| usage_session_id | uuid | Không | | FK → usage_sessions.id, `ON DELETE CASCADE` |
| mode | varchar(8) | Không | | `CHECK (mode IN ('focus','break'))`; Nghỉ ngắn và Nghỉ dài (PRD v5.7) đều ghi `break` |
| planned_sec | int | Không | | > 0, theo nhịp học (Cổ điển: focus 1500, nghỉ ngắn 300, nghỉ dài 900; Tùy chỉnh 60–7200) |
| started_at | timestamptz | Không | | API `pomodoros[].startedAt` |
| ended_at | timestamptz | Có | | API `pomodoros[].endedAt` |
| outcome | varchar(12) | Không | | `CHECK (outcome IN ('completed','reset','abandoned'))` |

Index: `(usage_session_id)`.

Ý nghĩa `outcome` (PRD Tính năng G): `completed` — hết giờ; `reset` — người dùng bấm Đặt lại; `abandoned` — phiên đang chạy khi tải lại hoặc đóng tab (gửi trong lô lúc rời trang bằng `fetch keepalive`, N10).

### 3.6 `client_errors`

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| id | bigserial | Không | | PK |
| usage_session_id | uuid | Không | | FK → usage_sessions.id, `ON DELETE CASCADE` |
| kind | varchar(32) | Không | | `CHECK (kind IN ('audio_context_create','audio_context_resume','storage_write'))` |
| message | varchar(500) | Có | | API `errors[].message ≤ 500` |
| occurred_at | timestamptz | Không | | |

Index: `(usage_session_id)`, `(occurred_at)`.
`UNIQUE (usage_session_id, kind, occurred_at)` để gửi trùng lô không ghi trùng lỗi (API không gửi id cho lỗi).

### 3.7 `item_types` (danh mục đồ vật — có seeder)

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| code | varchar(16) | Không | | PK; trùng `Item.type` (API Phụ lục A) |
| name | varchar(40) | Không | | Tên hiển thị |
| description | varchar(80) | Có | | Mô tả âm thanh/công dụng (`sub` trong prototype) |
| item_group | varchar(8) | Không | | `CHECK (item_group IN ('sound','decor','desk'))` |
| width, height | smallint | Không | | > 0; kích thước theo hệ 320×180 |
| in_study | boolean | Không | false | Dùng được ở Phòng học |
| in_bed | boolean | Không | false | Dùng được ở Phòng ngủ |
| default_vol | real | Có | | 0–1; chỉ đồ phát âm thanh |
| removable | boolean | Không | true | false với đèn bàn, ly cà phê (BR-03) |
| price | integer | Không | 0 | ≥ 0; giá bằng coin, 0 = miễn phí (PRD BR-14) |
| sort_order | smallint | Không | | UNIQUE; thứ tự hiển thị |

Dữ liệu seeder (lấy nguyên từ hằng số `TYPES`, `STUDY_TYPES`, `BED_ITEM_TYPES` của prototype):

| sort | code | name | group | w×h | Phòng học | Phòng ngủ | default_vol | description |
|---|---|---|---|---|---|---|---|---|
| 1 | tv | Tivi cũ | sound | 26×26 | ✓ | | 0.35 | Tiếng rè nhiễu sóng |
| 2 | cat | Mèo ngủ | sound | 24×13 | ✓ | ✓ | 0.6 | Tiếng mèo rù rù |
| 3 | clock | Đồng hồ Pomodoro | sound | 24×12 | ✓ | ✓ | 0.4 | Đếm giờ học, có tiếng tích tắc |
| 4 | radio | Radio | sound | 20×12 | | ✓ | 0.5 | Nhạc Lo-fi |
| 5 | diffuser | Máy xông tinh dầu | sound | 14×16 | | ✓ | 0.4 | Tiếng bọt nước |
| 6 | vinyl | Đĩa than | sound | 26×16 | | ✓ | 0.5 | Nhạc chậm, có tiếng rè đĩa |
| 7 | musicbox | Hộp nhạc | sound | 14×16 | | ✓ | 0.45 | Nhạc chuông nhẹ |
| 8 | fan | Quạt bàn | sound | 18×22 | | ✓ | 0.35 | Tiếng quạt gió |
| 9 | bigplant | Chậu cây lớn | decor | 24×50 | ✓ | ✓ | | |
| 10 | catbed | Giường mèo | decor | 30×10 | | ✓ | | |
| 11 | plant | Chậu cây | decor | 12×16 | ✓ | ✓ | | |
| 12 | cactus | Xương rồng | decor | 10×14 | ✓ | ✓ | | |
| 13 | books | Chồng sách | decor | 14×10 | ✓ | ✓ | | |
| 14 | frame | Khung ảnh | decor | 14×12 | ✓ | ✓ | | |
| 15 | candle | Nến | decor | 6×12 | ✓ | ✓ | | |
| 16 | catsit | Mèo ngồi | decor | 32×28 | ✓ | ✓ | | |
| 17 | lamp | Đèn bàn | desk | 20×24 | ✓ | | | Chiếu sáng bàn học |
| 18 | cup | Ly cà phê | desk | 12×14 | ✓ | | | Đồ trang trí trên bàn |

`removable = false` cho `lamp`, `cup`; còn lại `true`. `price`: `cactus`, `frame`, `catbed` 50; `fan`, `tv`, `catsit` 150; `vinyl`, `musicbox` 300; còn lại 0.

### 3.8 `scenes` (khung cảnh Sân vườn — có seeder)

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| code | varchar(16) | Không | | PK; trùng `out.scene` (API Phụ lục A) |
| name | varchar(40) | Không | | |
| description | varchar(80) | Không | | Mô tả âm nền |
| is_default | boolean | Không | false | Đúng một dòng true (partial unique index `WHERE is_default`) |
| sort_order | smallint | Không | | UNIQUE |

Dữ liệu seeder (hằng số `SCENES` của prototype; mặc định theo `DEFAULT_STATE`):

| sort | code | name | is_default | description |
|---|---|---|---|---|
| 1 | city | Thành phố | | Tiếng xe cộ buổi tối |
| 2 | forest | Khu rừng | ✓ | Tiếng gió và chim hót |
| 3 | beach | Bãi biển | | Tiếng sóng biển và hải âu |
| 4 | glacier | Núi băng | | Tiếng suối chảy |
| 5 | hill | Đồi ven biển | | Tiếng gió và sóng xa |

### 3.9 `coin_entries` (sổ coin, PRD v6.24)

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| id | uuid | Không | gen_random_uuid() | PK |
| user_id | uuid | Không | | FK users, ON DELETE CASCADE |
| amount | integer | Không | | Dương khi cộng, âm khi mua |
| reason | varchar(8) | Không | | `focus` (amount > 0) hoặc `purchase` (amount < 0), có CHECK |
| ref_id | varchar(36) | Không | | id phiên Pomodoro hoặc mã đồ vật |
| occurred_at | timestamptz | Không | | Lúc phiên Focus kết thúc / lúc mua |
| created_at | timestamptz | Không | now() | |

UNIQUE (user_id, reason, ref_id): mỗi phiên cộng một lần, mỗi món mua một lần. Index (user_id, occurred_at). Số dư = tổng `amount`, không lưu riêng.

### 3.10 `user_items` (đồ vật đã mua, PRD v6.24)

| Cột | Kiểu | Null | Mặc định | Ràng buộc / ghi chú |
|---|---|---|---|---|
| user_id | uuid | Không | | PK cùng item_code; FK users, ON DELETE CASCADE |
| item_code | varchar(16) | Không | | FK item_types(code), ON DELETE RESTRICT |
| acquired_at | timestamptz | Không | now() | |

Migration `20261229090000_shop` điền giá cho các đồ vật đã có trong bảng (bản triển khai không chạy lại seeder) và tặng sẵn 8 món có giá cho mọi tài khoản đang có (BR-16).

## 4. Ánh xạ API ↔ bảng

| Endpoint | Bảng | Use case |
|---|---|---|
| POST /auth/register | users (INSERT), refresh_tokens (INSERT) | UC.08 |
| POST /auth/login | users (đọc, cập nhật last_login_at), refresh_tokens (INSERT) | UC.08 |
| POST /auth/refresh | refresh_tokens (thu hồi cũ, INSERT mới; dùng lại → thu hồi cả family) | UC.09 |
| POST /auth/logout | refresh_tokens (thu hồi) | UC.11 |
| GET / PATCH /me | users | UC.11 |
| DELETE /me | users (DELETE → cascade refresh_tokens, room_states; usage_sessions.user_id = NULL) | UC.11 |
| GET / PUT /room-state | room_states | UC.09 (PUT kích hoạt bởi UC.02–UC.04) |
| POST /telemetry/batch | usage_sessions, pomodoro_sessions, client_errors (upsert); coin_entries (INSERT khi xong Focus) | UC.05, UC.06 (include Ghi nhận số liệu sử dụng), UC.03, UC.10 |
| GET /catalog/items | item_types (lọc `in_study`/`in_bed`, `item_group`) | UC.07 |
| GET /catalog/scenes | scenes | UC.07 |
| GET /me/stats | pomodoro_sessions ⨝ usage_sessions (lọc `user_id`) | UC.10 |
| GET /me/wallet | coin_entries (tổng amount), user_items | UC.13 |
| POST /me/items | users (khóa dòng), item_types, coin_entries, user_items (INSERT) | UC.13 |
| GET /health | `SELECT 1` | — (vận hành) |

Use case không đọc/ghi bảng trực tiếp: UC.01, UC.12 (chỉ phía trình duyệt); UC.02 – UC.04 ghi LocalStorage, lên `room_states.data` gián tiếp qua UC.09.

## 5. Truy vấn KPI (PRD 4)

```sql
-- North Star: thời lượng phiên trung bình (phút)
SELECT avg(extract(epoch FROM ended_at - started_at)) / 60 FROM usage_sessions WHERE ended_at IS NOT NULL;

-- Thời gian thiết lập trung bình (ms), mục tiêu < 15000
SELECT avg(setup_ms) FROM usage_sessions WHERE setup_ms IS NOT NULL;

-- Tỷ lệ hoàn thành Pomodoro focus, mục tiêu ≥ 70%
SELECT avg((outcome = 'completed')::int) FROM pomodoro_sessions WHERE mode = 'focus';

-- Tỷ lệ phiên có lỗi Audio Context, mục tiêu < 0,05%
SELECT count(DISTINCT e.usage_session_id)::float / nullif((SELECT count(*) FROM usage_sessions), 0)
FROM client_errors e WHERE e.kind LIKE 'audio_context_%';

-- Tỷ lệ ghé Sân vườn / phiên ngủ chạy hết
SELECT avg(visited_out::int), avg(sleep_timer_completed::int) FILTER (WHERE sleep_timer_set) FROM usage_sessions;

-- Retention D7 theo client_id (thay 7 bằng 30 cho D30)
WITH first AS (SELECT client_id, min(started_at)::date AS d0 FROM usage_sessions GROUP BY client_id)
SELECT avg((EXISTS (SELECT 1 FROM usage_sessions s WHERE s.client_id = f.client_id
                     AND s.started_at::date = f.d0 + 7))::int)
FROM first f WHERE f.d0 <= current_date - 7;

-- GET /me/stats (dùng cho UC.10 – StatsService.layThongKe): tổng trong khoảng [$from, $to] (ngày theo múi giờ $tz) của một người dùng
SELECT
  coalesce(sum(extract(epoch FROM p.ended_at - p.started_at))
           FILTER (WHERE p.mode = 'focus' AND p.ended_at IS NOT NULL), 0)::int / 60 AS focus_minutes,
  count(*) FILTER (WHERE p.mode = 'focus' AND p.outcome = 'completed')        AS pomodoro_completed,
  count(*) FILTER (WHERE p.mode = 'focus')                                    AS pomodoro_started
FROM pomodoro_sessions p
JOIN usage_sessions u ON u.id = p.usage_session_id
WHERE u.user_id = $uid
  AND (p.started_at AT TIME ZONE $tz)::date BETWEEN $from AND $to;
-- daily: cùng điều kiện, GROUP BY (p.started_at AT TIME ZONE $tz)::date, ghép với generate_series($from, $to, '1 day') để có cả ngày bằng 0
-- sessions: count(*) FROM usage_sessions WHERE user_id = $uid AND (started_at AT TIME ZONE $tz)::date BETWEEN $from AND $to
```

## 6. Lưu giữ & migration

- Migration bằng `prisma migrate`; chỉ thêm cột/bảng, xóa cột ở lần phát hành sau (ARCHITECTURE 4.2).
- Đổi cấu trúc RoomState: tăng `schemaVer`, thêm bước migrate trong `shared/`; server migrate khi đọc, không migrate hàng loạt.
- Seeder `backend/prisma/seed.ts` đọc `shared/src/catalog.ts` (cùng nguồn với engine — DRY) và `upsert` theo `code`, nên chạy lại không trùng; khai báo trong `package.json` (`"prisma": { "seed": … }`).
- Lệnh: `npx prisma migrate dev` (máy dev, tạo migration), `npx prisma migrate deploy` (staging/production), `npx prisma db seed` (nạp danh mục; tự chạy sau `migrate reset`).

## 7. Lịch sử thay đổi

| Ngày | Thay đổi |
|---|---|
| 08/11/2026 | Bản nháp đầu. |
| 10–13/11/2026 | Thêm bảng danh mục, seeder, truy vấn trang Thống kê; ánh xạ lớp thực thể ↔ bảng; ERD vẽ lại trong drawio. Duyệt ở buổi họp 13/11. |
| 14/11/2026 | Rút gọn: bỏ mục "Câu hỏi cần duyệt" (đã duyệt 13/11) và việc dọn dữ liệu hằng đêm (không làm trong đồ án). |
| 15/11/2026 | Thống nhất với PRD v5.7–v5.8: `pomodoro_sessions.mode` ghi `break` cho cả nghỉ ngắn và nghỉ dài, `planned_sec` theo nhịp học; không đổi bảng, cột. |
| 29/12/2026 | Thêm `coin_entries`, `user_items`, cột `item_types.price` cho cửa hàng coin (PRD v6.24). |
