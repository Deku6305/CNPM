import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { api } from '../shared/api';
import { getVisitToken } from '../shared/visitorAccess';
import { useLang } from '../shared/i18n';
import { Btn, ErrorState } from '../shared/ui';
import { C } from '../shared/theme';
import { play, enqueue, stop } from './narrator';
import { getCachedNarration, enqueueListen, resolveAudioUrl } from './offline';

// Tải thuyết minh (API, fallback cache offline), phát audio/TTS, ghi nhận lượt nghe có thời lượng
export default function NarrationPlayer({ poiId, autoPlay = false, source = 'manual', maxHeight = 220 }) {
  const { lang, t, deviceId } = useLang();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [tries, setTries] = useState(0);

  const startedAt = useRef(0);
  const listenId = useRef(null);
  const lastLang = useRef(lang);
  const clientId = useRef(null);
  const sourceRef = useRef(source);

  const finish = useCallback((completed) => {
    const durationMs = startedAt.current ? Math.max(0, Date.now() - startedAt.current) : 0;
    if (listenId.current) {
      api(`/api/listens/${listenId.current}/finish`, { method: 'POST', body: { durationMs, completed } })
        .catch(() => { });
    } else {
      enqueueListen({
        poiId, deviceId, lang: lastLang.current, source: sourceRef.current, durationMs, completed,
        clientId: clientId.current,
      }).catch(() => { });
    }
  }, [poiId, deviceId]);

  const start = useCallback(async (d, manual = false) => {
    const visit = getVisitToken();
    if (!visit) return;
    lastLang.current = d.lang || lang;
    startedAt.current = Date.now();
    listenId.current = null;
    clientId.current = `${deviceId || 'dev'}-${poiId}-${lastLang.current}-${Date.now()}`;
    setPlaying(true);
    // Bấm nghe là thao tác tay: ghi source manual để không bị chặn trùng phía server
    const listenSource = manual ? 'manual' : source;
    sourceRef.current = listenSource;

    try {
      const saved = await api(`/api/pois/${poiId}/listen`, {
        method: 'POST',
        body: { deviceId, lang: lastLang.current, source: listenSource, durationMs: 0, completed: false, clientId: clientId.current },
      });
      listenId.current = saved?.listenId || null;
      // Server chặn phát lại tự động trùng POI/ngôn ngữ trong 30 giây
      if (saved?.duplicate && listenSource === 'auto') { setPlaying(false); return; }
    } catch {
      // Mất mạng: để finish() đẩy vào hàng đợi offline
    }

    const item = {
      poiId, lang: lastLang.current, source: listenSource,
      text: d.text, audioUrl: d.audioUrl ? await resolveAudioUrl(d.audioUrl) : null,
      onEnd: () => { setPlaying(false); finish(true); },
    };
    if (getVisitToken() !== visit) return;
    if (autoPlay) {
      const accepted = enqueue(item);
      if (!accepted) setPlaying(false);
    } else {
      play(item);
    }
  }, [poiId, deviceId, lang, source, autoPlay, finish]);

  useEffect(() => {
    let alive = true;
    setData(null); setErr(null); setPlaying(false);
    (async () => {
      try {
        const d = await api(`/api/pois/${poiId}/narration?lang=${lang}`);
        if (!alive) return;
        setData(d);
        if (autoPlay) start(d);
      } catch (e) {
        const cached = await getCachedNarration(poiId, lang).catch(() => null);
        if (!alive) return;
        if (cached) {
          setData(cached);
          if (autoPlay) start(cached);
        } else {
          setErr(e.message);
        }
      }
    })();
    return () => { alive = false; stop(); };
  }, [poiId, lang, tries, autoPlay, start]);

  const toggle = () => {
    if (playing) {
      stop();
      setPlaying(false);
      finish(false);
    } else {
      start(data, true);
    }
  };

  if (err) return <ErrorState title={t('load_error')} message={err} retryLabel={t('retry')} onRetry={() => setTries((n) => n + 1)} />;
  if (!data) return <ActivityIndicator style={{ margin: 24 }} color={C.primary} size="large" />;
  return (
    <View>
      <Text style={{ fontSize: 21, fontWeight: '800', color: C.text, marginBottom: 6 }}>{data.title}</Text>
      {data.offline ? <Text style={{ color: C.warn, fontWeight: '600', marginBottom: 8 }}>{t('offline_playing')}</Text> : null}
      <ScrollView style={{ maxHeight, backgroundColor: C.surface, borderRadius: 12, padding: 12 }} nestedScrollEnabled>
        <Text style={{ fontSize: 16, lineHeight: 25, color: C.text }}>{data.text}</Text>
      </ScrollView>
      <Btn style={{ marginTop: 14 }} kind={playing ? 'danger' : 'primary'}
        title={playing ? `■  ${t('stop')}` : `▶  ${t('listen')}`}
        onPress={toggle} />
    </View>
  );
}
