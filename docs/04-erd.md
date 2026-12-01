# 04 – Thiết kế cơ sở dữ liệu (ERD)

Cơ sở dữ liệu: **PostgreSQL 16** (extension `pgcrypto`). Nguồn: `database/initdb/01_schema.sql`
+ migration `2026-11-16_job_queue_and_remove_qr.sql` (đã bỏ cột `qr_token` khỏi `pois`).

## 1. Sơ đồ ERD

```mermaid
erDiagram
    LANGUAGES {
        varchar code PK
        varchar name
        boolean is_active
    }
    ACCOUNTS {
        bigint id PK
        varchar email
        text password_hash
        varchar full_name
        account_role role
        boolean is_active
        timestamptz created_at
    }
    POIS {
        bigint id PK
        varchar code
        poi_category category
        numeric latitude
        numeric longitude
        int trigger_radius_m
        int priority
        text image_url
        text map_url
        int sort_order
        boolean is_active
        timestamptz created_at
    }
    POI_TRANSLATIONS {
        bigint poi_id PK
        varchar language_code PK
        varchar title
        text short_description
        text narration_text
        text audio_url
        boolean is_auto_translated
        timestamptz updated_at
    }
    TOURS {
        bigint id PK
        varchar code
        int duration_minutes
        boolean is_active
    }
    TOUR_TRANSLATIONS {
        bigint tour_id PK
        varchar language_code PK
        varchar name
        text description
    }
    TOUR_POIS {
        bigint tour_id PK
        bigint poi_id PK
        int stop_order
    }
    APP_SESSIONS {
        varchar device_id PK
        varchar lang
        varchar platform
        timestamptz first_seen
        timestamptz last_seen
    }
    POI_LISTENS {
        bigint id PK
        bigint poi_id FK
        varchar language_code
        varchar device_id
        varchar source
        int duration_ms
        boolean completed
        varchar client_id
        timestamptz created_at
    }
    LOCATION_TRACKS {
        bigint id PK
        varchar device_id
        numeric latitude
        numeric longitude
        numeric accuracy
        timestamptz recorded_at
    }
    JOB_QUEUE {
        bigint id PK
        varchar type
        jsonb payload
        varchar status
        int attempts
        int max_attempts
        varchar dedupe_key
        text last_error
        timestamptz run_after
        timestamptz locked_at
        timestamptz created_at
        timestamptz updated_at
    }

    LANGUAGES ||--o{ POI_TRANSLATIONS : "ngôn ngữ của bản dịch"
    POIS ||--o{ POI_TRANSLATIONS : "có bản dịch"
    LANGUAGES ||--o{ TOUR_TRANSLATIONS : "ngôn ngữ của bản dịch"
    TOURS ||--o{ TOUR_TRANSLATIONS : "có bản dịch"
    POIS ||--o{ TOUR_POIS : "nằm trong tuyến"
    TOURS ||--o{ TOUR_POIS : "gồm các điểm dừng"
    POIS ||--o{ POI_LISTENS : "phát sinh lượt nghe"
```

Bản PlantUML đầy đủ (xuất PNG/SVG để chèn báo cáo): [diagrams/erd.puml](diagrams/erd.puml)

## 2. Quan hệ

| Quan hệ | Bản số | Khoá ngoại | Hành vi xoá |
|---|---|---|---|
| `languages` – `poi_translations` | 1 : N | `poi_translations.language_code` | Không cascade (ngôn ngữ là danh mục) |
| `pois` – `poi_translations` | 1 : N | `poi_translations.poi_id` | `ON DELETE CASCADE` |
| `languages` – `tour_translations` | 1 : N | `tour_translations.language_code` | Không cascade |
| `tours` – `tour_translations` | 1 : N | `tour_translations.tour_id` | `ON DELETE CASCADE` |
| `pois` – `tour_pois` | 1 : N | `tour_pois.poi_id` | `ON DELETE CASCADE` |
| `tours` – `tour_pois` | 1 : N | `tour_pois.tour_id` | `ON DELETE CASCADE` |
| `pois` – `poi_listens` | 1 : N | `poi_listens.poi_id` | `ON DELETE CASCADE` |

**Quan hệ logic (không khai báo FK, cố ý để ghi log nhẹ):**
- `poi_listens.language_code` ↔ `languages.code`: bản ghi lịch sử vẫn giữ được nếu ngôn ngữ bị tắt.
- `poi_listens.device_id` ↔ `app_sessions.device_id`: cùng một thiết bị ẩn danh, không ràng buộc để tránh chặn ghi lượt nghe.
- `location_tracks.device_id`: toạ độ ẩn danh, không liên kết tài khoản.
- `job_queue` độc lập: payload JSONB tự mô tả (`{poiId, lang}`), tránh phụ thuộc cứng vào bảng nội dung.

## 3. Từ điển dữ liệu

### 3.1. `accounts` – tài khoản quản trị

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT | PK, identity | Khoá chính |
| `email` | VARCHAR(150) | NOT NULL, UNIQUE | Tên đăng nhập |
| `password_hash` | TEXT | NOT NULL | `crypt(password, gen_salt('bf'))` – bcrypt |
| `full_name` | VARCHAR(100) | NOT NULL | Tên hiển thị |
| `role` | `account_role` | NOT NULL | Enum hiện chỉ có `admin` |
| `is_active` | BOOLEAN | DEFAULT TRUE | Khoá tài khoản |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | |

### 3.2. `languages` – danh mục ngôn ngữ

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `code` | VARCHAR(5) | PK | `vi`, `en`, `zh`, `ko`, `ja`, `fr` |
| `name` | VARCHAR(50) | NOT NULL | Tên hiển thị |
| `is_active` | BOOLEAN | DEFAULT TRUE | Bật/tắt ngôn ngữ |

### 3.3. `pois` – điểm tham quan

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT | PK | |
| `code` | VARCHAR(40) | NOT NULL, UNIQUE | Mã chuẩn hoá, ví dụ `CONG_TAM_QUAN` |
| `category` | `poi_category` | DEFAULT `other` | `gate`, `statue`, `hall`, `garden`, `viewpoint`, `other` |
| `latitude` | NUMERIC(9,6) | NOT NULL, CHECK −90…90 | Vĩ độ |
| `longitude` | NUMERIC(9,6) | NOT NULL, CHECK −180…180 | Kinh độ |
| `trigger_radius_m` | INT | DEFAULT 10, CHECK > 0 | Bán kính kích hoạt (m); API cho phép 5–2000 |
| `priority` | INT | DEFAULT 0 | Vùng chồng nhau chọn priority cao hơn |
| `image_url` | TEXT | | Ảnh đại diện POI |
| `map_url` | TEXT | | Link Google Maps / chỉ đường |
| `sort_order` | INT | DEFAULT 0 | Thứ tự trong danh sách |
| `is_active` | BOOLEAN | DEFAULT TRUE | Ẩn khỏi app khách |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | |

Index: `idx_pois_active (is_active, priority DESC)`.

### 3.4. `poi_translations` – bản dịch & thuyết minh

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `poi_id` | BIGINT | PK, FK → `pois.id` CASCADE | |
| `language_code` | VARCHAR(5) | PK, FK → `languages.code` | Khoá chính ghép (POI, ngôn ngữ) |
| `title` | VARCHAR(200) | NOT NULL | Tiêu đề POI |
| `short_description` | TEXT | | Một dòng mô tả |
| `narration_text` | TEXT | NOT NULL | Nội dung đọc (8–10 câu) |
| `audio_url` | TEXT | | `/audio/poi_<id>_<lang>.wav` do TTS sinh hoặc upload |
| `is_auto_translated` | BOOLEAN | DEFAULT FALSE | Đánh dấu bản dịch máy, cần duyệt |
| `updated_at` | TIMESTAMPTZ | DEFAULT now() | |

### 3.5. `tours` / `tour_translations` / `tour_pois` – tuyến tham quan

| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `tours` | `id` PK, `code` UNIQUE, `duration_minutes`, `is_active` | Tuyến mẫu 45 phút |
| `tour_translations` | `(tour_id, language_code)` PK, `name`, `description` | Tên/mô tả tuyến theo ngôn ngữ |
| `tour_pois` | `(tour_id, poi_id)` PK, `stop_order` CHECK > 0 | Thứ tự điểm dừng; 1 POI chỉ xuất hiện 1 lần trong tuyến |

### 3.6. `app_sessions` – phiên thiết bị ẩn danh

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `device_id` | VARCHAR(64) PK | Sinh phía client, không gắn tài khoản |
| `lang` | VARCHAR(5) | Ngôn ngữ đang dùng |
| `platform` | VARCHAR(20) | `ios` / `android` / `web` |
| `first_seen` | TIMESTAMPTZ | Lần đầu |
| `last_seen` | TIMESTAMPTZ | Heartbeat 30 giây; "online" = trong 30 giây gần nhất |

### 3.7. `poi_listens` – lượt nghe

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT | PK | |
| `poi_id` | BIGINT | NOT NULL, FK → `pois` CASCADE | |
| `language_code` | VARCHAR(5) | NOT NULL | Ngôn ngữ đã nghe |
| `device_id` | VARCHAR(64) | | Thiết bị ẩn danh |
| `source` | VARCHAR(10) | DEFAULT `manual` | `auto` (geofence) hoặc `manual` |
| `duration_ms` | INT | DEFAULT 0 | Thời lượng thực nghe |
| `completed` | BOOLEAN | DEFAULT FALSE | Nghe hết bản thuyết minh |
| `client_id` | VARCHAR(48) | UNIQUE | Chống ghi trùng khi app gửi lại |
| `created_at` | TIMESTAMPTZ | DEFAULT now() | |

Index: `idx_listens_poi (poi_id, language_code)`, `idx_listens_time (created_at)`.

### 3.8. `location_tracks` – tuyến di chuyển ẩn danh

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `id` | BIGINT PK | |
| `device_id` | VARCHAR(64) NOT NULL | Cùng `deviceId` của phiên |
| `latitude` / `longitude` | NUMERIC(9,6) | Không CHECK để ghi nhanh; API lọc toạ độ hợp lệ |
| `accuracy` | NUMERIC(8,2) | Sai số mét |
| `recorded_at` | TIMESTAMPTZ | Thời điểm ghi nhận |

Index: `idx_tracks_time`, `idx_tracks_device (device_id, recorded_at)`. Heatmap gom ô ~110 m bằng `round(lat,3), round(lng,3)`.

### 3.9. `job_queue` – hàng đợi dịch/TTS

| Cột | Kiểu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | BIGINT | PK | |
| `type` | VARCHAR(40) | NOT NULL | `poi.translate`, `poi.tts` |
| `payload` | JSONB | DEFAULT `{}` | `{poiId, lang}` |
| `status` | VARCHAR(12) | CHECK: `pending` / `processing` / `done` / `failed` | |
| `attempts` / `max_attempts` | INT | DEFAULT 0 / 3 | TTS đặt tối đa 5 |
| `dedupe_key` | VARCHAR(120) | UNIQUE một phần (khi NOT NULL) | `translate:<poiId>:<lang>`, `tts:<poiId>:<lang>` |
| `last_error` | TEXT | | Lỗi gần nhất |
| `run_after` | TIMESTAMPTZ | DEFAULT now() | Retry lùi giờ |
| `locked_at` | TIMESTAMPTZ | | Worker giữ job |
| `created_at` / `updated_at` | TIMESTAMPTZ | DEFAULT now() | |

Index: `idx_job_queue_pick (status, run_after)` phục vụ `FOR UPDATE SKIP LOCKED`;
`idx_job_queue_dedupe` unique trên `dedupe_key` (partial) tránh xếp trùng.

## 4. Ràng buộc nghiệp vụ quan trọng

1. **Bản dịch tiếng Việt là bắt buộc** khi tạo POI mới (`parseTranslations` yêu cầu `requireVietnamese`).
2. **Bán kính 5–2000 m**, **priority kẹp 0–100**, toạ độ phải hợp lệ (validate ở service, không chỉ DB).
3. **Mã POI** được chuẩn hoá: chữ hoa, chỉ `A–Z`, `0–9`, `_`, tối đa 40 ký tự.
4. **Chống trùng lượt nghe**: `client_id` UNIQUE + với `source='auto'` server bỏ qua nếu cùng thiết bị/POI/ngôn ngữ trong 30 giây.
5. **Audio chỉ sinh khi đã có đúng bản dịch ngôn ngữ đó** (`translation.language_code === lang`).
6. **Job dịch/TTS** có `dedupe_key` nên bấm nhiều lần không tạo nhiều job; worker retry lùi 30 giây × số lần.
7. **Xoá POI** cascade bản dịch, tuyến liên quan và lịch sử lượt nghe của POI đó.
