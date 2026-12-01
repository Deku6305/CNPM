// Truy vấn hàng đợi job trong PostgreSQL (không cần broker ngoài).
import { db } from '../configs/database.js';

const mapJob = (row) => ({
  id: Number(row.id), type: row.type, payload: row.payload,
  attempts: Number(row.attempts), maxAttempts: Number(row.max_attempts),
});

export const enqueue = async ({ type, payload = {}, dedupeKey = null, maxAttempts = 3, runAfter = null }) => {
  const { rows } = await db.query(
    `INSERT INTO job_queue (type, payload, dedupe_key, max_attempts, run_after)
     VALUES ($1, $2::jsonb, $3, $4, COALESCE($5::timestamptz, now()))
     ON CONFLICT DO NOTHING
     RETURNING id, type`,
    [type, JSON.stringify(payload), dedupeKey, Math.max(1, Math.min(10, Number(maxAttempts) || 3)), runAfter],
  );
  return rows[0] || null;
};

// Lấy 1 job sẵn sàng và khoá mềm bằng SKIP LOCKED để nhiều worker chạy song song an toàn
export const pickJob = async () => {
  const { rows } = await db.query(
    `UPDATE job_queue SET status = 'processing', locked_at = now(),
            attempts = attempts + 1, updated_at = now()
      WHERE id = (
        SELECT id FROM job_queue
         WHERE status = 'pending' AND run_after <= now()
         ORDER BY id
         FOR UPDATE SKIP LOCKED
         LIMIT 1
      )
      RETURNING id, type, payload, attempts, max_attempts`,
  );
  return rows[0] ? mapJob(rows[0]) : null;
};

export const markDone = async (id) => {
  await db.query(
    `UPDATE job_queue SET status = 'done', dedupe_key = NULL, last_error = NULL,
            locked_at = NULL, updated_at = now()
      WHERE id = $1`,
    [id],
  );
};

export const markFailed = async ({ id, error, retry, delaySec = 0 }) => {
  if (retry) {
    await db.query(
      `UPDATE job_queue SET status = 'pending', last_error = $2, locked_at = NULL,
              run_after = now() + ($3::int * interval '1 second'), updated_at = now()
        WHERE id = $1`,
      [id, String(error || '').slice(0, 1000), Math.max(0, Number(delaySec) || 0)],
    );
    return;
  }
  await db.query(
    `UPDATE job_queue SET status = 'failed', dedupe_key = NULL, last_error = $2,
            locked_at = NULL, updated_at = now()
      WHERE id = $1`,
    [id, String(error || '').slice(0, 1000)],
  );
};

// Trả job về pending nếu worker chết giữa chừng
export const requeueStale = async (minutes = 10) => {
  const { rowCount } = await db.query(
    `UPDATE job_queue SET status = 'pending', locked_at = NULL, updated_at = now()
      WHERE status = 'processing' AND locked_at < now() - ($1::int * interval '1 minute')`,
    [Math.max(1, Number(minutes) || 10)],
  );
  return rowCount;
};

export const stats = async () => {
  const { rows } = await db.query(
    `SELECT status, count(*)::int AS n FROM job_queue GROUP BY status`,
  );
  const counts = { pending: 0, processing: 0, done: 0, failed: 0 };
  for (const row of rows) counts[row.status] = Number(row.n);
  const { rows: [extra] } = await db.query(
    `SELECT count(*) FILTER (WHERE status = 'pending' AND run_after <= now())::int AS ready,
            COALESCE((max(extract(epoch FROM now() - created_at)) FILTER (WHERE status = 'pending'))::int, 0) AS "oldestPendingSec"
       FROM job_queue`,
  );
  return { counts, ready: extra.ready, oldestPendingSec: extra.oldestPendingSec };
};

export default { enqueue, pickJob, markDone, markFailed, requeueStale, stats };
