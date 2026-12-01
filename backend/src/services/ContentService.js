// Nghiệp vụ nội dung: POI, bản dịch, tuyến. Không chứa SQL (đã chuyển về repository).
import { db } from '../configs/database.js';
import contentRepository from '../repositories/contentRepository.js';
import {
  LANGUAGES, normalizeCode, parseTranslations, toNumber,
  validCoordinates, validRadius, clampPriority,
} from '../utils/validate.js';

const pickCoordinates = (payload) => {
  const lat = toNumber(payload.lat ?? payload.latitude, 'latitude');
  const lng = toNumber(payload.lng ?? payload.longitude, 'longitude');
  if (!validCoordinates(lat, lng)) throw new Error('Tọa độ không hợp lệ');
  const radius = payload.radius == null ? 30 : toNumber(payload.radius, 'bán kính');
  if (!validRadius(radius)) throw new Error('Bán kính phải trong khoảng 5–2000 m');
  return { lat, lng, radius };
};

export const listPois = (lang) => contentRepository.listPois(LANGUAGES[lang] ? lang : 'vi');

export const listTours = (lang) => contentRepository.listTours(LANGUAGES[lang] ? lang : 'vi');

// Gói dữ liệu cho app offline
export const syncBundle = async (lang = 'vi') => {
  const [pois, tours, version] = await Promise.all([
    contentRepository.listPoisWithTranslations(),
    contentRepository.listTours(LANGUAGES[lang] ? lang : 'vi'),
    contentRepository.contentVersion(),
  ]);
  return {
    version,
    generatedAt: new Date().toISOString(),
    languages: Object.entries(LANGUAGES).map(([code, name]) => ({ code, name })),
    pois: pois.filter((p) => p.isActive).map((p) => ({
      id: p.id, code: p.code, category: p.category, lat: p.lat, lng: p.lng,
      radius: p.radius, priority: p.priority, imageUrl: p.imageUrl, mapUrl: p.mapUrl,
      sortOrder: p.sortOrder, isActive: p.isActive,
      translations: p.translations,
    })),
    tours,
  };
};

export const getPoi = async (id) => {
  const poi = await contentRepository.getPoiById(id);
  if (!poi) throw new Error('Không tìm thấy POI');
  return poi;
};

export const createPoi = async (payload) => {
  const { lat, lng, radius } = pickCoordinates(payload);
  const translations = parseTranslations(payload.translations || {});
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const poi = await contentRepository.createPoi({
      code: normalizeCode(payload.code) || `POI_${Date.now()}`,
      category: payload.category || 'gate',
      lat, lng, radius,
      priority: clampPriority(payload.priority),
      imageUrl: payload.imageUrl || null,
      mapUrl: payload.mapUrl || null,
      sortOrder: Number(payload.sortOrder) || 0,
      isActive: payload.isActive !== false,
    }, client);
    for (const item of translations) {
      await contentRepository.upsertPoiTranslation(poi.id, item.languageCode, item, client);
    }
    await client.query('COMMIT');
    return poi;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const updatePoi = async (id, payload) => {
  const existing = await contentRepository.getPoiById(id);
  if (!existing) throw new Error('Không tìm thấy POI');

  let coordinates = {};
  if (payload.lat != null || payload.latitude != null || payload.lng != null || payload.longitude != null) {
    coordinates = pickCoordinates({ ...payload, radius: payload.radius ?? existing.radius });
  } else if (payload.radius != null) {
    const radius = toNumber(payload.radius, 'bán kính');
    if (!validRadius(radius)) throw new Error('Bán kính phải trong khoảng 5–2000 m');
    coordinates.radius = radius;
  }

  const updated = await contentRepository.updatePoi(id, {
    code: payload.code ? normalizeCode(payload.code) : null,
    category: payload.category || null,
    lat: coordinates.lat ?? null,
    lng: coordinates.lng ?? null,
    radius: coordinates.radius ?? null,
    priority: payload.priority == null ? null : clampPriority(payload.priority),
    imageUrl: payload.imageUrl ?? null,
    mapUrl: payload.mapUrl ?? null,
    sortOrder: payload.sortOrder == null ? null : Number(payload.sortOrder),
    isActive: payload.isActive == null ? null : Boolean(payload.isActive),
  });

  if (payload.translations) {
    const items = parseTranslations(payload.translations, LANGUAGES, { requireVietnamese: false });
    for (const item of items) {
      await contentRepository.upsertPoiTranslation(id, item.languageCode, item);
    }
  }
  return updated;
};

export const deletePoi = (id) => contentRepository.deletePoi(id);

export default {
  LANGUAGES, listPois, listTours, syncBundle, getPoi, createPoi, updatePoi, deletePoi,
};
