// Phát thuyết minh: hàng đợi + chống trùng + dừng khi bị ngắt.
// - enqueue(): dùng cho geofence/auto, phát lần lượt, bỏ qua POI vừa phát trong 30 giây
// - play(): dùng khi người dùng bấm nghe, ưu tiên tuyệt đối (xoá hàng đợi)
// - stop(): dừng audio/TTS và xoá hàng đợi
import * as Speech from 'expo-speech';
import { getVisitToken } from '../shared/visitorAccess';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { getPrefs, resolvePrefs } from '../shared/prefs';

const LOCALES = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN', ko: 'ko-KR', ja: 'ja-JP', fr: 'fr-FR' };
const DEDUPE_MS = 30 * 1000;

let player = null;
let ticket = 0;
let queue = [];
let current = null;
let activeFinish = null;
let draining = false;
const recent = new Map();
const listeners = new Set();

const keyOf = (item) => `${item.poiId}:${item.lang}`;

const snapshot = () => ({
  playing: Boolean(current),
  current: current ? { poiId: current.poiId, lang: current.lang, source: current.source } : null,
  pending: queue.length,
});

const notify = () => {
  const state = snapshot();
  listeners.forEach((fn) => { try { fn(state); } catch { } });
};

export function subscribe(fn) {
  listeners.add(fn);
  fn(snapshot());
  return () => listeners.delete(fn);
}

export const getPlayback = snapshot;

export const recentlyPlayed = (poiId, lang, windowMs = DEDUPE_MS) => {
  const at = recent.get(`${poiId}:${lang}`) || 0;
  return Boolean(at) && Date.now() - at < windowMs;
};

const pruneRecent = () => {
  const now = Date.now();
  for (const [key, at] of recent) if (now - at > DEDUPE_MS * 4) recent.delete(key);
};

function releaseAudio() {
  if (!player) return;
  try { player.pause(); player.remove(); } catch { }
  player = null;
}

export async function stop() {
  ticket++;
  queue = [];
  current = null;
  if (activeFinish) { const finish = activeFinish; activeFinish = null; try { finish(); } catch { } }
  try { Speech.stop(); } catch { }
  releaseAudio();
  notify();
}

// Phát một mục; Promise kết thúc khi audio/TTS xong, lỗi hoặc bị stop()
function startItem(item) {
  const mine = ++ticket;
  const visit = getVisitToken();
  if (!visit) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const clearTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimer();
      if (activeFinish === finish) activeFinish = null;
      if (mine === ticket) item.onEnd && item.onEnd();
      resolve();
    };
    activeFinish = finish;
    notify();

    const speakText = () => {
      if (mine !== ticket || getVisitToken() !== visit) { finish(); return; }
      const prefs = resolvePrefs(getPrefs(), item.lang);
      try {
        Speech.speak(item.text || '', {
          language: LOCALES[item.lang] || item.lang,
          rate: prefs.rate,
          ...(prefs.voice ? { voice: prefs.voice } : {}),
          onDone: finish,
          onError: finish,
        });
      } catch { finish(); }
    };

    if (item.audioUrl) {
      let settledAudio = false;
      const fallback = () => {
        if (settledAudio || mine !== ticket) return;
        settledAudio = true;
        clearTimer();
        releaseAudio();
        speakText();
      };
      (async () => {
        try {
          await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true });
          if (mine !== ticket || getVisitToken() !== visit) { finish(); return; }
          const p = createAudioPlayer({ uri: item.audioUrl });
          player = p;
          p.addListener('playbackStatusUpdate', (st) => {
            if (mine !== ticket || settledAudio) return;
            if (st.error) { fallback(); return; }
            if (st.didJustFinish) {
              settledAudio = true;
              clearTimer();
              releaseAudio();
              finish();
              return;
            }
            if (st.isLoaded || st.playing || (st.duration || 0) > 0) clearTimer();
          });
          timer = setTimeout(fallback, 10000);
          p.play();
        } catch { fallback(); }
      })();
    } else {
      speakText();
    }
  });
}

async function drain() {
  if (draining) return;
  draining = true;
  try {
    while (queue.length) {
      const item = queue.shift();
      current = item;
      recent.set(keyOf(item), Date.now());
      pruneRecent();
      notify();
      await startItem(item);
      current = null;
      notify();
    }
  } finally {
    draining = false;
    current = null;
    notify();
  }
}

// Đưa vào hàng đợi (auto). Trả về false nếu trùng POI/ngôn ngữ vừa phát hoặc đang chờ.
export function enqueue(item) {
  if (!getVisitToken()) return false;
  const key = keyOf(item);
  if (recentlyPlayed(item.poiId, item.lang)) return false;
  if ((current && keyOf(current) === key) || queue.some((x) => keyOf(x) === key)) return false;
  queue.push(item);
  drain();
  return true;
}

// Phát ngay (thao tác tay): ngắt mục đang phát và xoá hàng đợi auto
export async function play(item) {
  const visit = getVisitToken();
  if (!visit) return;
  await stop();
  // Đợi vòng lặp cũ thoát hẳn để mục mới chắc chắn được phát
  for (let i = 0; draining && i < 50; i++) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  if (getVisitToken() !== visit) return;
  queue = [item];
  drain();
}

export default { play, enqueue, stop, subscribe, getPlayback, recentlyPlayed };
