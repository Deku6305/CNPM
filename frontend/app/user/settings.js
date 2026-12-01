// Cài đặt người dùng: độ nhạy GPS, bán kính kích hoạt, giọng đọc và tốc độ TTS.
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { useLang } from '../../src/shared/i18n';
import { Banner, Btn, Chip, H, Screen } from '../../src/shared/ui';
import { C } from '../../src/shared/theme';
import { loadPrefs, savePrefs, voiceFor, RATE } from '../../src/shared/prefs';

const LOCALES = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN', ko: 'ko-KR', ja: 'ja-JP', fr: 'fr-FR' };

function Group({ title, hint, children }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={{ fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 2 }}>{title}</Text>
      {hint ? <Text style={{ color: C.muted, fontSize: 12, lineHeight: 18, marginBottom: 8 }}>{hint}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>
    </View>
  );
}

export default function SettingsScreen() {
  const { t, lang } = useLang();
  const [prefs, setPrefs] = useState({ sensitivity: 'normal', radius: 'normal', voice: null, voiceLang: null, rate: 'normal' });
  const [voices, setVoices] = useState([]);
  const [voicesFailed, setVoicesFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { loadPrefs().then(setPrefs).catch(() => { }); }, []);

  useEffect(() => {
    let alive = true;
    try {
      Speech.getAvailableVoicesAsync()
        .then((list) => { if (alive) setVoices(Array.isArray(list) ? list : []); })
        .catch(() => { if (alive) setVoicesFailed(true); });
    } catch { setVoicesFailed(true); }
    return () => { alive = false; };
  }, []);

  const update = async (patch) => {
    setPrefs(await savePrefs(patch));
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  const preview = () => {
    try { Speech.stop(); } catch { }
    try {
      const voice = voiceFor(prefs, lang);
      Speech.speak(t('welcome_sub'), {
        language: LOCALES[lang] || lang,
        rate: RATE[prefs.rate] || RATE.normal,
        ...(voice ? { voice } : {}),
      });
    } catch { }
  };

  // Chỉ gợi ý giọng cùng ngôn ngữ đang chọn; không trộn giọng ngoại ngữ
  const voiceList = useMemo(() => {
    const same = voices.filter((v) => String(v.language || '').toLowerCase().startsWith(lang));
    return same.slice(0, 24);
  }, [voices, lang]);

  const voiceHint = voicesFailed
    ? t('voice_unavailable')
    : voices.length && !voiceList.length ? t('voice_missing') : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28, maxWidth: 700, width: '100%', alignSelf: 'center' }}>
        <H>⚙️ {t('settings_title')}</H>
        <Text style={{ color: C.muted, marginTop: 2, marginBottom: 16 }}>{t('settings_hint')}</Text>
        {saved ? <Banner kind="ok" text={t('settings_saved')} /> : null}

        <Group title={lang === 'vi' ? 'Chia sẻ dữ liệu GPS (tùy chọn)' : 'Share GPS data (optional)'} hint={lang === 'vi' ? 'Gửi tọa độ và mã thiết bị cho quản trị để xem thống kê di chuyển. Tắt không ảnh hưởng thuyết minh.' : 'Send coordinates and device ID for visitor statistics. Turning off does not affect narration.'}>
          <Chip label={lang === 'vi' ? 'Không chia sẻ' : 'Off'} active={!prefs.shareTracks} onPress={() => update({ shareTracks: false })} />
          <Chip label={lang === 'vi' ? 'Đồng ý chia sẻ' : 'Opt in'} active={prefs.shareTracks === true} onPress={() => update({ shareTracks: true })} />
        </Group>
        <Group title={t('sens_title')} hint={t('sens_hint')}>
          {['low', 'normal', 'high'].map((k) => (
            <Chip key={k} label={t(`sens_${k}`)} active={prefs.sensitivity === k} onPress={() => update({ sensitivity: k })} />
          ))}
        </Group>

        <Group title={t('radius_title')}>
          {['small', 'normal', 'wide'].map((k) => (
            <Chip key={k} label={t(`radius_${k}`)} active={prefs.radius === k} onPress={() => update({ radius: k })} />
          ))}
        </Group>

        <Group title={t('rate_title')}>
          {['slow', 'normal', 'fast'].map((k) => (
            <Chip key={k} label={t(`rate_${k}`)} active={prefs.rate === k} onPress={() => update({ rate: k })} />
          ))}
        </Group>

        <Group title={t('voice_title')} hint={voiceHint}>
          <Chip label={t('voice_default')} active={!voiceFor(prefs, lang)} onPress={() => update({ voice: null, voiceLang: null })} />
          {voiceList.map((v) => (
            <Chip key={v.identifier} label={v.name || v.identifier} active={voiceFor(prefs, lang) === v.identifier}
              onPress={() => update({ voice: v.identifier, voiceLang: lang })} />
          ))}
        </Group>

        <Btn title={`🔊 ${t('voice_sample')}`} onPress={preview} />
      </ScrollView>
    </Screen>
  );
}
