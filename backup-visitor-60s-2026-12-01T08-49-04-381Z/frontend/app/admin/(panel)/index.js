import React, { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { usePoll } from '../../../src/shared/hooks';
import { BarRow, Banner, Card, ErrorState, H, LoadingView, SectionTitle, StatCard } from '../../../src/shared/ui';
import { C, vnd } from '../../../src/shared/theme';

const DAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const today = () => { const d = new Date(); return `${DAYS[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };

function QuickAction({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({
        width: '31.5%', minHeight: 76, backgroundColor: C.card, borderWidth: 1, borderColor: C.border,
        borderRadius: 14, alignItems: 'center', justifyContent: 'center', padding: 8, opacity: pressed ? 0.8 : 1
      })}>
      <View>
        <Ionicons name={icon} size={24} color={C.primary} />
      </View>
      <Text style={{ color: C.text, fontWeight: '700', fontSize: 12, marginTop: 6, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export default function Overview() {
  const router = useRouter();
  const { token } = useAuth('admin');
  const [stats, setStats] = useState(null);
  const [listens, setListens] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [qrInput, setQrInput] = useState(Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/user` : '');
  const [qrUrl, setQrUrl] = useState('');
  const { err, reload } = usePoll(async () => {
    const [s, l] = await Promise.all([api('/api/admin/stats', { token }), api('/api/admin/listens', { token })]);
    setStats(s); setListens(l);
  }, 10000, [token]);

  const refresh = async () => { setRefreshing(true); await reload(); setRefreshing(false); };

  if (!stats && !listens) {
    return <View style={{ flex: 1, backgroundColor: C.bg }}>{err ? <ErrorState message={err} onRetry={reload} /> : <LoadingView />}</View>;
  }

  // Dòng 47: Kiểm tra nếu listens là mảng thì dùng listens, ngược lại gán mảng rỗng []
  const list = Array.isArray(listens) ? listens : [];

  // Dòng 48: Kiểm tra thêm trường hợp list rỗng để tránh Math.max() bị lỗi nếu cần
  const max = Math.max(1, ...list.map((l) => l.total));
  // Tổng lượt nghe theo ngôn ngữ, cộng từ dữ liệu thật của từng bản thuyết minh
  const langTotals = {};
  list.forEach((l) => Object.entries(l.byLang || {}).forEach(([k, v]) => { langTotals[k] = (langTotals[k] || 0) + v; }));
  const langs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]);
  const langSum = langs.reduce((n, [, v]) => n + v, 0) || 1;

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.primary} />}>
      <H style={{ fontSize: 22 }}>Xin chào, Quản trị viên</H>
      <Text style={{ color: C.muted, marginBottom: 12 }}>{today()}</Text>
      {err ? <Banner kind="danger" text={`Không cập nhật được: ${err}`} /> : null}

      {stats ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <StatCard icon="radio-button-on" color={C.ok} tint={C.okBg} label="Đang truy cập (15 giây qua)" value={stats.online}
              sub={(stats.onlineByLang || []).map((x) => `${x.lang}:${x.n}`).join('  ') || undefined} />
            <StatCard icon="people" label="Tổng lượt người dùng" value={stats.visitors} sub={`+${stats.newToday} hôm nay`} color={C.text} />
            <StatCard icon="headset" color={C.primary} label="Tổng lượt nghe" value={stats.listens} />
            <StatCard icon="navigate" color={C.info} tint={C.infoBg} label="Điểm GPS ẩn danh" value={stats.trackPoints}
              sub="dùng cho bản đồ nhiệt" />
          </View>
        </>
      ) : null}

      <SectionTitle title="Tạo mã QR truy cập website" />
      <Card style={{ alignItems: 'center' }}>
        <Text style={{ color: C.muted, fontSize: 13, textAlign: 'center', marginBottom: 10 }}>Nhập đường dẫn website dành cho người dùng. Mặc định là đường dẫn /user trên địa chỉ web hiện tại.</Text>
        <TextInput
          value={qrInput}
          onChangeText={setQrInput}
          placeholder="https://tenmiencuaban.com/user"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="none"
          keyboardType="url"
          style={{ width: '100%', borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 11, color: C.text, marginBottom: 10 }}
        />
        <Pressable onPress={() => { const value = qrInput.trim(); if (/^https?:\/\//i.test(value)) setQrUrl(value); }}
          style={({ pressed }) => ({ backgroundColor: C.primary, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 18, opacity: pressed ? 0.85 : 1, marginBottom: 12 })}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Tạo mã QR</Text>
        </Pressable>
        {qrUrl ? (
          <View style={{ alignItems: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 12 }}>
            <QRCode value={qrUrl} size={220} />
        </View>
        ) : null}
        {qrUrl ? <Text selectable style={{ color: C.text, fontSize: 12, textAlign: 'center', marginTop: 10 }}>{qrUrl}</Text> : null}
        {qrInput.trim() && !/^https?:\/\//i.test(qrInput.trim()) ? <Text style={{ color: C.danger, fontSize: 12, marginTop: 4 }}>Đường dẫn phải bắt đầu bằng http:// hoặc https://</Text> : null}
      </Card>

      <SectionTitle title="Truy cập nhanh" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 6 }}>
        <QuickAction icon="location" label="POI / điểm tham quan" onPress={() => router.navigate('/admin/pois')} />
        <QuickAction icon="trail-sign" label="Tuyến tham quan" onPress={() => router.navigate('/admin/tours')} />
        <QuickAction icon="musical-notes" label="File audio" onPress={() => router.navigate('/admin/audio')} />
        <QuickAction icon="time" label="Lịch sử nghe" onPress={() => router.navigate('/admin/listens')} />
        <QuickAction icon="analytics" label="Phân tích" onPress={() => router.navigate('/admin/analytics')} />
      </View>

      {langs.length ? (
        <>
          <SectionTitle title="Lượt nghe theo ngôn ngữ" />
          <Card>
            {langs.map(([k, v]) => (
              <BarRow key={k} label={k.toUpperCase()} valueText={String(v)} pct={(v / langSum) * 100} sub={`${Math.round((v / langSum) * 100)}% tổng lượt nghe`} />
            ))}
          </Card>
        </>
      ) : null}

      <SectionTitle title="Lượt nghe từng bản thuyết minh" />
      {list.length === 0 ? (
        <Card><Text style={{ color: C.muted, textAlign: 'center' }}>Chưa có bản thuyết minh nào</Text></Card>
      ) : list.map((l) => (
        <Card key={l.id}>
          <BarRow label={l.title} valueText={String(l.total)} pct={(l.total / max) * 100}
            sub={Object.keys(l.byLang || {}).length ? Object.entries(l.byLang).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('   ') : 'Chưa có lượt nghe'} />
        </Card>
      ))}
    </ScrollView>
  );
}