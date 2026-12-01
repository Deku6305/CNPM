import { loadPrefs } from '../shared/prefs';
// Lớp offline: lưu gói nội dung (POI + bản dịch + tuyến) vào bộ nhớ thiết bị,
// hàng đợi lượt nghe / toạ độ khi mất mạng, và bản audio đã tải sẵn.
// Gói nội dung dùng SQLite trên native (contentStore.native.js) và AsyncStorage trên web;
// hàng đợi + bản audio dùng AsyncStorage/expo-file-system cho cả hai nền tảng.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { api } from '../shared/api';
import { API_URL } from '../config';
import * as contentStore from './contentStore';

export const K_BUNDLE = contentStore.K_BUNDLE;
export const K_BUNDLE_AT = contentStore.K_BUNDLE_AT;
export const K_LISTENS = 'offline_listens_v1';
export const K_TRACKS = 'offline_tracks_v1';
export const K_AUDIO = 'offline_audio_map_v1';

const readJSON = async (key, fallback) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
};
const writeJSON = (key, value) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

export const getBundle = () => contentStore.getBundle();
export const getBundleAt = () => contentStore.getBundleAt();
export const saveBundle = (bundle) => contentStore.saveBundle(bundle);

// Tải gói nội dung mới nhất; ném lỗi để nơi gọi quyết định dùng cache
export const syncBundle = async (lang) => {
  const bundle = await api(`/api/sync?lang=${lang}`);
  if (!bundle || !Array.isArray(bundle.pois)) throw new Error('Gói dữ liệu không hợp lệ');
  await saveBundle(bundle);
  return bundle;
};

// Tìm bản thuyết minh trong cache: đúng ngôn ngữ -> en -> vi -> bản đầu tiên
export const findTranslation = (bundle, poiId, lang) => {
  const poi = (bundle?.pois || []).find((p) => String(p.id) === String(poiId));
  if (!poi) return null;
  const list = poi.translations || [];
  const by = (code) => list.find((t) => t.languageCode === code);
  return by(lang) || by('en') || by('vi') || list[0] || null;
};

export const getCachedNarration = async (poiId, lang) => {
  const bundle = await getBundle();
  const t = findTranslation(bundle, poiId, lang);
  if (!t) return null;
  return {
    poiId: Number(poiId),
    lang: t.languageCode,
    requestedLang: lang,
    title: t.title,
    short: t.short,
    text: t.narration,
    audioUrl: t.audioUrl ? await resolveAudioUrl(t.audioUrl) : null,
    offline: true,
  };
};

/* ------------------------------ Audio precache ----------------------------- */

const absolute = (url) => (!url ? null : /^https?:/.test(url) ? url : API_URL + url);

const fs = () => {
  // eslint-disable-next-line global-require
  return require('expo-file-system/legacy');
};

const audioDirectory = () => {
  const FileSystem = fs();
  return `${FileSystem.documentDirectory}audio-cache/`;
};

// Tải sẵn toàn bộ file audio của gói nội dung (chỉ trên native)
export const precacheAudio = async (bundle, { limit = 40 } = {}) => {
  if (Platform.OS === 'web') return 0;
  const urls = [];
  for (const poi of bundle?.pois || []) {
    for (const t of poi.translations || []) {
      if (t.audioUrl) urls.push(absolute(t.audioUrl));
    }
  }
  if (!urls.length) return 0;
  const FileSystem = fs();
  const dir = audioDirectory();
  try { await FileSystem.makeDirectoryAsync(dir, { intermediates: true }); } catch { }
  const map = await readJSON(K_AUDIO, {});
  let downloaded = 0;
  for (const url of urls.slice(0, limit)) {
    const name = url.split('/').pop().split('?')[0] || `audio_${downloaded}.wav`;
    const target = dir + name;
    try {
      const info = await FileSystem.getInfoAsync(target);
      if (!info.exists) await FileSystem.downloadAsync(url, target);
      map[url] = target;
      downloaded++;
    } catch { }
  }
  await writeJSON(K_AUDIO, map);
  return downloaded;
};

export const resolveAudioUrl = async (url) => {
  if (!url) return null;
  const map = await readJSON(K_AUDIO, {});
  return map[absolute(url)] || absolute(url);
};

/* ------------------------------- Lượt nghe -------------------------------- */

export const enqueueListen = async (item) => {
  const queue = await readJSON(K_LISTENS, []);
  queue.push({ ...item, clientId: item.clientId || `off-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: Date.now() });
  await writeJSON(K_LISTENS, queue.slice(-300));
};

// Gửi lại các lượt nghe đang chờ; trả về số bản ghi đã gửi thành công
export const flushListens = async () => {
  const queue = await readJSON(K_LISTENS, []);
  if (!queue.length) return 0;
  const rest = [];
  let sent = 0;
  for (const item of queue) {
    try {
      await api(`/api/pois/${item.poiId}/listen`, {
        method: 'POST',
        body: {
          deviceId: item.deviceId, lang: item.lang, source: item.source,
          durationMs: item.durationMs, completed: item.completed, clientId: item.clientId,
        },
      });
      sent++;
    } catch (error) {
      // Lỗi mạng -> giữ lại chờ lần sau; lỗi dữ liệu (4xx) -> bỏ để khỏi kẹt hàng đợi
      if (/kết nối|network|fetch/i.test(error.message)) rest.push(item);
    }
  }
  await writeJSON(K_LISTENS, rest);
  return sent;
};

/* ------------------------------- Toạ độ GPS ------------------------------- */

export const queueTracks = async (deviceId, points) => {
  if ((await loadPrefs()).shareTracks !== true) return;
  if (!deviceId || !points?.length) return;
  const queue = await readJSON(K_TRACKS, []);
  queue.push(...points.slice(-100));
  await writeJSON(K_TRACKS, queue.slice(-1000));
};

export const flushTracks = async (deviceId) => {
  if ((await loadPrefs()).shareTracks !== true) { await AsyncStorage.removeItem(K_TRACKS); return 0; }
  const queue = await readJSON(K_TRACKS, []);
  if (!queue.length || !deviceId) return 0;
  try {
    const result = await api('/api/tracks', { method: 'POST', body: { deviceId, points: queue } });
    await writeJSON(K_TRACKS, []);
    return result?.inserted || queue.length;
  } catch { return 0; }
};

export const flushAll = async (deviceId) => {
  const [listens, tracks] = await Promise.all([flushListens(), flushTracks(deviceId)]);
  return { listens, tracks };
};

export default {
  K_BUNDLE, K_BUNDLE_AT, K_LISTENS, K_TRACKS, K_AUDIO,
  getBundle, getBundleAt, saveBundle, syncBundle, findTranslation, getCachedNarration,
  precacheAudio, resolveAudioUrl,
  enqueueListen, flushListens, queueTracks, flushTracks, flushAll,
};
