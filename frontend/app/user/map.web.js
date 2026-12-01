import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import L from 'leaflet';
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

  const divRef = useRef(null);
  const map = useRef(null);
  const poiLayer = useRef(null);
  const routeLayer = useRef(null);
  const meLayer = useRef(null);
  const centered = useRef(false);

  const [route, setRoute] = useState(null);
  const [label, setLabel] = useState('');
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  // Khởi tạo bản đồ một lần
  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const l = document.createElement('link');
      l.id = 'leaflet-css'; l.rel = 'stylesheet';
      l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(l);
    }
    const m = L.map(divRef.current).setView([FALLBACK.latitude, FALLBACK.longitude], 17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap',
    }).addTo(m);
    poiLayer.current = L.layerGroup().addTo(m);
    routeLayer.current = L.layerGroup().addTo(m);
    meLayer.current = L.layerGroup().addTo(m);
    map.current = m;
    setTimeout(() => m.invalidateSize(), 100);
    return () => { m.remove(); map.current = null; };
  }, []);

  // Vẽ POI: vòng tròn bán kính + chấm
  useEffect(() => {
    if (!map.current) return;
    poiLayer.current.clearLayers();
    pois.forEach((p) => {
      L.circle([p.lat, p.lng], { radius: (p.radius || 0) * radiusScale, color: '#9A3412', fillColor: '#9A3412', fillOpacity: 0.15, weight: 2 })
        .addTo(poiLayer.current);
      L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 2, fillColor: '#9A3412', fillOpacity: 1 })
        .bindTooltip(p.title)
        .on('click', () => setSel(p))
        .addTo(poiLayer.current);
    });
    if (pois.length && !centered.current) {
      map.current.setView([pois[0].lat, pois[0].lng], 17);
      centered.current = true;
    }
  }, [pois]);

  // Vị trí của bạn
  useEffect(() => {
    if (!map.current || !loc) return;
    meLayer.current.clearLayers();
    L.circleMarker([loc.latitude, loc.longitude], { radius: 8, color: '#fff', weight: 3, fillColor: '#2563EB', fillOpacity: 1 })
      .addTo(meLayer.current);
  }, [loc]);

  // Vẽ tuyến đường
  useEffect(() => {
    if (!map.current) return;
    routeLayer.current.clearLayers();
    if (!route) return;
    const pts = route.coordinates.map((c) => [c.latitude, c.longitude]);
    const line = L.polyline(pts, { color: C.primary, weight: 5 }).addTo(routeLayer.current);
    map.current.fitBounds(line.getBounds(), { paddingTopLeft: [50, 80], paddingBottomRight: [50, 260] });
  }, [route]);

  const fetchRoute = async (points, lbl) => {
    const request = ++routeRequest.current;
    setBusy(true); setErr(null); setRoute(null); setLabel(lbl);
    try {
      const q = points.map((p) => `${p.latitude},${p.longitude}`).join(';');
      const r = await api(`/api/route?points=${q}`);
      if (request !== routeRequest.current) return;
      setRoute(r); setLabel(lbl);
    } catch (e) {
      if (request === routeRequest.current) setErr(e.message);
    } finally {
      if (request === routeRequest.current) setBusy(false);
    }
  };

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

  return (
    <Screen noTop>
      <View style={{ flex: 1 }}>
        {/* Bản đồ (thẻ div, chỉ dùng được ở file .web.js) */}
        <div ref={divRef} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }} />
        <MapSheet sel={sel} onClose={() => setSel(null)} onDirections={() => sel && directionsTo(sel)}
          onListen={() => sel && router.push(`/poi/${sel.id}`)}
          busy={busy} err={err} route={route} label={label} tours={tours} onTour={showTour}
          style={{ zIndex: 10, maxWidth: 700, width: '100%', alignSelf: 'center' }} />
      </View>
    </Screen>
  );
}