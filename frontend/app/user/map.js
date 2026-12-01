import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import MapView, { Circle, Marker, Polyline } from 'react-native-maps';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/shared/api';
import { useGuide } from '../../src/user/guide';
import { useLang } from '../../src/shared/i18n';
import MapSheet from '../../src/user/mapsheet';
import { resolvePrefs } from '../../src/shared/prefs';
import { Screen } from '../../src/shared/ui';
import { C } from '../../src/shared/theme';

const FALLBACK = { latitude: 16.1, longitude: 108.278 };

export default function MapScreen() {
  const router = useRouter();
  const { poiId, tourId, tourRequest } = useLocalSearchParams();
  const { t } = useLang();
  const { radiusScale } = resolvePrefs();
  const handledTour = useRef(null);
  const routeRequest = useRef(0);
  const { pois, tours, loc } = useGuide();
  const ref = useRef(null);
  const [route, setRoute] = useState(null);
  const [label, setLabel] = useState('');
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const fetchRoute = async (points, lbl) => {
    const request = ++routeRequest.current;
    setBusy(true); setErr(null); setRoute(null); setLabel(lbl);
    try {
      const q = points.map((p) => `${p.latitude},${p.longitude}`).join(';');
      const r = await api(`/api/route?points=${q}`);
      if (request !== routeRequest.current) return;
      setRoute(r); setLabel(lbl);
      ref.current?.fitToCoordinates(r.coordinates, { edgePadding: { top: 80, right: 50, bottom: 300, left: 50 }, animated: true });
    } catch (e) {
      if (request === routeRequest.current) setErr(e.message);
    } finally {
      if (request === routeRequest.current) setBusy(false);
    }
  };

  // Chỉ đường từ vị trí hiện tại (hoặc cổng chùa nếu chưa có GPS) tới POI
  const directionsTo = (p) => {
    const gate = pois[0];
    const from = loc || (gate && gate.id !== p.id ? { latitude: gate.lat, longitude: gate.lng } : null);
    if (!from) return;
    fetchRoute([from, { latitude: p.lat, longitude: p.lng }], p.title);
  };
  const showTour = (tour) => {
    setSel(null);
    const pts = (tour.stops || []).map((s) => ({ latitude: s.lat, longitude: s.lng }));
    if (pts.length < 2 || pts.some((p) => !Number.isFinite(p.latitude) || !Number.isFinite(p.longitude))) {
      ++routeRequest.current;
      setRoute(null); setLabel(''); setBusy(false); setErr(t('route_invalid'));
      return;
    }
    fetchRoute(pts, tour.name);
  };

  // Nhận tuyến từ trang Khám phá, kể cả khi tab Bản đồ đã được mở trước đó.
  useEffect(() => {
    if (!tourId || poiId) { handledTour.current = null; return; }
    const key = `${tourId}:${tourRequest || ''}`;
    if (handledTour.current === key) return;
    const tour = tours.find((tr) => String(tr.id) === String(tourId));
    if (!tour) return; // Dữ liệu có thể chưa tải xong.
    handledTour.current = key;
    showTour(tour);
  }, [tourId, tourRequest, poiId, tours]);

  useEffect(() => {
    if (poiId && pois.length) {
      const p = pois.find((x) => String(x.id) === String(poiId));
      if (p) { setSel(p); directionsTo(p); }
    }
  }, [poiId, pois.length]);

  const c0 = pois[0] ? { latitude: pois[0].lat, longitude: pois[0].lng } : FALLBACK;
  return (
    <Screen noTop>
      <MapView ref={ref} style={{ flex: 1 }} showsUserLocation showsMyLocationButton
        initialRegion={{ ...c0, latitudeDelta: 0.006, longitudeDelta: 0.006 }}>
        {pois.map((p) => (
          <React.Fragment key={p.id}>
            <Circle center={{ latitude: p.lat, longitude: p.lng }} radius={(p.radius || 0) * radiusScale} strokeColor="rgba(154,52,18,0.6)" fillColor="rgba(154,52,18,0.15)" />
            <Marker coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.title} onPress={() => setSel(p)} />
          </React.Fragment>
        ))}
        {route ? <Polyline coordinates={route.coordinates} strokeColor={C.primary} strokeWidth={5} /> : null}
      </MapView>

      <MapSheet sel={sel} onClose={() => setSel(null)} onDirections={() => sel && directionsTo(sel)}
        onListen={() => sel && router.push(`/poi/${sel.id}`)}
        busy={busy} err={err} route={route} label={label} tours={tours} onTour={showTour} />
    </Screen>
  );
}
