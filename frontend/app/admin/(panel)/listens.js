import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, Text, View } from 'react-native';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, LoadingView, SectionTitle, StatCard } from '../../../src/shared/ui';
import { C } from '../../../src/shared/theme';

const DAYS = [7, 14, 30, 90];
const SOURCES = { auto: ['Tự động', C.ok, C.okBg], manual: ['Chọn tay', C.primary, C.primaryLight], off: ['Ngoại tuyến', C.warn, C.warnBg] };
const PAGE = 25;

const timeText = (iso) => {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}`;
};
const durText = (ms) => {
  const s = Math.round((Number(ms) || 0) / 1000);
  if (!s) return '—';
  return s >= 60 ? `${Math.floor(s / 60)}p${String(s % 60).padStart(2, '0')}s` : `${s}s`;
};
// Ẩn danh: chỉ hiện 4 ký tự cuối của mã thiết bị
const deviceShort = (id) => (id ? `…${String(id).slice(-4)}` : '—');

const toCsv = (rows) => {
  const head = ['id', 'thoi_gian', 'poi_code', 'poi_title', 'ngon_ngu', 'nguon', 'thoi_luong_giay', 'hoan_thanh', 'thiet_bi'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const body = rows.map((r) => [
    r.id, new Date(r.createdAt).toISOString(), r.poi_code, r.poi_title, r.lang, r.source,
    Math.round((r.durationMs || 0) / 1000), r.completed ? 1 : 0, deviceShort(r.deviceId),
  ].map(esc).join(','));
  return [head.join(','), ...body].join('\n');
};

export default function ListensHistory() {
  const { token } = useAuth('admin');
  const [days, setDays] = useState(7);
  const [rows, setRows] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (targetPage, replace) => {
    setBusy(true);
    try {
      const data = await api(`/api/admin/listens/history?days=${days}&page=${targetPage}&size=${PAGE}`, { token });
      setTotal(data.total || 0);
      setPage(data.page || targetPage);
      setRows((prev) => (replace || !prev ? data.rows || [] : [...prev, ...(data.rows || [])]));
      setErr(null);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }, [days, token]);

  useEffect(() => { setRows(null); load(1, true); }, [load]);

  const refresh = () => load(1, true);
  const loadMore = () => { if (!busy && rows && rows.length < total) load(page + 1, false); };

  const exportCsv = () => {
    if (Platform.OS !== 'web' || !rows) return;
    try {
      const blob = new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lich-su-nghe-${days}ngay.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { /* trình duyệt chặn tải file */ }
  };

  const summary = (() => {
    const list = rows || [];
    const devices = new Set(list.map((r) => r.deviceId).filter(Boolean));
    const done = list.filter((r) => r.completed).length;
    const avg = list.length ? Math.round(list.reduce((n, r) => n + (r.durationMs || 0), 0) / list.length / 1000) : 0;
    return { devices: devices.size, done, avg, bySource: list.reduce((acc, r) => { acc[r.source] = (acc[r.source] || 0) + 1; return acc; }, {}) };
  })();

  const header = (
    <View>
      <SectionTitle title="Lịch sử lượt nghe" right={<Badge text={`${total} lượt`} color={C.primary} bg={C.primaryLight} />} />
      {err ? <Banner kind="danger" text={err} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 }}>
        {DAYS.map((d) => <Chip key={d} label={`${d} ngày`} active={days === d} onPress={() => setDays(d)} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <StatCard icon="headset" label="Lượt nghe đã tải" value={rows ? rows.length : '…'} sub={`trong ${days} ngày`} />
        <StatCard icon="phone-portrait" label="Thiết bị khác nhau" value={summary.devices} color={C.info} tint={C.infoBg} />
        <StatCard icon="checkmark-done" label="Nghe hết" value={summary.done} sub={`${summary.avg}s trung bình`} color={C.ok} tint={C.okBg} />
        <StatCard icon="time" label="Thời lượng TB" value={`${summary.avg}s`} color={C.warn} tint={C.warnBg} />
      </View>
      {Object.keys(summary.bySource).length ? (
        <Card>
          <Text style={{ fontWeight: '800', color: C.text, marginBottom: 8 }}>Nguồn kích hoạt (đã tải)</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Object.entries(summary.bySource).map(([k, n]) => {
              const meta = SOURCES[k] || [k, C.muted, C.subtle];
              return (
                <View key={k} style={{ marginRight: 8, marginBottom: 6 }}>
                  <Badge text={`${meta[0]}: ${n}`} color={meta[1]} bg={meta[2]} />
                </View>
              );
            })}
          </View>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
        <Btn small kind="ghost" title="↻ Làm mới" onPress={refresh} loading={busy && !rows} style={{ marginRight: 8, marginBottom: 6 }} />
        {Platform.OS === 'web' && rows && rows.length ? (
          <Btn small kind="ghost" title="⤓ Xuất CSV" onPress={exportCsv} style={{ marginBottom: 6 }} />
        ) : null}
      </View>
    </View>
  );

  if (!rows) {
    return <View style={{ flex: 1, backgroundColor: C.bg }}>{err ? <ErrorState message={err} onRetry={refresh} /> : <LoadingView />}</View>;
  }

  return (
    <FlatList data={rows} keyExtractor={(r) => String(r.id)} contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
      onRefresh={refresh} refreshing={busy && !!rows} ListHeaderComponent={header}
      ListEmptyComponent={<EmptyState icon="headset-outline" title="Chưa có lượt nghe"
        text={`Không có lượt nghe nào trong ${days} ngày qua.`} />}
      ListFooterComponent={rows.length < total ? (
        <Btn kind="ghost" title={`Xem thêm (${rows.length}/${total})`} loading={busy} onPress={loadMore} style={{ marginTop: 6 }} />
      ) : rows.length ? (
        <Text style={{ color: C.muted, textAlign: 'center', fontSize: 12 }}>Đã hiện toàn bộ {total} lượt</Text>
      ) : null}
      renderItem={({ item: r }) => {
        const meta = SOURCES[r.source] || [r.source, C.muted, C.subtle];
        return (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontWeight: '800', color: C.text }} numberOfLines={2}>{r.poi_title || r.poi_code}</Text>
                <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
                  {r.poi_code} · {timeText(r.createdAt)} · {deviceShort(r.deviceId)}
                </Text>
              </View>
              <Badge text={(r.lang || '?').toUpperCase()} color={C.primary} bg={C.primaryLight} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
              <View style={{ marginRight: 6, marginBottom: 4 }}><Badge text={meta[0]} color={meta[1]} bg={meta[2]} /></View>
              <View style={{ marginRight: 6, marginBottom: 4 }}><Badge text={durText(r.durationMs)} color={C.text} bg={C.subtle} /></View>
              {r.completed
                ? <Badge text="✓ Nghe hết" color={C.ok} bg={C.okBg} />
                : <Badge text="Chưa hết" color={C.warn} bg={C.warnBg} />}
            </View>
          </Card>
        );
      }} />
  );
}
