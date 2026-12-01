import React, { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { usePoll } from '../../../src/shared/hooks';
import { BarRow, Badge, Banner, Btn, Card, Chip, ErrorState, H, LoadingView, SectionTitle, StatCard } from '../../../src/shared/ui';
import { C } from '../../../src/shared/theme';

const DAYS = [7, 14, 30, 90];
const LANGS = { vi: 'Tiếng Việt', en: 'English', zh: '中文', ko: '한국어', ja: '日本語', fr: 'Français' };
const hourLabel = (h) => `${String(h).padStart(2, '0')}:00`;

// Bản đồ nhiệt đơn giản: mỗi điểm GPS ẩn danh (~110 m) là một chấm, càng nhiều càng đậm/lớn.
// Chỉ trực quan hoá toạ độ tương đối trong khung, không cần thư viện bản đồ.
function Heatmap({ points }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  if (!points || !points.length) {
    return (
      <Card>
        <Text style={{ color: C.muted, textAlign: 'center' }}>Chưa có dữ liệu toạ độ trong khoảng thời gian này.</Text>
      </Card>
    );
  }
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const spanLat = Math.max(maxLat - minLat, 0.0015);
  const spanLng = Math.max(maxLng - minLng, 0.0015);
  const maxN = Math.max(...points.map((p) => p.n)) || 1;

  return (
    <Card>
      <View
        onLayout={(e) => setBox({ w: e.nativeEvent.layout.width - 2, h: e.nativeEvent.layout.width - 2 })}
        style={{ width: '100%', aspectRatio: 1, backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
        {box.w > 0 ? points.map((p, i) => {
          const x = ((p.lng - minLng + (spanLng - (maxLng - minLng)) / 2) / spanLng) * box.w; // căng giữa khung
          const y = box.h - ((p.lat - minLat + (spanLat - (maxLat - minLat)) / 2) / spanLat) * box.h;
          const size = 10 + Math.round(26 * Math.sqrt(p.n / maxN));
          const opacity = 0.25 + 0.65 * (p.n / maxN);
          return (
            <View key={`${p.lat}-${p.lng}-${i}`}
              style={{
                position: 'absolute', left: Math.max(0, Math.min(box.w - size, x - size / 2)),
                top: Math.max(0, Math.min(box.h - size, y - size / 2)),
                width: size, height: size, borderRadius: size / 2,
                backgroundColor: C.primary, opacity,
              }} />
          );
        }) : null}
      </View>
      <Text style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>
        {points.length} ô · {Math.min(...lats).toFixed(4)}…{Math.max(...lats).toFixed(4)} vĩ độ,
        {' '}{Math.min(...lngs).toFixed(4)}…{Math.max(...lngs).toFixed(4)} kinh độ
      </Text>
    </Card>
  );
}

export default function Analytics() {
  const { token } = useAuth('admin');
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const { reload, err } = usePoll(async () => {
    setData(await api(`/api/admin/analytics?days=${days}`, { token }));
  }, 30000, [token, days]);

  const refresh = async () => { setRefreshing(true); await reload(); setRefreshing(false); };

  if (!data) {
    return <View style={{ flex: 1, backgroundColor: C.bg }}>{err ? <ErrorState message={err} onRetry={reload} /> : <LoadingView />}</View>;
  }

  const { summary, topPois = [], perDay = [], perHour = [], byLang = [], heatmap = [], tracks = {} } = data;
  const maxTop = Math.max(1, ...topPois.map((p) => p.total));
  const maxDay = Math.max(1, ...perDay.map((d) => d.total));
  const maxHour = Math.max(1, ...perHour.map((h) => h.total));
  const langSum = byLang.reduce((n, l) => n + l.total, 0) || 1;
  const dayLabels = perDay.map((d) => d.day.slice(8) + '/' + d.day.slice(5, 7));

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.primary} />}>
      <H style={{ fontSize: 22, marginBottom: 4 }}>Phân tích sử dụng</H>
      <Text style={{ color: C.muted, marginBottom: 10 }}>Số liệu ẩn danh: không lưu tên hay tài khoản người nghe.</Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 2 }}>
        {DAYS.map((d) => <Chip key={d} label={`${d} ngày`} active={days === d} onPress={() => setDays(d)} />)}
      </View>

      {err ? <Banner kind="danger" text={`Không cập nhật được: ${err}`} /> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <StatCard icon="headset" label="Lượt nghe" value={summary.totalListens} sub={`${days} ngày gần nhất`} />
        <StatCard icon="phone-portrait" label="Thiết bị ẩn danh" value={summary.uniqueDevices} color={C.info} tint={C.infoBg} />
        <StatCard icon="time" label="Thời lượng TB" value={`${summary.avgDurationSec}s`} sub="mỗi lượt nghe" color={C.warn} tint={C.warnBg} />
        <StatCard icon="checkmark-done" label="Tỉ lệ nghe hết" value={`${summary.completionRate}%`} color={C.ok} tint={C.okBg} />
      </View>

      <SectionTitle title="Top điểm được nghe nhiều" />
      <Card>
        {topPois.length ? topPois.map((p) => (
          <BarRow key={p.id} label={`${p.code} · ${p.title}`} valueText={String(p.total)} pct={(p.total / maxTop) * 100}
            sub={`${p.avgDurationSec}s trung bình · nghe hết ${p.completionRate}%`} />
        )) : <Text style={{ color: C.muted }}>Chưa có dữ liệu.</Text>}
      </Card>

      <SectionTitle title="Lượt nghe theo ngày" />
      <Card>
        {perDay.length ? perDay.map((d, i) => (
          <BarRow key={d.day} label={dayLabels[i]} valueText={String(d.total)} pct={(d.total / maxDay) * 100} />
        )) : <Text style={{ color: C.muted }}>Chưa có dữ liệu.</Text>}
      </Card>

      <SectionTitle title="Khung giờ khách nghe" />
      <Card>
        {perHour.length ? perHour.map((h) => (
          <BarRow key={h.hour} label={hourLabel(h.hour)} valueText={String(h.total)} pct={(h.total / maxHour) * 100}
            color={C.info} track={C.infoBg} />
        )) : <Text style={{ color: C.muted }}>Chưa có dữ liệu.</Text>}
      </Card>

      <SectionTitle title="Ngôn ngữ người nghe" />
      <Card>
        {byLang.length ? byLang.map((l) => (
          <BarRow key={l.lang} label={LANGS[l.lang] || l.lang} valueText={String(l.total)}
            pct={(l.total / langSum) * 100} sub={`${Math.round((l.total / langSum) * 100)}% tổng lượt nghe`} />
        )) : <Text style={{ color: C.muted }}>Chưa có dữ liệu.</Text>}
      </Card>

      <SectionTitle title="Bản đồ nhiệt di chuyển" right={
        <Badge text={`${tracks.points || 0} điểm · ${tracks.devices || 0} thiết bị`} color={C.info} bg={C.infoBg} />
      } />
      <Heatmap points={heatmap} />

      <Card style={{ marginTop: 12, backgroundColor: C.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Ionicons name="shield-checkmark" size={18} color={C.primary} />
          <Text style={{ color: C.text, flex: 1, marginLeft: 8, fontSize: 13, lineHeight: 19 }}>
            Toạ độ được làm tròn ~110 m và chỉ gắn với mã thiết bị ngẫu nhiên. Không lưu email, số điện thoại
            hay nội dung cá nhân của khách.
          </Text>
        </View>
      </Card>

      <Btn kind="ghost" title="↻ Cập nhật số liệu" onPress={refresh} loading={refreshing} style={{ marginTop: 6 }} />
    </ScrollView>
  );
}
