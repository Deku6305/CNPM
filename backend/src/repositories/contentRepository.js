// Truy vấn nội dung (POI / bản dịch / tuyến). Toàn bộ SQL nằm ở tầng repository.
import { db } from '../configs/database.js';

const poiColumns = `p.id, p.code, p.category,
  p.latitude::float8 AS lat, p.longitude::float8 AS lng,
  p.trigger_radius_m AS radius, p.priority, p.image_url AS "imageUrl",
  p.map_url AS "mapUrl", p.sort_order AS "sortOrder",
  p.is_active AS "isActive"`;

export const listPois = async (lang = 'vi') => {
  const { rows } = await db.query(
    `SELECT ${poiColumns},
            COALESCE(t.title, te.title, tv.title) AS title,
            COALESCE(t.short_description, te.short_description, tv.short_description) AS short
       FROM pois p
       LEFT JOIN poi_translations t ON t.poi_id = p.id AND t.language_code = $1
       LEFT JOIN poi_translations te ON te.poi_id = p.id AND te.language_code = 'en'
       LEFT JOIN poi_translations tv ON tv.poi_id = p.id AND tv.language_code = 'vi'
      WHERE p.is_active
      ORDER BY p.priority DESC, p.sort_order, p.id`,
    [lang],
  );
  return rows;
};

export const listPoisWithTranslations = async () => {
  const { rows: pois } = await db.query(`SELECT ${poiColumns} FROM pois p ORDER BY p.sort_order, p.id`);
  const { rows: translations } = await db.query(
    `SELECT poi_id, language_code, title, short_description, narration_text, audio_url, is_auto_translated, updated_at
       FROM poi_translations ORDER BY poi_id, language_code`,
  );
  const byPoi = new Map();
  for (const t of translations) {
    if (!byPoi.has(t.poi_id)) byPoi.set(t.poi_id, []);
    byPoi.get(t.poi_id).push({
      languageCode: t.language_code, title: t.title, short: t.short_description,
      narration: t.narration_text, audioUrl: t.audio_url,
      autoTranslated: t.is_auto_translated, updatedAt: t.updated_at,
    });
  }
  return pois.map((p) => ({ ...p, translations: byPoi.get(p.id) || [] }));
};

export const getPoiById = async (id) => {
  const { rows } = await db.query(`SELECT ${poiColumns} FROM pois p WHERE p.id = $1`, [id]);
  if (!rows[0]) return null;
  const { rows: translations } = await db.query(
    `SELECT language_code, title, short_description, narration_text, audio_url, is_auto_translated, updated_at
       FROM poi_translations WHERE poi_id = $1 ORDER BY language_code`,
    [id],
  );
  return {
    ...rows[0],
    translations: translations.map((t) => ({
      languageCode: t.language_code, title: t.title, short: t.short_description,
      narration: t.narration_text, audioUrl: t.audio_url, autoTranslated: t.is_auto_translated,
      updatedAt: t.updated_at,
    })),
  };
};

export const getPoiTranslation = async (poiId, lang) => {
  const { rows } = await db.query(
    `SELECT poi_id, language_code, title, short_description, narration_text, audio_url, is_auto_translated
       FROM poi_translations WHERE poi_id = $1 AND language_code = $2`,
    [poiId, lang],
  );
  return rows[0] || null;
};

export const getFallbackTranslation = async (poiId, lang) => {
  const { rows } = await db.query(
    `SELECT poi_id, language_code, title, short_description, narration_text, audio_url, is_auto_translated
       FROM poi_translations
      WHERE poi_id = $1 AND language_code <> $2 AND language_code IN ('vi','en')
      ORDER BY (language_code = 'vi') DESC LIMIT 1`,
    [poiId, lang],
  );
  return rows[0] || null;
};

export const upsertPoiTranslation = async (poiId, lang, data, client = db) => {
  const { rows } = await client.query(
    `INSERT INTO poi_translations
       (poi_id, language_code, title, short_description, narration_text, audio_url, is_auto_translated, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7,FALSE),now())
     ON CONFLICT (poi_id, language_code) DO UPDATE SET
       title = EXCLUDED.title,
       short_description = EXCLUDED.short_description,
       narration_text = EXCLUDED.narration_text,
       audio_url = COALESCE(EXCLUDED.audio_url, poi_translations.audio_url),
       is_auto_translated = COALESCE($7, poi_translations.is_auto_translated),
       updated_at = now()
     RETURNING *`,
    [poiId, lang, data.title, data.short || null, data.narration, data.audioUrl || null, data.autoTranslated ?? null],
  );
  return rows[0];
};

export const setTranslationAudio = async (poiId, lang, audioUrl) => {
  await db.query(
    'UPDATE poi_translations SET audio_url = $3, updated_at = now() WHERE poi_id = $1 AND language_code = $2',
    [poiId, lang, audioUrl],
  );
};

export const clearTranslationAudio = async (poiId, lang) => {
  await db.query(
    'UPDATE poi_translations SET audio_url = NULL, updated_at = now() WHERE poi_id = $1 AND language_code = $2',
    [poiId, lang],
  );
};

export const createPoi = async (data, client = db) => {
  const { rows } = await client.query(
    `INSERT INTO pois
       (code, category, latitude, longitude, trigger_radius_m, priority, image_url, map_url, sort_order, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING id, code, category, latitude::float8 AS lat, longitude::float8 AS lng,
               trigger_radius_m AS radius, priority, image_url AS "imageUrl", map_url AS "mapUrl",
               sort_order AS "sortOrder", is_active AS "isActive"`,
    [
      data.code, data.category || 'other', data.lat, data.lng,
      data.radius, data.priority || 0, data.imageUrl || null, data.mapUrl || null,
      data.sortOrder || 0, data.isActive !== false,
    ],
  );
  return rows[0];
};

export const updatePoi = async (id, data) => {
  const { rows } = await db.query(
    `UPDATE pois SET
       code = COALESCE($2, code),
       category = COALESCE($3, category),
       latitude = COALESCE($4, latitude),
       longitude = COALESCE($5, longitude),
       trigger_radius_m = COALESCE($6, trigger_radius_m),
       priority = COALESCE($7, priority),
       image_url = COALESCE($8, image_url),
       map_url = COALESCE($9, map_url),
       sort_order = COALESCE($10, sort_order),
       is_active = COALESCE($11, is_active)
     WHERE id = $1
     RETURNING id, code, category, latitude::float8 AS lat, longitude::float8 AS lng,
               trigger_radius_m AS radius, priority, image_url AS "imageUrl", map_url AS "mapUrl",
               sort_order AS "sortOrder", is_active AS "isActive"`,
    [
      id, data.code ?? null, data.category ?? null, data.lat ?? null, data.lng ?? null,
      data.radius ?? null, data.priority ?? null, data.imageUrl ?? null, data.mapUrl ?? null,
      data.sortOrder ?? null, data.isActive ?? null,
    ],
  );
  return rows[0] || null;
};

export const deletePoi = async (id) => {
  const { rows } = await db.query('DELETE FROM pois WHERE id = $1 RETURNING id, code', [id]);
  return rows[0] || null;
};

export const addPoiToTour = async (tourCode, poiId, client = db) => {
  await client.query(
    `INSERT INTO tour_pois (tour_id, poi_id, stop_order)
     SELECT id, $1, COALESCE((SELECT max(stop_order) FROM tour_pois WHERE tour_id = tours.id), 0) + 1
       FROM tours WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [poiId, tourCode],
  );
};

export const listTours = async (lang = 'vi') => {
  const { rows } = await db.query(
    `SELECT t.id, t.code, t.duration_minutes,
            COALESCE(tt.name, te.name) AS name, COALESCE(tt.description, te.description) AS description,
            tp.stop_order AS "order", p.id AS poi_id, p.latitude::float8 AS lat, p.longitude::float8 AS lng,
            COALESCE(pt.title, pe.title, pv.title) AS poi_title
       FROM tours t
       LEFT JOIN tour_translations tt ON tt.tour_id = t.id AND tt.language_code = $1
       LEFT JOIN tour_translations te ON te.tour_id = t.id AND te.language_code = 'en'
       JOIN tour_pois tp ON tp.tour_id = t.id
       JOIN pois p ON p.id = tp.poi_id AND p.is_active
       LEFT JOIN poi_translations pt ON pt.poi_id = p.id AND pt.language_code = $1
       LEFT JOIN poi_translations pe ON pe.poi_id = p.id AND pe.language_code = 'en'
       LEFT JOIN poi_translations pv ON pv.poi_id = p.id AND pv.language_code = 'vi'
      WHERE t.is_active
      ORDER BY t.id, tp.stop_order`,
    [lang],
  );
  const result = new Map();
  for (const row of rows) {
    if (!result.has(row.id)) result.set(row.id, {
      id: row.id, code: row.code, name: row.name, description: row.description,
      duration: row.duration_minutes, stops: [],
    });
    result.get(row.id).stops.push({
      order: row.order, poiId: row.poi_id, title: row.poi_title, lat: row.lat, lng: row.lng,
    });
  }
  return [...result.values()];
};

export const listToursAdmin = async () => {
  const { rows: tours } = await db.query(
    'SELECT id, code, duration_minutes AS duration, is_active AS "isActive" FROM tours ORDER BY id',
  );
  const { rows: translations } = await db.query(
    'SELECT tour_id, language_code, name, description FROM tour_translations ORDER BY tour_id, language_code',
  );
  const { rows: stops } = await db.query(
    `SELECT tp.tour_id, tp.poi_id, tp.stop_order, p.code AS poi_code, COALESCE(t.title, p.code) AS poi_title
       FROM tour_pois tp
       JOIN pois p ON p.id = tp.poi_id
       LEFT JOIN poi_translations t ON t.poi_id = p.id AND t.language_code = 'vi'
      ORDER BY tp.tour_id, tp.stop_order`,
  );
  return tours.map((tour) => ({
    ...tour,
    translations: translations.filter((t) => t.tour_id === tour.id)
      .map((t) => ({ languageCode: t.language_code, name: t.name, description: t.description })),
    stops: stops.filter((s) => s.tour_id === tour.id)
      .map((s) => ({ poiId: s.poi_id, code: s.poi_code, title: s.poi_title, order: s.stop_order })),
  }));
};

export const createTour = async ({ code, duration, translations = [] }) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO tours (code, duration_minutes) VALUES ($1,$2) RETURNING id',
      [code, duration],
    );
    const id = rows[0].id;
    for (const t of translations) {
      await client.query(
        `INSERT INTO tour_translations (tour_id, language_code, name, description)
         VALUES ($1,$2,$3,$4) ON CONFLICT (tour_id, language_code)
         DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
        [id, t.languageCode, t.name, t.description || null],
      );
    }
    await client.query('COMMIT');
    return { id };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updateTour = async (id, { code, duration, isActive, translations = [] }) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE tours SET
         code = COALESCE($2, code),
         duration_minutes = COALESCE($3, duration_minutes),
         is_active = COALESCE($4, is_active)
       WHERE id = $1`,
      [id, code ?? null, duration ?? null, isActive ?? null],
    );
    for (const t of translations) {
      await client.query(
        `INSERT INTO tour_translations (tour_id, language_code, name, description)
         VALUES ($1,$2,$3,$4) ON CONFLICT (tour_id, language_code)
         DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description`,
        [id, t.languageCode, t.name, t.description || null],
      );
    }
    await client.query('COMMIT');
    return id;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const replaceTourStops = async (id, poiIds = []) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM tour_pois WHERE tour_id = $1', [id]);
    for (let i = 0; i < poiIds.length; i++) {
      await client.query(
        'INSERT INTO tour_pois (tour_id, poi_id, stop_order) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
        [id, poiIds[i], i + 1],
      );
    }
    await client.query('COMMIT');
    return poiIds.length;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const deleteTour = async (id) => {
  const { rows } = await db.query('DELETE FROM tours WHERE id = $1 RETURNING id', [id]);
  return rows[0] || null;
};

export const clearAudioByUrl = async (audioUrl) => {
  const { rows } = await db.query(
    'UPDATE poi_translations SET audio_url = NULL, updated_at = now() WHERE audio_url = $1 RETURNING poi_id, language_code',
    [audioUrl],
  );
  return rows;
};

// Phiên bản nội dung cho offline sync: đổi khi POI/bản dịch/tuyến thay đổi
export const contentVersion = async () => {
  const { rows: [row] } = await db.query(`
    SELECT md5(
      COALESCE((SELECT max(updated_at)::text FROM poi_translations), '') ||
      COALESCE((SELECT max(created_at)::text FROM pois), '') ||
      COALESCE((SELECT md5(string_agg(t.id::text || t.code || t.duration_minutes::text || t.is_active::text, ',')) FROM tours t), '') ||
      COALESCE((SELECT md5(string_agg(tt.tour_id::text || tt.language_code || tt.name, ',')) FROM tour_translations tt), '') ||
      COALESCE((SELECT md5(string_agg(tp.tour_id::text || tp.poi_id::text || tp.stop_order::text, ',')) FROM tour_pois tp), '')
    ) AS version
  `);
  return row.version;
};

export default {
  listPois, listPoisWithTranslations, getPoiById, getPoiTranslation,
  getFallbackTranslation, upsertPoiTranslation, setTranslationAudio, clearTranslationAudio,
  createPoi, updatePoi, deletePoi, addPoiToTour,
  listTours, listToursAdmin, createTour, updateTour, replaceTourStops, deleteTour, contentVersion,
  clearAudioByUrl,
};
