import React from 'react';
import { ImageBackground, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../../src/shared/i18n';
import { useGuide } from '../../src/user/guide';
import NarrationPlayer from '../../src/user/NarrationPlayer';
import { Screen } from '../../src/shared/ui';
import { distance } from '../../src/shared/geo';
import { C, FONT, SHADOW } from '../../src/shared/theme';
import { Fade, GoldLine, Kicker } from '../../src/user/ui';
import { poiImageSource } from '../../src/user/poiImages';

function ActionBtn({ icon, title, onPress, kind = 'primary' }) {
  const fg = kind === 'primary' ? C.onPrimary : C.primary;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 50, borderRadius: 15,
        paddingHorizontal: 16, marginTop: 10,
        backgroundColor: kind === 'primary' ? C.primary : kind === 'tonal' ? C.surface : 'transparent',
        borderWidth: kind === 'primary' ? 0 : 1, borderColor: kind === 'tonal' ? C.border : C.primary,
        opacity: pressed ? 0.86 : 1,
      })}>
      <Ionicons name={icon} size={17} color={fg} />
      <Text numberOfLines={1} style={{ color: fg, fontWeight: '700', fontSize: 14, marginLeft: 8 }}>{title}</Text>
    </Pressable>
  );
}

export default function PoiDetail() {
  const { id } = useLocalSearchParams();
  const { t } = useLang();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const { pois, loc, simulate } = useGuide();
  const poi = pois.find((p) => String(p.id) === String(id));
  const d = poi && loc ? Math.round(distance(loc, { latitude: poi.lat, longitude: poi.lng })) : null;
  const source = poi ? poiImageSource(poi) : null;
  const heroH = Math.min(winW, 900) >= 760 ? 340 : 280;

  const hero = (
    <>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(30,19,16,0.12)' }} />
      <Fade style={{ height: '82%' }} alpha={0.92} />
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t('close')}
        style={({ pressed }) => ({
          position: 'absolute', top: insets.top + 12, left: 16, width: 42, height: 42, borderRadius: 21,
          backgroundColor: 'rgba(24,13,10,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)',
          alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1, zIndex: 2,
        })}>
        <Ionicons name="arrow-back" size={20} color="#FFF8EA" />
      </Pressable>
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 18, paddingBottom: 40 }}>
        <Kicker color="#E7CD9C">{t('kicker')}</Kicker>
        <Text style={{ fontFamily: FONT.serif, color: '#FFF8EA', fontSize: 30, fontWeight: '700', lineHeight: 37, marginTop: 6 }}>
          {poi?.title || ''}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <GoldLine style={{ width: 30 }} />
          {d != null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 10, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,253,248,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.26)' }}>
              <Ionicons name="walk-outline" size={12} color="#FFF8EA" />
              <Text style={{ color: '#FFF8EA', fontWeight: '800', fontSize: 11.5, marginLeft: 4 }}>{d} m</Text>
            </View>
          ) : null}
        </View>
      </View>
    </>
  );

  return (
    <Screen noTop>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}>
        <View style={{ width: '100%', maxWidth: 900, alignSelf: 'center' }}>
          <View style={{ height: heroH, backgroundColor: C.primaryDark, overflow: 'hidden' }}>
            {source ? (
              <ImageBackground source={source} style={{ flex: 1 }} imageStyle={{ width: '100%', height: '100%' }} resizeMode="cover">{hero}</ImageBackground>
            ) : (
              <View style={{ flex: 1 }}>
                <Ionicons name="flower-outline" size={180} color="rgba(240,223,182,0.12)" style={{ position: 'absolute', right: -30, top: 30 }} />
                {hero}
              </View>
            )}
          </View>

          <View style={{
            marginHorizontal: 16, marginTop: -28, backgroundColor: C.card, borderRadius: 24,
            borderWidth: 1, borderColor: C.border, padding: 18, paddingTop: 20, ...SHADOW,
          }}>
            <NarrationPlayer poiId={Number(id)} maxHeight={760} hideTitle />
            <View style={{ marginTop: 16 }}>
              <ActionBtn icon="map-outline" title={t('view_map')} kind="tonal"
                onPress={() => router.push({ pathname: '/user/map', params: { poiId: String(id) } })} />
              {poi ? (
                <ActionBtn icon="locate-outline" title={t('simulate')} kind="ghost"
                  onPress={() => { router.back(); simulate(poi); }} />
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
