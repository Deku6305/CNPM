// Geofence nâng cao dùng chung cho app (foreground + background task).
// - Chọn POI theo priority rồi tới khoảng cách
// - Bỏ qua điểm GPS kém chính xác / nhảy bất thường
// - Debounce: phải ở trong vùng liên tục một khoảng thời gian mới kích hoạt
import { distance } from './geo';

export const ACCURACY_LIMIT_M = 60;   // sai số GPS tối đa để tin cậy geofence
export const MAX_SPEED_MPS = 35;      // nhanh hơn ~126 km/h coi là toạ độ nhảy
export const DEBOUNCE_MS = 4000;      // ở trong vùng 4 giây mới phát
export const COOLDOWN_MS = 10 * 60 * 1000;

export const isUsablePoint = (point, accuracyLimit = ACCURACY_LIMIT_M) => {
  if (!point) return false;
  if (!Number.isFinite(Number(point.latitude)) || !Number.isFinite(Number(point.longitude))) return false;
  if (point.accuracy != null && Number(point.accuracy) > accuracyLimit) return false;
  return true;
};

// Chọn POI ưu tiên cao nhất trong bán kính; hoà thì chọn gần tâm hơn
export function pickGeofencePoi(pois, point, { accuracyLimit = ACCURACY_LIMIT_M, radiusScale = 1 } = {}) {
  if (!isUsablePoint(point, accuracyLimit)) return null;
  const scale = Number(radiusScale) > 0 ? Number(radiusScale) : 1;
  const inside = (pois || [])
    .filter((p) => p && p.isActive !== false && p.is_active !== false)
    .map((p) => ({ poi: p, d: distance(point, { latitude: Number(p.lat), longitude: Number(p.lng) }) }))
    .filter((x) => Number.isFinite(x.d) && x.d <= Number(x.poi.radius || 0) * scale);
  if (!inside.length) return null;
  inside.sort((a, b) => (Number(b.poi.priority) || 0) - (Number(a.poi.priority) || 0) || a.d - b.d);
  return inside[0].poi;
}

/**
 * Bộ theo dõi trạng thái enter/exit + debounce.
 * update(point, pois, now, options) trả về:
 *   { entered: poi|null, exited: poiId|null, candidate: poiId|null }
 * options: { accuracyLimit, radiusScale, debounceMs } – lấy từ tuỳ chọn người dùng.
 */
export function createGeofenceTracker({ debounceMs = DEBOUNCE_MS } = {}) {
  let candidateId = null;
  let candidateSince = 0;
  let insideId = null;
  let previous = null;

  return {
    reset() { candidateId = null; candidateSince = 0; insideId = null; previous = null; },
    snapshot() { return { candidateId, candidateSince, insideId, previous }; },
    update(point, pois, now = Date.now(), options = {}) {
      const accuracyLimit = options.accuracyLimit ?? ACCURACY_LIMIT_M;
      const radiusScale = options.radiusScale ?? 1;
      const waitMs = options.debounceMs ?? debounceMs;
      // Lọc toạ độ nhảy: bỏ qua nếu tốc độ suy ra quá lớn
      if (previous && isUsablePoint(point, accuracyLimit)) {
        const seconds = Math.max(0.2, (now - previous.at) / 1000);
        const moved = distance(point, previous);
        if (moved / seconds > MAX_SPEED_MPS) return { entered: null, exited: null, candidate: candidateId, rejected: 'speed' };
      }
      if (isUsablePoint(point, accuracyLimit)) previous = { latitude: point.latitude, longitude: point.longitude, at: now };

      const poi = pickGeofencePoi(pois, point, { accuracyLimit, radiusScale });
      if (!poi) {
        candidateId = null;
        candidateSince = 0;
        const exited = insideId;
        insideId = null;
        return { entered: null, exited, candidate: null };
      }
      if (poi.id === insideId) return { entered: null, exited: null, candidate: poi.id };
      if (poi.id !== candidateId) {
        candidateId = poi.id;
        candidateSince = now;
        return { entered: null, exited: null, candidate: poi.id };
      }
      if (now - candidateSince >= waitMs) {
        insideId = poi.id;
        candidateId = null;
        candidateSince = 0;
        return { entered: poi, exited: null, candidate: null };
      }
      return { entered: null, exited: null, candidate: poi.id };
    },
  };
}

// Bộ cooldown lưu bền (AsyncStorage) – tắt app mở lại không phát lại
export const pruneCooldown = (map, now = Date.now(), ttl = COOLDOWN_MS) => {
  const next = {};
  for (const [id, at] of Object.entries(map || {})) {
    if (Number(at) && now - Number(at) < ttl) next[id] = Number(at);
  }
  return next;
};

export const canTrigger = (map, id, now = Date.now(), ttl = COOLDOWN_MS) => {
  const at = Number(map?.[id]) || 0;
  return !at || now - at >= ttl;
};

export default {
  ACCURACY_LIMIT_M, MAX_SPEED_MPS, DEBOUNCE_MS, COOLDOWN_MS,
  isUsablePoint, pickGeofencePoi, createGeofenceTracker, pruneCooldown, canTrigger,
};
