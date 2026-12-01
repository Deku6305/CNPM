import { db } from '../configs/database.js';
// Nghiệp vụ quản trị: thống kê, CMS POI/tuyến/audio, lịch sử nghe, analytics. Không chứa SQL.
import fs from 'fs';
import path from 'path';
import analyticsRepository from '../repositories/analyticsRepository.js';
import contentRepository from '../repositories/contentRepository.js';
import contentService from './ContentService.js';
import narrationService from './narrationService.js';
import jobsService from './jobsService.js';
import { LANGUAGES, normalizeCode, parseTranslations } from '../utils/validate.js';

export const getStats = () => analyticsRepository.stats();

export const getListens = () => analyticsRepository.listensByPoi();

export const getAllPois = () => contentRepository.listPoisWithTranslations();

export const getPoi = (id) => contentService.getPoi(id);

export const createPoi = (payload) => contentService.createPoi(payload);

export const updatePoi = (id, payload) => contentService.updatePoi(id, payload);

export const deletePoi = (id) => contentRepository.deletePoi(id);

export const regenerateAudio = async (poiId, lang) => {
  if (!LANGUAGES[lang]) throw new Error('Ngôn ngữ không hỗ trợ');
  const poi = await contentRepository.getPoiById(poiId);
  const translation = poi?.translations.find((t) => t.languageCode === lang);
  if (!translation) throw new Error('Chưa có bản dịch cho ngôn ngữ này');
  if (!narrationService.available()) throw new Error('Chưa cấu hình Gemini/narration-service để tạo audio');
  const file = `poi_${poiId}_${lang}.wav`;
  const produced = await narrationService.synthesize(translation.narration, file, lang);
  await contentRepository.setTranslationAudio(poiId, lang, `/audio/${produced.file}`);
  return { audioUrl: `/audio/${produced.file}` };
};

export const listAudio = async () => {
  const directory = narrationService.audioDirectory();
  const files = fs.existsSync(directory) ? fs.readdirSync(directory).filter((f) => /\.(wav|mp3|m4a)$/i.test(f)) : [];
  const pois = await contentRepository.listPoisWithTranslations();
  const owner = new Map();
  for (const poi of pois) {
    for (const t of poi.translations) {
      if (t.audioUrl) owner.set(path.basename(t.audioUrl), { poiId: poi.id, code: poi.code, title: t.title, lang: t.languageCode });
    }
  }
  return files.map((file) => {
    const info = owner.get(file) || {};
    const stat = fs.statSync(path.join(directory, file));
    return {
      file, url: `/audio/${file}`, sizeBytes: stat.size,
      updatedAt: stat.mtime.toISOString(),
      poiId: info.poiId || null, poiCode: info.code || null,
      title: info.title || null, lang: info.lang || (file.match(/_([a-z]{2})\./)?.[1] ?? null),
    };
  }).sort((a, b) => a.file.localeCompare(b.file));
};

export const deleteAudio = async (file) => {
  const name = path.basename(String(file || ''));
  if (!name) throw new Error('Tên file không hợp lệ');
  const full = path.join(narrationService.audioDirectory(), name);
  const cleared = await contentRepository.clearAudioByUrl(`/audio/${name}`);
  let removed = false;
  if (fs.existsSync(full)) { fs.unlinkSync(full); removed = true; }
  return { removed, cleared: cleared.length };
};

export const listTours = () => contentRepository.listToursAdmin();

export const createTour = async (payload) => {
  const code = normalizeCode(payload.code);
  if (!code) throw new Error('Thiếu mã tuyến');
  const translations = parseTranslations(payload.translations || {}, LANGUAGES, { requireVietnamese: true })
    .map((t) => ({ languageCode: t.languageCode, name: t.title, description: t.short }));
  const created = await contentRepository.createTour({
    code, duration: Number(payload.duration) || 60, translations,
  });
  if (Array.isArray(payload.stops) && payload.stops.length) {
    await contentRepository.replaceTourStops(created.id, payload.stops.map(Number));
  }
  return created;
};

export const updateTour = async (id, payload) => {
  const translations = payload.translations
    ? parseTranslations(payload.translations, LANGUAGES, { requireVietnamese: false })
      .map((t) => ({ languageCode: t.languageCode, name: t.title, description: t.short }))
    : [];
  await contentRepository.updateTour(id, {
    code: payload.code ? normalizeCode(payload.code) : null,
    duration: payload.duration == null ? null : Number(payload.duration),
    isActive: payload.isActive == null ? null : Boolean(payload.isActive),
    translations,
  });
  if (Array.isArray(payload.stops)) {
    await contentRepository.replaceTourStops(id, payload.stops.map(Number));
  }
  return { id };
};

export const setTourStops = async (id, stops = []) => ({
  id, stops: await contentRepository.replaceTourStops(id, stops.map(Number)),
});

export const deleteTour = (id) => contentRepository.deleteTour(id);

export const getListensHistory = (query) => analyticsRepository.listensHistory(query);

export const getAnalytics = (query) => analyticsRepository.analytics(query);

// CMS bản dịch: danh sách POI kèm toàn bộ bản dịch + ngôn ngữ hỗ trợ
export const getTranslations = async () => ({
  languages: Object.entries(LANGUAGES).map(([code, name]) => ({ code, name })),
  pois: await contentRepository.listPoisWithTranslations(),
});

export const getJobs = () => jobsService.getStats();

export const getRevenue = async (days) => {
    try {
        const n = [7, 14, 30].includes(Number(days)) ? Number(days) : 7;
        // One statement gives all totals the same snapshot and Vietnam calendar.
        const { rows } = await db.query(`
            WITH calendar AS (
                SELECT ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - i)::date AS day
                FROM generate_series(0, $1::int - 1) AS g(i)
            ), paid AS (
                SELECT service_id, total_amount,
                       (paid_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
                FROM orders
                WHERE status IN ('paid', 'used')
                  AND paid_at >= (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                                   - ($1::int - 1))::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
                  AND paid_at < (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
                                   + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
            )
            SELECT to_char(c.day, 'YYYY-MM-DD') AS day,
                   s.code, COALESCE(st.name, s.code) AS name,
                   COALESCE(sum(p.total_amount), 0)::float AS revenue,
                   count(p.service_id)::int AS orders
            FROM calendar c CROSS JOIN services s
            LEFT JOIN service_translations st
              ON st.service_id = s.id AND st.language_code = 'vi'
            LEFT JOIN paid p ON p.service_id = s.id AND p.day = c.day
            GROUP BY c.day, s.id, s.code, st.name
            ORDER BY c.day DESC, s.id
        `, [n]);
        const dayMap = new Map();
        const serviceMap = new Map();
        for (const r of rows) {
            const amount = Number(r.revenue);
            if (!dayMap.has(r.day)) dayMap.set(r.day, { day: r.day, total: 0, services: {} });
            const day = dayMap.get(r.day);
            day.total += amount;
            day.services[r.code] = amount;
            if (!serviceMap.has(r.code)) {
                serviceMap.set(r.code, { code: r.code, name: r.name, revenue: 0, orders: 0 });
            }
            const service = serviceMap.get(r.code);
            service.revenue += amount;
            service.orders += Number(r.orders);
        }
        const byDay = [...dayMap.values()];
        const byService = [...serviceMap.values()];
        const total = byDay.reduce((sum, day) => sum + day.total, 0);
        return { total, byService, byDay };
    } catch (error) { throw error; }
};
export default {
  getRevenue,
  getStats, getListens, getAllPois, getPoi, createPoi, updatePoi, deletePoi,
  regenerateAudio, listAudio, deleteAudio,
  listTours, createTour, updateTour, setTourStops, deleteTour,
  getListensHistory, getAnalytics, getTranslations, getJobs,
};
