import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../shared/api';
import { useLang } from '../shared/i18n';
import { ErrorState } from '../shared/ui';
import { C, FONT, SHADOW } from '../shared/theme';
import { play, enqueue, stop } from './narrator';
import { getCachedNarration, enqueueListen, resolveAudioUrl } from './offline';
import { GoldLine } from './ui';

// Tải thuyết minh (API, fallback cache offline), phát audio/TTS, ghi nhận lượt nghe có thời lượng
export default function NarrationPlayer({ poiId, autoPlay = false, source = 'manual', maxHeight = 220, hideTitle = false }) {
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
  if (!data) {
    return (
      <View style={{ alignItems: 'center', paddingVertical: 34 }}>
        <ActivityIndicator color={C.primary} size="large" />
        <Text style={{ color: C.muted, marginTop: 10, fontSize: 12.5 }}>{t('loading')}</Text>
      </View>
    );
  }

  return (
    <View>
      {hideTitle ? null : (
        <>
          <Text style={{ fontFamily: FONT.serif, fontSize: 23, fontWeight: '700', color: C.text, lineHeight: 30 }}>{data.title}</Text>
          <GoldLine style={{ marginTop: 8, marginBottom: 12 }} />
        </>
      )}

      {data.offline ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: C.warnBg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 10 }}>
          <Ionicons name="cloud-offline-outline" size={13} color={C.warn} />
          <Text style={{ color: C.warn, fontSize: 11.5, fontWeight: '700', marginLeft: 5 }}>{t('offline_playing')}</Text>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
        <View style={{ width: 3, backgroundColor: C.accent }} />
        <ScrollView style={{ maxHeight }} contentContainerStyle={{ padding: 14 }} nestedScrollEnabled>
          <Text style={{ fontSize: 15.5, lineHeight: 26, color: C.text }}>{data.text}</Text>
        </ScrollView>
      </View>

      <Pressable onPress={toggle} accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 54, borderRadius: 16,
          marginTop: 16, backgroundColor: playing ? C.primaryDark : C.primary, opacity: pressed ? 0.88 : 1, ...SHADOW,
        })}>
        <View style={{
          width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
          backgroundColor: playing ? 'rgba(255,246,230,0.18)' : C.accent,
        }}>
          <Ionicons name={playing ? 'stop' : 'play'} size={16} color={playing ? C.onPrimary : C.night} />
        </View>
        <Text style={{ color: C.onPrimary, fontWeight: '800', fontSize: 15, marginLeft: 10 }}>
          {playing ? t('stop') : t('listen')}
        </Text>
      </Pressable>
    </View>
  );
}
