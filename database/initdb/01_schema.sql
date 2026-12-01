-- =====================================================================
--  Auto audio guide – Chùa Linh Ứng – PostgreSQL 16
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- dùng cho crypt() của tài khoản admin

CREATE TYPE account_role AS ENUM ('admin', 'staff');
CREATE TYPE poi_category AS ENUM ('gate', 'statue', 'hall', 'garden', 'viewpoint', 'other');

-- ---------- Tài khoản admin ----------
CREATE TABLE accounts (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  role          account_role NOT NULL,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------- Ngôn ngữ ----------
CREATE TABLE languages (
  code      VARCHAR(5) PRIMARY KEY,
  name      VARCHAR(50) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- ---------- POI (điểm tham quan) ----------
CREATE TABLE pois (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code             VARCHAR(40)  NOT NULL UNIQUE,
  category         poi_category NOT NULL DEFAULT 'other',
  latitude         NUMERIC(9,6) NOT NULL CHECK (latitude  BETWEEN -90  AND 90),
  longitude        NUMERIC(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  trigger_radius_m INT          NOT NULL DEFAULT 10 CHECK (trigger_radius_m > 0),
  priority         INT          NOT NULL DEFAULT 0,   -- geofence: POI ưu tiên cao hơn được chọn khi chồng vùng
  image_url        TEXT,
  map_url          TEXT,                              -- link Google Maps / chỉ đường cho CMS
  sort_order       INT          NOT NULL DEFAULT 0,
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_pois_active ON pois (is_active, priority DESC);

CREATE TABLE poi_translations (
  poi_id             BIGINT      NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
  language_code      VARCHAR(5)  NOT NULL REFERENCES languages(code),
  title              VARCHAR(200) NOT NULL,
  short_description  TEXT,
  narration_text     TEXT        NOT NULL,
  audio_url          TEXT,                       -- /audio/xxx.wav (sinh bởi Gemini TTS hoặc upload tay)
  is_auto_translated BOOLEAN     NOT NULL DEFAULT FALSE,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (poi_id, language_code)
);

-- ---------- Tuyến tham quan ----------
CREATE TABLE tours (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code             VARCHAR(30) NOT NULL UNIQUE,
  duration_minutes INT NOT NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE tour_translations (
  tour_id       BIGINT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  language_code VARCHAR(5) NOT NULL REFERENCES languages(code),
  name          VARCHAR(200) NOT NULL,
  description   TEXT,
  PRIMARY KEY (tour_id, language_code)
);
CREATE TABLE tour_pois (
  tour_id    BIGINT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  poi_id     BIGINT NOT NULL REFERENCES pois(id)  ON DELETE CASCADE,
  stop_order INT    NOT NULL CHECK (stop_order > 0),
  PRIMARY KEY (tour_id, poi_id)
);

-- ---------- Người dùng ẩn danh (không cần đăng nhập) ----------
CREATE TABLE app_sessions (
  device_id  VARCHAR(64) PRIMARY KEY,
  lang       VARCHAR(5),
  platform   VARCHAR(20),
  first_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Lượt nghe thuyết minh ----------
CREATE TABLE poi_listens (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  poi_id        BIGINT NOT NULL REFERENCES pois(id) ON DELETE CASCADE,
  language_code VARCHAR(5) NOT NULL,
  device_id     VARCHAR(64),
  source        VARCHAR(10) NOT NULL DEFAULT 'manual',   -- auto (geofence) | manual
  duration_ms   INT     NOT NULL DEFAULT 0,              -- thời lượng đã nghe (cho analytics)
  completed     BOOLEAN NOT NULL DEFAULT FALSE,           -- nghe hết bản thuyết minh
  client_id     VARCHAR(48) UNIQUE,                       -- id phía client, chống ghi trùng
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_listens_poi ON poi_listens (poi_id, language_code);
CREATE INDEX idx_listens_time ON poi_listens (created_at);

-- ---------- Tuyến di chuyển ẩn danh (analytics) ----------
CREATE TABLE location_tracks (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_id   VARCHAR(64) NOT NULL,
  latitude    NUMERIC(9,6) NOT NULL,
  longitude   NUMERIC(9,6) NOT NULL,
  accuracy    NUMERIC(8,2),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tracks_time ON location_tracks (recorded_at);
CREATE INDEX idx_tracks_device ON location_tracks (device_id, recorded_at);

-- ---------- Hàng đợi job (dịch nội dung / tổng hợp TTS) ----------
-- API chỉ ghi job rồi trả kết quả ngay; worker lấy job và gọi narration-service.
CREATE TABLE job_queue (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type         VARCHAR(40) NOT NULL,
  payload      JSONB       NOT NULL DEFAULT '{}'::jsonb,
  status       VARCHAR(12) NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  attempts     INT         NOT NULL DEFAULT 0,
  max_attempts INT         NOT NULL DEFAULT 3,
  dedupe_key   VARCHAR(120),                       -- tránh xếp trùng 1 việc đang chờ
  last_error   TEXT,
  run_after    TIMESTAMPTZ NOT NULL DEFAULT now(), -- retry lùi giờ
  locked_at    TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_job_queue_pick ON job_queue (status, run_after);
CREATE UNIQUE INDEX idx_job_queue_dedupe ON job_queue (dedupe_key) WHERE dedupe_key IS NOT NULL;


DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='order_status') THEN CREATE TYPE order_status AS ENUM ('pending','paid','used','cancelled'); END IF; END $$;
CREATE TABLE IF NOT EXISTS services (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, code VARCHAR(30) NOT NULL UNIQUE, unit_price NUMERIC(12,0) NOT NULL, is_active BOOLEAN NOT NULL DEFAULT TRUE);
CREATE TABLE IF NOT EXISTS service_translations (service_id BIGINT REFERENCES services(id) ON DELETE CASCADE, language_code VARCHAR(5) REFERENCES languages(code), name VARCHAR(150) NOT NULL, description TEXT, unit VARCHAR(50), PRIMARY KEY(service_id,language_code));
CREATE TABLE IF NOT EXISTS orders (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, order_code VARCHAR(20) UNIQUE NOT NULL, qr_token VARCHAR(40) UNIQUE NOT NULL, device_id VARCHAR(64), service_id BIGINT REFERENCES services(id), quantity INT NOT NULL, unit_price NUMERIC(12,0) NOT NULL, total_amount NUMERIC(12,0) NOT NULL, customer_name VARCHAR(100) NOT NULL, customer_phone VARCHAR(20) NOT NULL, visit_date DATE NOT NULL, note TEXT, status order_status NOT NULL DEFAULT 'pending', payment_method VARCHAR(30) NOT NULL DEFAULT 'bank_transfer', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), paid_at TIMESTAMPTZ, confirmed_by BIGINT REFERENCES accounts(id), used_at TIMESTAMPTZ, checked_by BIGINT REFERENCES accounts(id), customer_deleted_at TIMESTAMPTZ);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_deleted_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_device ON orders(device_id);
CREATE INDEX IF NOT EXISTS idx_orders_paid ON orders(paid_at);
