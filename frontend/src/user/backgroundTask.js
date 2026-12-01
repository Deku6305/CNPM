// Tác vụ nền: Android/iOS vẫn nhận vị trí khi app bị đưa xuống nền hoặc tắt màn hình.
// Task tự kiểm tra geofence với gói nội dung offline, phát thuyết minh (best effort) và
// lưu POI vừa kích hoạt để UI mở popup khi người dùng quay lại app.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { pickGeofencePoi, DEBOUNCE_MS, COOLDOWN_MS, pruneCooldown, canTrigger } from '../shared/geofence';
import { loadPrefs, resolvePrefs, voiceFor } from '../shared/prefs';
import { getBundle, findTranslation, enqueueListen, flushListens, queueTracks, flushTracks } from './offline';

export const TASK_NAME = 'linhung-background-location';
export const BG_STATE = 'bg_geofence_state_v1';
export const BG_PENDING = 'bg_pending_poi_v1';

const LOCALES = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN', ko: 'ko-KR', ja: 'ja-JP', fr: 'fr-FR' };

const readState = async () => {
  try {
    const raw = await AsyncStorage.getItem(BG_STATE);
    return raw ? JSON.parse(raw) : { insideId: null, candidateId: null, candidateSince: 0, last: {} };
  } catch {
    return { insideId: null, candidateId: null, candidateSince: 0, last: {} };
  }
};

if (Platform.OS !== 'web' && TaskManager?.defineTask && !TaskManager.isTaskDefined?.(TASK_NAME)) {
  TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.warn('[background] lỗi vị trí:', error.message);
      return;
    }
    const locations = data?.locations || [];
    if (!locations.length) return;
    const bundle = await getBundle();
    if (!bundle?.pois?.length) return;

    const [deviceId, lang] = await Promise.all([
      AsyncStorage.getItem('device_id'),
      AsyncStorage.getItem('lang'),
    ]);
    const state = await readState();
    const rawPrefs = await loadPrefs();
    const prefs = resolvePrefs(rawPrefs, lang);
    const points = [];

    for (const location of locations) {
      const point = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
      };
      points.push({ ...point, accuracy: point.accuracy });

      const now = location.timestamp || Date.now();
      const poi = pickGeofencePoi(bundle.pois, point, prefs);
      if (!poi) {
        state.insideId = null;
        state.candidateId = null;
        state.candidateSince = 0;
        continue;
      }
      if (poi.id === state.insideId) continue;
      if (poi.id !== state.candidateId) {
        state.candidateId = poi.id;
        state.candidateSince = now;
        continue;
      }
      if (now - state.candidateSince < prefs.debounceMs) continue;

      state.insideId = poi.id;
      state.candidateId = null;
      state.candidateSince = 0;
      if (!canTrigger(state.last, poi.id, now, COOLDOWN_MS)) continue;
      state.last[poi.id] = now;

      const translation = findTranslation(bundle, poi.id, lang || 'vi');
      const title = translation?.title || 'Điểm tham quan';
      await AsyncStorage.setItem(BG_PENDING, JSON.stringify({ poiId: poi.id, title, at: now }));

      // Phát thuyết minh ngay cả khi app ở nền (best effort theo khả năng thiết bị)
      if (translation?.narration) {
        try {
          const voice = voiceFor(rawPrefs, translation.languageCode);
          Speech.speak(translation.narration, {
            language: LOCALES[translation.languageCode] || 'vi-VN',
            rate: prefs.rate,
            ...(voice ? { voice } : {}),
          });
        } catch { }
      }
      await enqueueListen({
        poiId: poi.id, deviceId, lang: translation?.languageCode || lang || 'vi',
        source: 'auto', durationMs: 0, completed: false,
      });
    }

    state.last = pruneCooldown(state.last);
    await AsyncStorage.setItem(BG_STATE, JSON.stringify(state)).catch(() => {});
    if ((await loadPrefs()).shareTracks === true) await queueTracks(deviceId, points);
    await Promise.allSettled([flushListens(), flushTracks(deviceId)]);
  });
}

export async function startBackgroundLocation() {
  if (Platform.OS === 'web') return { started: false, reason: 'web' };
  if (!TaskManager?.isTaskDefined?.(TASK_NAME)) return { started: false, reason: 'task' };
  try {
    const { status } = await Location.requestBackgroundPermissionsAsync();
    if (status !== 'granted') return { started: false, reason: 'permission' };
    const already = await Location.hasStartedLocationUpdatesAsync(TASK_NAME);
    if (!already) {
      await Location.startLocationUpdatesAsync(TASK_NAME, {
        accuracy: Location.Accuracy.High,
        distanceInterval: 15,
        timeInterval: 15000,
        deferredUpdatesInterval: 15000,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'Thuyết minh Chùa Linh Ứng đang chạy',
          notificationBody: 'Ứng dụng dùng vị trí để tự phát thuyết minh khi bạn đến gần điểm tham quan.',
          notificationColor: '#9A3412',
        },
      });
    }
    return { started: true };
  } catch (error) {
    return { started: false, reason: error.message };
  }
}

export async function stopBackgroundLocation() {
  if (Platform.OS === 'web') return;
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(TASK_NAME);
    }
  } catch { }
}

export const getPendingPoi = async () => {
  try {
    const raw = await AsyncStorage.getItem(BG_PENDING);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

export const clearPendingPoi = () => AsyncStorage.removeItem(BG_PENDING).catch(() => {});

export default { TASK_NAME, BG_STATE, BG_PENDING, startBackgroundLocation, stopBackgroundLocation, getPendingPoi, clearPendingPoi };
