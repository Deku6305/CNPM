import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import L from 'leaflet';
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

// Ghim tròn có số thứ tự, tông sơn mài – mạ vàng
const pin = (n) => L.divIcon({
  className: 'linhung-pin',
  html: `<div style="width:28px;height:28px;border-radius:14px;background:#FFFDF8;border:2px solid #C0913C;box-shadow:0 4px 10px rgba(58,31,20,.35);display:flex;align-items:center;justify-content:center;font:700 12px Georgia,serif;color:#8A2B1B">${n}</div>`,
  iconSize: [28, 28], iconAnchor: [14, 14], tooltipAnchor: [0, -14],
});

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { poiId } = useLocalSearchParams();
  const { pois, loc } = useGuide();
  const { radiusScale } = resolvePrefs();

  const divRef = useRef(null);
  const map = useRef(null);
  const poiLayer = useRef(null);
  const meLayer = useRef(null);
  const centered = useRef(false);

  const [sel, setSel] = useState(null);

  // Khởi tạo bản đồ một lần
  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const l = document.createElement('link');
      l.id = 'leaflet-css'; l.rel = 'stylesheet';
      l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(l);
    }
    // Điều khiển Leaflet phải né thẻ tiêu đề và thanh tab nổi
    if (!document.getElementById('linhung-map-css')) {
      const s = document.createElement('style');
      s.id = 'linhung-map-css';
      s.textContent = `
        .leaflet-top.leaflet-left { top: 92px; left: 12px; }
        .leaflet-control-zoom { border: 1px solid #EADFCB !important; border-radius: 12px !important; overflow: hidden; box-shadow: 0 8px 18px rgba(58,31,20,.16) !important; }
        .leaflet-control-zoom a { background: #FFFDF8 !important; color: #8A2B1B !important; border-bottom-color: #EADFCB !important; font-weight: 700; }
        .leaflet-control-zoom a:hover { background: #F7E6D2 !important; }
      `;
      document.head.appendChild(s);
    }
    const m = L.map(divRef.current, { attributionControl: false }).setView([FALLBACK.latitude, FALLBACK.longitude], 17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(m);
    poiLayer.current = L.layerGroup().addTo(m);
    meLayer.current = L.layerGroup().addTo(m);
    map.current = m;
    setTimeout(() => m.invalidateSize(), 100);
    return () => { m.remove(); map.current = null; };
  }, []);

  // Vẽ POI: vòng tròn bán kính + ghim số thứ tự
  useEffect(() => {
    if (!map.current) return;
    poiLayer.current.clearLayers();
    pois.forEach((p, i) => {
      L.circle([p.lat, p.lng], { radius: (p.radius || 0) * radiusScale, color: '#C0913C', fillColor: '#C0913C', fillOpacity: 0.14, weight: 1.5 })
        .addTo(poiLayer.current);
      L.marker([p.lat, p.lng], { icon: pin(i + 1) })
        .bindTooltip(p.title)
        .on('click', () => setSel(p))
        .addTo(poiLayer.current);
    });
    if (pois.length && !centered.current) {
      const bounds = L.latLngBounds(pois.map((p) => [p.lat, p.lng]));
      map.current.fitBounds(bounds, { padding: [56, 56], maxZoom: 18 });
      centered.current = true;
    }
  }, [pois]);

  // Vị trí của bạn
  useEffect(() => {
    if (!map.current || !loc) return;
    meLayer.current.clearLayers();
    L.circleMarker([loc.latitude, loc.longitude], { radius: 8, color: '#FFFDF8', weight: 3, fillColor: '#2E6B58', fillOpacity: 1 })
      .addTo(meLayer.current);
  }, [loc]);

  useEffect(() => {
    if (poiId && pois.length) {
      const p = pois.find((x) => String(x.id) === String(poiId));
      if (p) setSel(p);
    }
  }, [poiId, pois.length]);

  return (
    <Screen noTop>
      <View style={{ flex: 1 }}>
        {/* Bản đồ (thẻ div, chỉ dùng được ở file .web.js) */}
        <div ref={divRef} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }} />

        {/* Thẻ tiêu đề nổi trên bản đồ */}
        <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 10, left: 12, right: 12, zIndex: 20, alignItems: 'center' }}>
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

        <MapSheet sel={sel} onClose={() => setSel(null)} onListen={() => sel && router.push(`/poi/${sel.id}`)} footnote="Nền đồ: © OpenStreetMap" />
      </View>
    </Screen>
  );
}
