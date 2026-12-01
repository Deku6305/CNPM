// Hàm thuần (không I/O) dùng chung cho service + unit test
export const LANGUAGES = {
  vi: 'Vietnamese', en: 'English', zh: 'Chinese (Simplified)',
  ko: 'Korean', ja: 'Japanese', fr: 'French',
};

export const toNumber = (value, name) => {
  const result = Number(value);
  if (!Number.isFinite(result)) throw new Error(`${name} không hợp lệ`);
  return result;
};

export const normalizeCode = (value) =>
  String(value || '').trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);

export const validCoordinates = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

export const validRadius = (meters) => Number.isFinite(meters) && meters >= 5 && meters <= 2000;

export const clampPriority = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.trunc(n)));
};

// Bỏ các bản dịch thiếu tiêu đề hoặc nội dung thuyết minh, chuẩn hoá khoảng trắng
export const parseTranslations = (translations = {}, allowed = LANGUAGES, { requireVietnamese = true } = {}) => {
  const result = [];
  for (const [rawLang, value] of Object.entries(translations || {})) {
    const lang = String(rawLang).slice(0, 5).toLowerCase();
    if (!allowed[lang]) continue;
    const title = String(value?.title || '').trim();
    const narration = String(value?.narration ?? value?.narration_text ?? '').trim();
    if (!title || !narration) continue;
    result.push({
      languageCode: lang,
      title: title.slice(0, 200),
      short: String(value?.short ?? value?.short_description ?? '').trim() || null,
      narration,
      audioUrl: value?.audioUrl || null,
    });
  }
  if (requireVietnamese && !result.some((item) => item.languageCode === 'vi')) {
    throw new Error('Cần tiêu đề và nội dung thuyết minh tiếng Việt');
  }
  return result;
};

// Khoảng cách (m) giữa 2 toạ độ – dùng cho geofence ở client, tách ra để test được
export const haversine = (a, b) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/**
 * Chọn POI để kích hoạt thuyết minh.
 * Quy tắc: chỉ xét POI đang hoạt động và nằm trong bán kính; ưu tiên `priority` cao nhất,
 * sau đó tới POI gần tâm nhất. Trả về null nếu không có POI nào khớp.
 */
export const pickGeofencePoi = (pois, point, { accuracyLimit = 80 } = {}) => {
  if (!point || (point.accuracy != null && point.accuracy > accuracyLimit)) return null;
  const inside = (pois || [])
    .filter((p) => p && p.isActive !== false && p.is_active !== false)
    .map((p) => ({
      poi: p,
      d: haversine(point, { latitude: Number(p.lat), longitude: Number(p.lng) }),
    }))
    .filter((x) => Number.isFinite(x.d) && x.d <= Number(x.poi.radius));
  if (!inside.length) return null;
  inside.sort((a, b) => (b.poi.priority || 0) - (a.poi.priority || 0) || a.d - b.d);
  return inside[0].poi;
};

export default {
  LANGUAGES, toNumber, normalizeCode, validCoordinates, validRadius,
  clampPriority, parseTranslations, haversine, pickGeofencePoi,
};
