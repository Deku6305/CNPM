-- Chạy thủ công một lần trên database đã tồn tại (initdb chỉ chạy khi tạo volume mới).
-- 1) Thêm bảng hàng đợi job  2) Bỏ cột QR không còn dùng.
BEGIN;

CREATE TABLE IF NOT EXISTS job_queue (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type         VARCHAR(40) NOT NULL,
  payload      JSONB       NOT NULL DEFAULT '{}'::jsonb,
  status       VARCHAR(12) NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  attempts     INT         NOT NULL DEFAULT 0,
  max_attempts INT         NOT NULL DEFAULT 3,
  dedupe_key   VARCHAR(120),
  last_error   TEXT,
  run_after    TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_at    TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_job_queue_pick ON job_queue (status, run_after);
CREATE UNIQUE INDEX IF NOT EXISTS idx_job_queue_dedupe ON job_queue (dedupe_key) WHERE dedupe_key IS NOT NULL;

DROP INDEX IF EXISTS idx_pois_qr;
ALTER TABLE pois DROP COLUMN IF EXISTS qr_token;

COMMIT;
