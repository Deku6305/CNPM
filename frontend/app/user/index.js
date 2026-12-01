import React, { useMemo } from 'react';
import { ImageBackground, Platform, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLang, LANGS } from '../../src/shared/i18n';
import { useGuide } from '../../src/user/guide';
import { distance } from '../../src/shared/geo';
import { EmptyState, ErrorState, LoadingView, Screen } from '../../src/shared/ui';
import { C, FONT, SHADOW } from '../../src/shared/theme';
import { GoldLine, IconBubble, Kicker, NearestCard, PoiCard, SerifTitle, StatusChip } from '../../src/user/ui';
import { poiImageSource } from '../../src/user/poiImages';

const GAP = 12;
const MAX_W = 1100;
const PAD = 16;

// Trên màn rộng, ảnh chùa làm nền hero và được phủ lớp sơn mài chuyển sắc sang phải
const HERO_SCRIM = Platform.select({
  web: { backgroundImage: 'linear-gradient(90deg, rgba(78,19,12,0.97) 0%, rgba(78,19,12,0.94) 40%, rgba(78,19,12,0.6) 72%, rgba(60,16,10,0.78) 100%)' },
  default: { backgroundColor: 'rgba(78,19,12,0.92)' },
});

// Số cột tự đổi theo bề rộng: điện thoại 2 cột, màn rộng 3-4 cột
const columnsFor = (w) => (w >= 900 ? 4 : w >= 600 ? 3 : 2);

function Hint({ icon, text, tint = C.accentSoft, fg = C.primaryDark }) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 16,
      borderWidth: 1, borderColor: C.border, padding: 12, marginTop: 14,
    }}>
      <IconBubble name={icon} size={16} color={fg} bg={tint} style={{ width: 34, height: 34, borderRadius: 12 }} />
      <Text style={{ color: C.text, flex: 1, marginLeft: 10, fontSize: 12.5, lineHeight: 18 }}>{text}</Text>
    </View>
  );
}

export default function Explore() {
  const { t, lang, setLang } = useLang();
  const { pois, loc, permission, error, loading, reload, offline, bg } = useGuide();
  const router = useRouter();
  const { width: winW } = useWindowDimensions();
  const width = Math.max(0, Math.min(winW, MAX_W) - PAD * 2);

  const list = useMemo(() => pois.map((p) => ({ ...p, dist: loc ? distance(loc, { latitude: p.lat, longitude: p.lng }) : null })), [pois, loc]);
  const nearest = loc && list.length ? [...list].sort((a, b) => a.dist - b.dist)[0] : null;
  const heroSource = list.length ? poiImageSource(list[0]) : null;

  const cols = columnsFor(width);
  const size = width ? Math.floor((width - GAP * (cols - 1)) / cols) : 0;
  const gps = permission === 'granted';
  const wide = width >= 760;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 128, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={loading && pois.length > 0} onRefresh={reload} tintColor={C.primary} />}>
        {/* ---------- Hero sơn mài ---------- */}
        <View style={{
          marginHorizontal: PAD, marginTop: 8, borderRadius: 28, overflow: 'hidden',
          backgroundColor: C.primaryDark, ...SHADOW,
        }}>
          {wide && heroSource ? (
            <ImageBackground source={heroSource} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              imageStyle={{ width: '100%', height: '100%' }} resizeMode="cover">
              <View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, HERO_SCRIM]} />
            </ImageBackground>
          ) : null}
          <View pointerEvents="none" style={{ position: 'absolute', top: -70, right: -60, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: 'rgba(240,223,182,0.22)' }} />
          <View pointerEvents="none" style={{ position: 'absolute', top: -40, right: -30, width: 150, height: 150, borderRadius: 75, borderWidth: 1, borderColor: 'rgba(240,223,182,0.16)' }} />
          {wide ? null : <Ionicons name="flower-outline" size={190} color="rgba(240,223,182,0.10)" style={{ position: 'absolute', right: -28, bottom: -56 }} />}

          <View style={{
            paddingHorizontal: 22, paddingTop: wide ? 48 : 24, paddingBottom: 38,
            maxWidth: wide ? 660 : undefined, minHeight: wide ? 330 : undefined, justifyContent: wide ? 'flex-end' : 'flex-start',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{
                width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(240,223,182,0.16)',
                borderWidth: 1, borderColor: 'rgba(240,223,182,0.45)', alignItems: 'center', justifyContent: 'center', marginRight: 10,
              }}>
                <Ionicons name="leaf-outline" size={18} color={C.accentSoft} />
              </View>
              <View style={{ flex: 1 }}>
                <Kicker color="#E7CD9C">{t('kicker')}</Kicker>
                <Text style={{ color: 'rgba(255,246,230,0.55)', fontSize: 10.5, letterSpacing: 1.2, marginTop: 3 }}>
                  LINH ỨNG · ĐÀ NẴNG
                </Text>
              </View>
            </View>

            <Text style={{ fontFamily: FONT.serif, color: '#FFF8EA', fontSize: wide ? 46 : 36, fontWeight: '700', lineHeight: wide ? 54 : 44, marginTop: 18 }}>
              {t('welcome')}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <GoldLine style={{ width: 34, backgroundColor: C.accent }} />
              <Text style={{ color: 'rgba(255,246,230,0.78)', fontSize: 13, marginLeft: 10, flex: 1 }}>{t('welcome_sub')}</Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
              <StatusChip icon={gps ? 'navigate' : 'navigate-outline'} text={gps ? t('gps_chip_on') : t('gps_chip_off')} warn={!gps} />
              {gps ? <StatusChip icon="phone-portrait-outline" text={bg?.started ? t('bg_chip_on') : t('bg_chip_off')} warn={!bg?.started} /> : null}
              {offline ? <StatusChip icon="cloud-offline-outline" text={t('offline_chip')} warn /> : null}
            </View>
          </View>
        </View>

        {/* ---------- Chọn ngôn ngữ ---------- */}
        <View style={{
          flexDirection: 'row', marginHorizontal: PAD + 6, marginTop: -20, padding: 5, borderRadius: 18,
          backgroundColor: C.card, borderWidth: 1, borderColor: C.border, ...SHADOW,
        }}>
          {LANGS.map((l) => {
            const active = lang === l.code;
            return (
              <Pressable key={l.code} onPress={() => setLang(l.code)} accessibilityRole="button" accessibilityState={{ selected: active }}
                style={({ pressed }) => ({
                  flex: 1, paddingVertical: 9, borderRadius: 13, alignItems: 'center',
                  backgroundColor: active ? C.primary : pressed ? C.surface : 'transparent',
                })}>
                <Text numberOfLines={1} style={{ color: active ? C.onPrimary : C.muted, fontWeight: '700', fontSize: 12.5 }}>
                  {l.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ paddingHorizontal: PAD }}>
          {!gps ? <Hint icon="navigate-outline" text={t('gps_off')} /> : null}
          {gps && !bg?.started ? <Hint icon="phone-portrait-outline" text={t('bg_off')} tint={C.infoBg} fg={C.info} /> : null}
          {offline ? <Hint icon="cloud-offline-outline" text={t('offline_mode')} /> : null}

          {error && pois.length ? <Hint icon="alert-circle-outline" text={error} tint={C.dangerBg} fg={C.danger} /> : null}

          {nearest ? (
            <View style={{ marginTop: 22 }}>
              <NearestCard poi={nearest} kicker={t('nearest')} listenLabel={t('listen')} onPress={() => router.push(`/poi/${nearest.id}`)} />
            </View>
          ) : null}

          {/* ---------- Danh sách điểm ---------- */}
          {!(loading && !pois.length) && !(error && !pois.length) && pois.length ? (
            <View style={{ marginTop: 28 }}>
              <Kicker color={C.muted}>{t('tab_explore')}</Kicker>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <SerifTitle style={{ fontSize: 24 }}>{t('all_spots')}</SerifTitle>
                <View style={{ marginLeft: 8, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: C.primaryLight }}>
                  <Text style={{ color: C.primary, fontWeight: '800', fontSize: 12 }}>{list.length}</Text>
                </View>
              </View>
              <GoldLine style={{ marginTop: 10, marginBottom: 16 }} />
            </View>
          ) : null}

          {loading && !pois.length ? <LoadingView text={t('loading')} />
            : error && !pois.length ? <ErrorState title={t('load_error')} message={error} retryLabel={t('retry')} onRetry={reload} />
              : !pois.length ? <EmptyState icon="location-outline" title={t('no_spots')} />
                : null}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
            {size > 0 && list.map((p, i) => (
              <PoiCard key={p.id} poi={p} index={i} size={size} listenLabel={t('listen_short')} onPress={() => router.push(`/poi/${p.id}`)} />
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 26 }}>
            <Ionicons name="lock-closed-outline" size={12} color={C.muted} />
            <Pressable onPress={() => router.push('/admin')} accessibilityRole="link" style={{ marginLeft: 6 }}>
              <Text style={{ color: C.muted, fontSize: 12, letterSpacing: 0.3 }}>{t('admin_login')}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
