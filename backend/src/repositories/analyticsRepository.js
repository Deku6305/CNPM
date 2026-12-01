// Truy vấn analytics: lượt nghe có thời lượng, tuyến di chuyển ẩn danh, heatmap
import { db } from '../configs/database.js';

export const recordListen = async ({ poiId, lang, deviceId, source, durationMs, completed, clientId }) => {
  const { rows } = await db.query(
    `INSERT INTO poi_listens (poi_id, language_code, device_id, source, duration_ms, completed, client_id)
     VALUES ($1,$2,$3,COALESCE($4,'manual'),COALESCE($5,0),COALESCE($6,FALSE),$7)
     ON CONFLICT (client_id) DO NOTHING
     RETURNING id`,
    [
      poiId, lang, deviceId || null, source || 'manual',
      Math.max(0, Math.min(3600000, Number(durationMs) || 0)), Boolean(completed),
      clientId ? String(clientId).slice(0, 48) : null,
    ],
  );
  return rows[0] || null;
};

// Lượt nghe tự động gần nhất của cùng thiết bị/POI/ngôn ngữ (chống phát trùng phía server)
export const recentListen = async ({ poiId, lang, deviceId, windowMs = 30000 }) => {
  if (!deviceId) return null;
  const { rows } = await db.query(
    `SELECT id, created_at AS "createdAt"
       FROM poi_listens
      WHERE device_id = $1 AND poi_id = $2 AND language_code = $3
        AND created_at > now() - ($4::int * interval '1 millisecond')
      ORDER BY created_at DESC
      LIMIT 1`,
    [String(deviceId).slice(0, 64), poiId, lang, Math.max(0, Number(windowMs) || 30000)],
  );
  return rows[0] || null;
};

export const updateListenProgress = async ({ listenId, durationMs, completed }) => {
  const { rows } = await db.query(
    `UPDATE poi_listens
        SET duration_ms = GREATEST(duration_ms, COALESCE($2, 0)),
            completed = completed OR COALESCE($3, FALSE)
      WHERE id = $1 RETURNING id`,
    [listenId, Math.max(0, Number(durationMs) || 0), Boolean(completed)],
  );
  return rows[0] || null;
};

export const insertTracks = async (deviceId, points = []) => {
  if (!deviceId || !Array.isArray(points) || !points.length) return 0;
  const values = [];
  const params = [];
  let i = 1;
  for (const p of points.slice(0, 500)) {
    const lat = Number(p.lat ?? p.latitude);
    const lng = Number(p.lng ?? p.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    values.push(`($${i++},$${i++},$${i++},$${i++},COALESCE($${i++}::timestamptz, now()))`);
    params.push(String(deviceId).slice(0, 64), lat, lng, Number(p.accuracy) || null, p.at || null);
  }
  if (!values.length) return 0;
  await db.query(
    `INSERT INTO location_tracks (device_id, latitude, longitude, accuracy, recorded_at)
     VALUES ${values.join(',')}`,
    params,
  );
  return values.length;
};

export const listensHistory = async ({ days = 7, page = 1, size = 50 } = {}) => {
  const d = [7, 14, 30, 90].includes(Number(days)) ? Number(days) : 7;
  const p = Math.max(1, Number(page) || 1);
  const s = Math.min(200, Math.max(10, Number(size) || 50));
  const { rows } = await db.query(
    `SELECT l.id, l.poi_id, p.code AS poi_code, COALESCE(t.title, p.code) AS poi_title,
            l.language_code AS lang, l.source, l.duration_ms AS "durationMs", l.completed,
            l.device_id AS "deviceId", l.created_at AS "createdAt"
       FROM poi_listens l
       JOIN pois p ON p.id = l.poi_id
       LEFT JOIN poi_translations t ON t.poi_id = p.id AND t.language_code = 'vi'
      WHERE l.created_at >= now() - ($1::int * interval '1 day')
      ORDER BY l.created_at DESC
      LIMIT $2 OFFSET $3`,
    [d, s, (p - 1) * s],
  );
  const { rows: [count] } = await db.query(
    `SELECT count(*)::int AS total FROM poi_listens
      WHERE created_at >= now() - ($1::int * interval '1 day')`,
    [d],
  );
  return { page: p, size: s, total: count.total, rows };
};

export const stats = async () => {
  const { rows: [summary] } = await db.query(`
    SELECT
      (SELECT count(*) FROM app_sessions WHERE last_seen > now() - interval '30 seconds')::int AS online,
      (SELECT count(*) FROM app_sessions)::int AS visitors,
      (SELECT count(*) FROM app_sessions WHERE first_seen >= date_trunc('day', now()))::int AS "newToday",
      (SELECT count(*) FROM poi_listens)::int AS listens,
      (SELECT count(*) FROM location_tracks)::int AS "trackPoints",
      (SELECT count(*) FROM orders WHERE status = 'pending')::int AS pending,
      COALESCE((SELECT sum(total_amount) FROM orders WHERE status IN ('paid','used') AND paid_at >= ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')), 0)::float AS "revenueToday",
      COALESCE((SELECT sum(total_amount) FROM orders WHERE status IN ('paid','used')), 0)::float AS "revenueTotal"
  `);
  const { rows: onlineByLang } = await db.query(`
    SELECT COALESCE(lang, '?') AS lang, count(*)::int AS n
      FROM app_sessions
     WHERE last_seen > now() - interval '30 seconds'
     GROUP BY lang
  `);
  return { ...summary, onlineByLang };
};

export const listensByPoi = async () => {
  const { rows } = await db.query(`
    SELECT p.id, p.code, COALESCE(t.title, p.code) AS title,
           l.language_code AS lang, count(l.id)::int AS n
      FROM pois p
      LEFT JOIN poi_translations t ON t.poi_id = p.id AND t.language_code = 'vi'
      LEFT JOIN poi_listens l ON l.poi_id = p.id
     GROUP BY p.id, t.title, l.language_code
     ORDER BY p.id
  `);
  const result = new Map();
  for (const row of rows) {
    if (!result.has(row.id)) {
      result.set(row.id, { id: row.id, code: row.code, title: row.title, total: 0, byLang: {} });
    }
    if (row.lang) {
      result.get(row.id).byLang[row.lang] = Number(row.n);
      result.get(row.id).total += Number(row.n);
    }
  }
  return [...result.values()].sort((a, b) => b.total - a.total);
};

export const analytics = async ({ days = 7 } = {}) => {
  const d = [7, 14, 30, 90].includes(Number(days)) ? Number(days) : 7;
  const since = `now() - ($1::int * interval '1 day')`;

  const { rows: [summary] } = await db.query(
    `SELECT count(*)::int AS "totalListens",
            count(DISTINCT device_id)::int AS "uniqueDevices",
            COALESCE(round(avg(NULLIF(duration_ms,0)) / 1000.0)::int, 0) AS "avgDurationSec",
            COALESCE(round(100.0 * sum(CASE WHEN completed THEN 1 ELSE 0 END) / GREATEST(count(*),1))::int, 0) AS "completionRate"
       FROM poi_listens WHERE created_at >= ${since}`,
    [d],
  );

  const { rows: topPois } = await db.query(
    `SELECT p.id, p.code, COALESCE(t.title, p.code) AS title,
            count(l.id)::int AS total,
            COALESCE(round(avg(NULLIF(l.duration_ms,0)) / 1000.0)::int, 0) AS "avgDurationSec",
            COALESCE(round(100.0 * sum(CASE WHEN l.completed THEN 1 ELSE 0 END) / GREATEST(count(l.id),1))::int, 0) AS "completionRate"
       FROM pois p
       LEFT JOIN poi_translations t ON t.poi_id = p.id AND t.language_code = 'vi'
       LEFT JOIN poi_listens l ON l.poi_id = p.id AND l.created_at >= ${since}
      WHERE p.is_active
      GROUP BY p.id, t.title
      ORDER BY total DESC, p.id
      LIMIT 10`,
    [d],
  );

  const { rows: perDay } = await db.query(
    `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS total
       FROM poi_listens WHERE created_at >= ${since}
      GROUP BY 1 ORDER BY 1`,
    [d],
  );

  const { rows: perHour } = await db.query(
    `SELECT extract(hour FROM created_at)::int AS hour, count(*)::int AS total
       FROM poi_listens WHERE created_at >= ${since}
      GROUP BY 1 ORDER BY 1`,
    [d],
  );

  const { rows: byLang } = await db.query(
    `SELECT language_code AS lang, count(*)::int AS total
       FROM poi_listens WHERE created_at >= ${since}
      GROUP BY 1 ORDER BY 2 DESC`,
    [d],
  );

  // Heatmap: gom điểm GPS ẩn danh theo ô ~110 m
  const { rows: heatmap } = await db.query(
    `SELECT round(latitude::numeric, 3)::float8 AS lat,
            round(longitude::numeric, 3)::float8 AS lng,
            count(*)::int AS n
       FROM location_tracks
      WHERE recorded_at >= ${since}
      GROUP BY 1, 2
      ORDER BY n DESC
      LIMIT 400`,
    [d],
  );

  const { rows: [tracks] } = await db.query(
    `SELECT count(*)::int AS points, count(DISTINCT device_id)::int AS devices
       FROM location_tracks WHERE recorded_at >= ${since}`,
    [d],
  );

  return { days: d, summary, topPois, perDay, perHour, byLang, heatmap, tracks };
};

export default {
  recordListen, recentListen, updateListenProgress, insertTracks, listensHistory, analytics, stats, listensByPoi,
};
