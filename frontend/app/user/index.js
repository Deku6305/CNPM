import React, { useMemo, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLang, LANGS } from '../../src/shared/i18n';
import { useGuide } from '../../src/user/guide';
import { distance } from '../../src/shared/geo';
import { Banner, Btn, Chip, EmptyState, ErrorState, H, LoadingView, Screen } from '../../src/shared/ui';
import { C } from '../../src/shared/theme';
import { API_URL } from '../../src/config';
import { poiImage } from '../../src/user/poiImages';

const GAP = 12;
const imgUrl = (u) => (!u ? null : /^https?:/.test(u) ? u : `${API_URL}${u}`);

// Số cột tự đổi theo bề rộng: điện thoại 2 cột, màn rộng 3-4 cột
const columnsFor = (w) => (w >= 900 ? 4 : w >= 600 ? 3 : 2);

function PoiTile({ p, index, size, onPress, listenLabel }) {
  const remote = imgUrl(p.imageUrl);
  const source = remote ? { uri: remote } : poiImage(p.code);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={p.title}
      style={({ pressed }) => ({ width: size, height: size, opacity: pressed ? 0.88 : 1 })}>
      <View style={{ flex: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
        <View style={{ flex: 1, backgroundColor: C.primaryLight }}>
          {source ? (
            <Image source={source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="business" size={34} color={C.primary} />
            </View>
          )}
          <View style={{ position: 'absolute', top: 8, left: 8, width: 26, height: 26, borderRadius: 13, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{index + 1}</Text>
          </View>
          {p.dist != null ? (
            <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ color: C.primaryDark, fontWeight: '700', fontSize: 12 }}>{Math.round(p.dist)} m</Text>
            </View>
          ) : null}
        </View>
        <View style={{ padding: 10 }}>
          <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '700', color: C.text, minHeight: 36 }}>{p.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
            <Ionicons name="headset" size={14} color={C.primary} />
            <Text numberOfLines={1} style={{ color: C.primary, fontWeight: '700', fontSize: 12, marginLeft: 4, flex: 1 }}>{listenLabel}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function Explore() {
  const { t, lang, setLang } = useLang();
  const { pois, tours, loc, permission, error, loading, reload, offline, bg } = useGuide();
  const [showTours, setShowTours] = useState(false);
  const router = useRouter();
  const { width: winW } = useWindowDimensions();
  // Bề rộng vùng nội dung: tối đa 1100px, trừ padding 16px mỗi bên
  const width = Math.max(0, Math.min(winW, 1100) - 32);

  const list = useMemo(() => pois.map((p) => ({ ...p, dist: loc ? distance(loc, { latitude: p.lat, longitude: p.lng }) : null })), [pois, loc]);
  const nearest = loc && list.length ? [...list].sort((a, b) => a.dist - b.dist)[0] : null;

  const cols = columnsFor(width);
  const size = width ? Math.floor((width - GAP * (cols - 1)) / cols) : 0;
  const openTour = (tour) => {
    setShowTours(false);
    router.navigate({ pathname: '/user/map', params: {
      poiId: '', tourId: String(tour.id), tourRequest: String(Date.now()),
    } });
  };

  const gps = permission === 'granted';

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 28, maxWidth: 1100, width: '100%', alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={loading && pois.length > 0} onRefresh={reload} tintColor={C.primary} />}>
        <H style={{ fontSize: 26 }}>{t('welcome')}</H>
        <Text style={{ color: C.muted, marginTop: 2, marginBottom: 14 }}>{t('welcome_sub')}</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
          {LANGS.map((l) => <Chip key={l.code} label={l.label} active={lang === l.code} onPress={() => setLang(l.code)} />)}
        </ScrollView>

        {/* Gợi ý tham quan ngay trên trang Khám phá */}
        <View style={{ marginBottom: 14 }}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showTours }}
            onPress={() => setShowTours((open) => !open)}
            style={({ pressed }) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center',
              minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
              backgroundColor: C.primaryLight, opacity: pressed ? 0.8 : 1 })}>
            <Ionicons name="compass-outline" size={20} color={C.primary} />
            <Text style={{ color: C.primaryDark, fontWeight: '700', fontSize: 13, marginHorizontal: 8 }}>{t('tour_suggest')}</Text>
            <Ionicons name={showTours ? 'chevron-up' : 'chevron-down'} size={16} color={C.primary} />
          </Pressable>
          {showTours ? (
            <View style={{ marginTop: 8, backgroundColor: C.card, borderColor: C.border, borderWidth: 1, borderRadius: 14, padding: 12 }}>
              <Text style={{ color: C.muted, fontWeight: '700', marginBottom: 8 }}>{t('tours')}</Text>
              {tours.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {tours.map((tr) => <Chip key={tr.id} label={`${tr.name} · ${tr.duration}′`} onPress={() => openTour(tr)} />)}
                </View>
              ) : (
                <>
                  <Text style={{ color: C.muted }}>{loading ? t('loading') : error || t('no_tours')}</Text>
                  {!loading && error ? <Btn small kind="ghost" title={t('retry')} onPress={reload} style={{ alignSelf: 'flex-start', marginTop: 8 }} /> : null}
                </>
              )}
            </View>
          ) : null}
        </View>

        {offline ? <Banner kind="warn" text={t('offline_mode')} /> : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: gps ? C.okBg : C.warnBg, borderRadius: 12, padding: 12, marginBottom: 14 }}>
          <Ionicons name={gps ? 'navigate' : 'warning'} size={18} color={gps ? C.ok : C.warn} />
          <Text style={{ color: C.text, flex: 1, marginLeft: 10, fontSize: 13, lineHeight: 19 }}>{gps ? t('gps_on') : t('gps_off')}</Text>
        </View>

        {gps && !bg?.started ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.infoBg, borderRadius: 12, padding: 12, marginBottom: 14 }}>
            <Ionicons name="phone-portrait-outline" size={18} color={C.info} />
            <Text style={{ color: C.text, flex: 1, marginLeft: 10, fontSize: 13, lineHeight: 19 }}>{t('bg_off')}</Text>
          </View>
        ) : null}

        {nearest ? (
          <View style={{ backgroundColor: C.primary, borderRadius: 16, padding: 16, marginBottom: 16 }}>
            <Text style={{ color: '#FED7AA', fontWeight: '600', fontSize: 13 }}>{t('nearest')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Text numberOfLines={2} style={{ color: '#fff', fontSize: 19, fontWeight: '800', flex: 1, paddingRight: 8 }}>{nearest.title}</Text>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{Math.round(nearest.dist)} m</Text>
            </View>
            <Btn small kind="ghost" title={`🎧 ${t('listen')}`} style={{ marginTop: 12, borderColor: '#fff' }}
              onPress={() => router.push(`/poi/${nearest.id}`)} />
          </View>
        ) : null}

        {error && pois.length ? <Banner kind="danger" text={error} /> : null}

        {loading && !pois.length ? <LoadingView text={t('loading')} />
          : error && !pois.length ? <ErrorState title={t('load_error')} message={error} retryLabel={t('retry')} onRetry={reload} />
            : !pois.length ? <EmptyState icon="location-outline" title={t('no_spots')} />
              : null}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
          {size > 0 && list.map((p, i) => (
            <PoiTile key={p.id} p={p} index={i} size={size} listenLabel={t('listen')} onPress={() => router.push(`/poi/${p.id}`)} />
          ))}
        </View>

        {/* Lối vào trang quản trị (CMS) */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
          <Pressable onPress={() => router.push('/staff')} style={{ marginRight: 24 }}><Text style={{ color: C.muted, fontSize: 12 }}>{t('staff_login')}</Text></Pressable>
          <Pressable onPress={() => router.push('/admin')} accessibilityRole="link">
            <Text style={{ color: C.muted, fontSize: 12 }}>{t('admin_login')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}
