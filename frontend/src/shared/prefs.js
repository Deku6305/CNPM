// Tuỳ chọn người dùng: độ nhạy GPS, bán kính kích hoạt, giọng đọc TTS.
// Lưu AsyncStorage, giữ bản cache trong RAM để geofence/narrator đọc ngay.
import AsyncStorage from '@react-native-async-storage/async-storage';

export const PREFS_KEY = 'user_prefs_v1';

export const SENSITIVITY = {
  low: { accuracyLimit: 35, debounceMs: 8000, radiusScale: 0.8 },
  normal: { accuracyLimit: 60, debounceMs: 4000, radiusScale: 1 },
  high: { accuracyLimit: 100, debounceMs: 2000, radiusScale: 1.25 },
};

export const RADIUS_SCALE = { small: 0.75, normal: 1, wide: 1.25 };

export const RATE = { slow: 0.85, normal: 0.95, fast: 1.1 };

const defaults = () => ({ sensitivity: 'normal', radius: 'normal', voice: null, voiceLang: null, rate: 'normal', shareTracks: false });

let cached = defaults();

export const getPrefs = () => cached;

// Giọng chỉ dùng khi được chọn cho đúng ngôn ngữ đang đọc
export const voiceFor = (prefs, lang) =>
  (prefs?.voice && prefs?.voiceLang === lang ? prefs.voice : null);

// Quy đổi lựa chọn người dùng thành tham số geofence + tốc độ đọc
export const resolvePrefs = (prefs = cached, lang) => {
  const sens = SENSITIVITY[prefs?.sensitivity] || SENSITIVITY.normal;
  return {
    accuracyLimit: sens.accuracyLimit,
    debounceMs: sens.debounceMs,
    radiusScale: (RADIUS_SCALE[prefs?.radius] || 1) * sens.radiusScale,
    rate: RATE[prefs?.rate] || RATE.normal,
    voice: voiceFor(prefs, lang),
  };
};

export const loadPrefs = async () => {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (raw) cached = { ...cached, ...JSON.parse(raw) };
  } catch { }
  return cached;
};

export const savePrefs = async (patch) => {
  cached = { ...cached, ...patch };
  try { await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(cached)); } catch { }
  return cached;
};

export default { PREFS_KEY, SENSITIVITY, RADIUS_SCALE, RATE, getPrefs, resolvePrefs, voiceFor, loadPrefs, savePrefs };
