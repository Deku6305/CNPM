import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Circle, Marker } from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../../src/shared/i18n';
import { useGuide } from '../../src/user/guide';
import MapSheet from '../../src/user/mapsheet';
import { resolvePrefs } from '../../src/shared/prefs';
import { Screen } from '../../src/shared/ui';
import { C, FONT, SHADOW } from '../../src/shared/theme';
import { IconBubble } from '../../src/user/ui';

const FALLBACK = { latitude: 16.1, longitude: 108.278 };

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { poiId } = useLocalSearchParams();
  const { pois } = useGuide();
  const { radiusScale } = resolvePrefs();
  const [sel, setSel] = useState(null);

  useEffect(() => {
    if (poiId && pois.length) {
      const p = pois.find((x) => String(x.id) === String(poiId));
      if (p) setSel(p);
    }
  }, [poiId, pois.length]);

  const c0 = pois[0] ? { latitude: pois[0].lat, longitude: pois[0].lng } : FALLBACK;
  return (
    <Screen noTop>
      <MapView style={{ flex: 1 }} showsUserLocation showsMyLocationButton
        initialRegion={{ ...c0, latitudeDelta: 0.006, longitudeDelta: 0.006 }}>
        {pois.map((p) => (
          <React.Fragment key={p.id}>
            <Circle center={{ latitude: p.lat, longitude: p.lng }} radius={(p.radius || 0) * radiusScale} strokeColor="rgba(192,145,60,0.65)" fillColor="rgba(192,145,60,0.14)" />
            <Marker coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.title} onPress={() => setSel(p)} pinColor={C.primary} />
          </React.Fragment>
        ))}
      </MapView>

      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 10, left: 12, right: 12, alignItems: 'center' }}>
        <View style={{
          maxWidth: 700, width: '100%', flexDirection: 'row', alignItems: 'center',
          backgroundColor: 'rgba(255,253,248,0.96)', borderRadius: 18, borderWidth: 1, borderColor: C.border,
          paddingVertical: 10, paddingHorizontal: 12, ...SHADOW,
        }}>
          <IconBubble name="map-outline" size={17} style={{ width: 36, height: 36, borderRadius: 12, marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: FONT.serif, fontSize: 17, fontWeight: '700', color: C.text }}>{t('map_title')}</Text>
            <Text numberOfLines={1} style={{ fontSize: 11.5, color: C.muted, marginTop: 1 }}>{t('map_sub')}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: C.primaryLight }}>
            <Ionicons name="location" size={12} color={C.primary} />
            <Text style={{ color: C.primary, fontWeight: '800', fontSize: 12, marginLeft: 3 }}>{pois.length}</Text>
          </View>
        </View>
      </View>

      <MapSheet sel={sel} onClose={() => setSel(null)} onListen={() => sel && router.push(`/poi/${sel.id}`)} />
    </Screen>
  );
}
