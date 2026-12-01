-- =====================================================================
--  Auto audio guide – Chùa Linh Ứng – PostgreSQL 16
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- dùng cho crypt() của tài khoản admin

CREATE TYPE account_role AS ENUM ('admin');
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
