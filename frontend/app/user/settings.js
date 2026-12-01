// Cài đặt người dùng: độ nhạy GPS, bán kính kích hoạt, giọng đọc và tốc độ TTS.
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useLang } from '../../src/shared/i18n';
import { Screen } from '../../src/shared/ui';
import { C, FONT, SHADOW } from '../../src/shared/theme';
import { loadPrefs, savePrefs, voiceFor, RATE } from '../../src/shared/prefs';
import { GoldLine, IconBubble, Kicker } from '../../src/user/ui';

const LOCALES = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN', ko: 'ko-KR', ja: 'ja-JP', fr: 'fr-FR' };

function OptionRow({ label, active, onPress, last }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: active }}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', paddingVertical: 13, opacity: pressed ? 0.7 : 1,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: C.border,
      })}>
      <Text numberOfLines={2} style={{ flex: 1, paddingRight: 10, fontSize: 14.5, fontWeight: active ? '700' : '500', color: active ? C.primary : C.text }}>
        {label}
      </Text>
      <View style={{
        width: 22, height: 22, borderRadius: 11, borderWidth: 1.5,
        borderColor: active ? C.primary : C.border, backgroundColor: active ? C.primary : 'transparent',
        alignItems: 'center', justifyContent: 'center',
      }}>
        {active ? <Ionicons name="checkmark" size={13} color={C.onPrimary} /> : null}
      </View>
    </Pressable>
  );
}

function Group({ icon, title, hint, children }) {
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <IconBubble name={icon} size={17} style={{ width: 34, height: 34, borderRadius: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: C.text }}>{title}</Text>
          {hint ? <Text style={{ color: C.muted, fontSize: 11.5, lineHeight: 17, marginTop: 3 }}>{hint}</Text> : null}
        </View>
      </View>
      <View style={{ marginTop: 8 }}>{children}</View>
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
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 132, maxWidth: 700, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          <IconBubble name="settings-outline" size={19} style={{ width: 44, height: 44, borderRadius: 15, marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Kicker color={C.muted}>{t('kicker')}</Kicker>
            <Text style={{ fontFamily: FONT.serif, fontSize: 28, fontWeight: '700', color: C.text, marginTop: 2 }}>{t('settings_title')}</Text>
          </View>
        </View>
        <Text style={{ color: C.muted, fontSize: 12.5, lineHeight: 19, marginTop: 8 }}>{t('settings_hint')}</Text>
        <GoldLine style={{ marginTop: 12, marginBottom: 18 }} />

        <Group icon="navigate-outline" title={t('sens_title')} hint={t('sens_hint')}>
          {['low', 'normal', 'high'].map((k, i, arr) => (
            <OptionRow key={k} label={t(`sens_${k}`)} active={prefs.sensitivity === k} last={i === arr.length - 1}
              onPress={() => update({ sensitivity: k })} />
          ))}
        </Group>

        <Group icon="radio-outline" title={t('radius_title')}>
          {['small', 'normal', 'wide'].map((k, i, arr) => (
            <OptionRow key={k} label={t(`radius_${k}`)} active={prefs.radius === k} last={i === arr.length - 1}
              onPress={() => update({ radius: k })} />
          ))}
        </Group>

        <Group icon="speedometer-outline" title={t('rate_title')}>
          {['slow', 'normal', 'fast'].map((k, i, arr) => (
            <OptionRow key={k} label={t(`rate_${k}`)} active={prefs.rate === k} last={i === arr.length - 1}
              onPress={() => update({ rate: k })} />
          ))}
        </Group>

        <Group icon="mic-outline" title={t('voice_title')} hint={voiceHint}>
          <OptionRow label={t('voice_default')} active={!voiceFor(prefs, lang)} last={!voiceList.length}
            onPress={() => update({ voice: null, voiceLang: null })} />
          {voiceList.map((v, i) => (
            <OptionRow key={v.identifier} label={v.name || v.identifier} active={voiceFor(prefs, lang) === v.identifier}
              last={i === voiceList.length - 1}
              onPress={() => update({ voice: v.identifier, voiceLang: lang })} />
          ))}
        </Group>

        <Pressable onPress={preview} accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 54, borderRadius: 16,
            backgroundColor: C.primary, opacity: pressed ? 0.88 : 1, ...SHADOW,
          })}>
          <Ionicons name="volume-high" size={18} color={C.accent} />
          <Text style={{ color: C.onPrimary, fontWeight: '800', fontSize: 15, marginLeft: 9 }}>{t('voice_sample')}</Text>
        </Pressable>
      </ScrollView>

      {saved ? (
        <View style={{
          position: 'absolute', left: 0, right: 0, bottom: 96, alignItems: 'center', pointerEvents: 'none',
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.primaryDark, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, ...SHADOW }}>
            <Ionicons name="checkmark-circle" size={16} color={C.accent} />
            <Text style={{ color: C.onPrimary, fontWeight: '700', fontSize: 12.5, marginLeft: 7 }}>{t('settings_saved')}</Text>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
