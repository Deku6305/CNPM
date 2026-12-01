// Trạng thái dùng chung của trang người dùng: POI, tuyến, vị trí, geofence nâng cao,
// offline sync, theo dõi nền và gửi tuyến GPS ẩn danh.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { api } from '../shared/api';
import { getVisitToken } from '../shared/visitorAccess';
import { useLang } from '../shared/i18n';
import { distance } from '../shared/geo';
import {
  createGeofenceTracker, isUsablePoint, pruneCooldown, canTrigger, COOLDOWN_MS,
} from '../shared/geofence';
import { loadPrefs, resolvePrefs, getPrefs } from '../shared/prefs';
import {
  getBundle, syncBundle, precacheAudio, flushAll, queueTracks,
} from './offline';
import {
  startBackgroundLocation, getPendingPoi, clearPendingPoi,
} from './backgroundTask';
import { stop as stopNarration } from './narrator';

const Ctx = createContext(null);
export const useGuide = () => useContext(Ctx);
const COOLDOWN_KEY = 'geofence_last_v1';
const MIN_MS = 60 * 1000;

// Gói /api/sync chỉ trả bản dịch dạng mảng nên chọn bản theo ngôn ngữ
// (đúng ngôn ngữ -> en -> vi -> đầu tiên) để có sẵn title/short/narration.
export const resolvePoi = (poi, lang) => {
  const list = Array.isArray(poi?.translations) ? poi.translations : [];
  const by = (code) => list.find((tr) => tr.languageCode === code);
  const tr = by(lang) || by('en') || by('vi') || list[0] || null;
  if (!tr) return poi;
  return {
    ...poi,
    languageCode: tr.languageCode,
    title: poi.title || tr.title,
    short: poi.short || tr.short,
    narration: poi.narration || tr.narration,
    audioUrl: poi.audioUrl || tr.audioUrl,
  };
};

export function GuideProvider({ children, enabled = false }) {
  const { lang, deviceId } = useLang();
  const [pois, setPois] = useState([]);
  const [tours, setTours] = useState([]);
  const [loc, setLoc] = useState(null);
  const [permission, setPermission] = useState('undetermined');
  const [popup, setPopup] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [syncedAt, setSyncedAt] = useState(null);
  const [bg, setBg] = useState({ started: false, reason: null });

  const poisRef = useRef([]);
  const popupRef = useRef(null);
  const cooldownRef = useRef({});
  const trackerRef = useRef(createGeofenceTracker());
  const langRef = useRef(lang);
  const deviceRef = useRef(deviceId);
  const pointsRef = useRef([]);
  const lastFlushRef = useRef(0);

  poisRef.current = pois;
  popupRef.current = popup;
  langRef.current = lang;
  deviceRef.current = deviceId;

  const saveCooldown = () => AsyncStorage.setItem(COOLDOWN_KEY, JSON.stringify(cooldownRef.current)).catch(() => { });

  useEffect(() => {
    loadPrefs().catch(() => { });
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(COOLDOWN_KEY);
        cooldownRef.current = pruneCooldown(raw ? JSON.parse(raw) : {});
      } catch { cooldownRef.current = {}; }
    })();
  }, []);

  const toArray = (x) =>
    Array.isArray(x) ? x : Array.isArray(x?.data) ? x.data : Array.isArray(x?.items) ? x.items : [];
  const toPois = (x, code) => toArray(x).map((p) => resolvePoi(p, code));

  const load = useCallback(async () => {
    const visit = getVisitToken();
    if (!enabled || !visit) return;
    const valid = () => getVisitToken() === visit;
    setLoading(true);
    const cached = await getBundle();
    if (!valid()) return;
    if (cached?.pois?.length) {
      setPois(toPois(cached.pois, lang));
      setTours(toArray(cached.tours));
    }
    try {
      const bundle = await syncBundle(lang);
      if (!valid()) return;
      setPois(toPois(bundle.pois, lang));
      setTours(toArray(bundle.tours));
      setOffline(false);
      setSyncedAt(Date.now());
      setError(null);
      precacheAudio(bundle).catch(() => { });
      flushAll(deviceRef.current).catch(() => { });
    } catch (e) {
      if (!valid()) return;
      if (cached?.pois?.length) {
        setOffline(true);
        setError(null);
      } else {
        // Máy chủ lỗi nhưng vẫn còn dữ liệu cũ? Không có thì thử API rút gọn
        try {
          const [p, t] = await Promise.all([
            api(`/api/pois?lang=${lang}`),
            api(`/api/tours?lang=${lang}`),
          ]);
          if (!valid()) return;
          setPois(toPois(p, lang));
          setTours(toArray(t));
          setOffline(true);
          setError(null);
        } catch (inner) {
          if (valid()) setError(inner.message);
        }
      }
    }
    if (valid()) setLoading(false);
  }, [lang, enabled]);

  useEffect(() => {
    if (enabled) { load(); return; }
    stopNarration(); setPois([]); setTours([]); setLoc(null); setPopup(null); setError(null); setLoading(true);
    setOffline(false); setSyncedAt(null); pointsRef.current = [];
  }, [enabled, load]);

  const flushPoints = useCallback(() => {
    const points = pointsRef.current;
    pointsRef.current = [];
    lastFlushRef.current = Date.now();
    if (points.length) queueTracks(deviceRef.current, points).catch(() => { });
  }, []);

  const showPopup = useCallback((poi, source = 'auto', silent = false) => {
    if (!getVisitToken()) return;
    // Thông báo mới thay thế thông báo cũ: dừng bản đang đọc để không chồng tiếng
    stopNarration();
    setPopup({ ...poi, _source: source, _silent: silent });
  }, []);

  const handlePosition = useCallback((position) => {
    if (!getVisitToken()) return;
    const point = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
    };
    if (!isUsablePoint(point)) return;
    setLoc({ latitude: point.latitude, longitude: point.longitude });

    // Gom điểm GPS để vẽ heatmap (ẩn danh), gửi theo lô
    if (getPrefs().shareTracks === true) {
      pointsRef.current.push({ ...point, at: new Date(position.timestamp || Date.now()).toISOString() });
      if (pointsRef.current.length >= 15 || Date.now() - lastFlushRef.current > MIN_MS) flushPoints();
    } else { pointsRef.current = []; }

    const result = trackerRef.current.update(point, poisRef.current, Date.now(), resolvePrefs());
    if (!result.entered || popupRef.current) return;

    const now = Date.now();
    cooldownRef.current = pruneCooldown(cooldownRef.current, now, COOLDOWN_MS);
    if (!canTrigger(cooldownRef.current, result.entered.id, now, COOLDOWN_MS)) return;
    cooldownRef.current[result.entered.id] = now;
    saveCooldown();
    showPopup(result.entered, 'auto');
  }, [flushPoints, showPopup]);

  // Xin quyền + theo dõi vị trí nền
  useEffect(() => {
    if (!enabled) return;
    let sub;
    let cancelled = false;
    (async () => {
      const fg = await Location.requestForegroundPermissionsAsync();
      if (cancelled) return;
      setPermission(fg.status);
      if (fg.status !== 'granted') return;
      const background = await startBackgroundLocation();
      if (cancelled) return;
      if (!cancelled) setBg(background);
      try {
        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 3000 },
          handlePosition,
        );
        if (cancelled) sub.remove();
      } catch { }
    })();
    return () => { cancelled = true; sub && sub.remove(); };
  }, [handlePosition, enabled]);

  // Khi quay lại app: lấy POI mà tác vụ nền đã kích hoạt
  useEffect(() => {
    if (!enabled) return;
    const check = async () => {
      if (!getVisitToken()) return;
      const pending = await getPendingPoi();
      if (!pending) return;
      if (Date.now() - Number(pending.at || 0) > 10 * MIN_MS) { clearPendingPoi(); return; }
      const poi = poisRef.current.find((p) => String(p.id) === String(pending.poiId));
      if (poi && !popupRef.current) {
        // Vừa được tác vụ nền đọc < 45 giây thì không đọc lại
        showPopup(poi, 'auto', Date.now() - Number(pending.at || 0) < 45000);
      }
      clearPendingPoi();
    };
    const onChange = (state) => {
      if (state === 'active') check();
      if (state === 'background' || state === 'inactive') flushPoints();
    };
    const sub = AppState.addEventListener('change', onChange);
    const timer = setInterval(() => { if (AppState.currentState === 'active') check(); }, 20000);
    check();
    return () => { sub.remove(); clearInterval(timer); };
  }, [showPopup, flushPoints, enabled]);

  // Báo "đang truy cập" cho admin mỗi 30 giây
  useEffect(() => {
    if (!enabled || !deviceId) return;
    const beat = () => api('/api/sessions/heartbeat', {
      method: 'POST', body: { deviceId, lang, platform: Platform.OS },
    }).catch(() => { });
    beat();
    const i = setInterval(beat, 30000);
    return () => clearInterval(i);
  }, [deviceId, lang, enabled]);

  const simulate = (p) => {
    const now = Date.now();
    cooldownRef.current[p.id] = now;
    saveCooldown();
    showPopup(p, 'manual');
  };

  const dismiss = () => setPopup(null);

  return (
    <Ctx.Provider value={{
      pois, tours, loc, permission, popup, setPopup, error, loading,
      offline, syncedAt, bg, reload: load, simulate, dismiss,
      flushPoints, flushQueues: () => flushAll(deviceRef.current),
      distanceTo: (p) => (loc ? distance(loc, { latitude: p.lat, longitude: p.lng }) : null),
    }}>
      {children}
    </Ctx.Provider>
  );
}
