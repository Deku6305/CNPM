// Danh sách đơn dịch vụ dùng cho cả admin và staff: xem SĐT, xác nhận đã nhận tiền
import React, { useRef, useState } from 'react';
import { Modal, FlatList, Linking, Text, View } from 'react-native';
import { api } from './api';
import { useAuth } from './auth';
import { usePoll } from './hooks';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, LoadingView, SearchBar } from './ui';
import { C, vnd } from './theme';

const FILTERS = [['pending', 'Chờ thanh toán'], ['paid', 'Đã thanh toán'], ['used', 'Đã dùng'], ['', 'Tất cả']];
const ST = {
  pending: ['Chờ thanh toán', C.warn, C.warnBg], paid: ['Đã thanh toán', C.ok, C.okBg],
  used: ['Đã sử dụng', C.info, C.infoBg], cancelled: ['Đã huỷ', C.danger, C.dangerBg],
};
const ICON = { LUNCH: '🍱', ECART: '🚐', GUIDE: '🧑‍🏫' };

export default function OrderList({ role }) {
  const { token } = useAuth(role);
  const [filter, setFilter] = useState('pending');
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const { reload } = usePoll(async () => {
    setOrders(await api(`/api/staff/orders?status=${filter}`, { token }));
    setErr(null);
  }, 8000, [filter, token]);

  const act = (path, o, confirmText, doneText) => {
    setActionError(null);
    setAction({ path, o, confirmText, doneText });
  };
  const confirmAction = async () => {
    if (!action || busy) return;
    setBusy(true); setActionError(null);
    try {
      await api(action.path, { method: 'POST', token });
      setNotice(action.doneText);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setNotice(null), 3500);
      setAction(null);
      await reload();
    } catch (e) { setActionError(e.message); }
    finally { setBusy(false); }
  };

  const q = query.trim().toLowerCase();
  const shown = (orders || []).filter((o) => !q || `${o.orderCode} ${o.customerName} ${o.phone}`.toLowerCase().includes(q));

  const header = (
    <View>
      <Banner kind="ok" text={notice} />
      {err && orders ? <Banner kind="danger" text={err} /> : null}
      <SearchBar value={query} onChangeText={setQuery} placeholder="Tìm mã đơn, tên hoặc SĐT" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
        {FILTERS.map(([k, label]) => <Chip key={k} label={label} active={filter === k} onPress={() => setFilter(k)} />)}
      </View>
    </View>
  );

  if (!orders) return <View style={{ flex: 1 }}>{err ? <ErrorState message={err} onRetry={reload} /> : <LoadingView />}</View>;

  return (
    <View style={{ flex: 1 }}>
      <Modal visible={!!action} transparent animationType="fade" onRequestClose={() => { if (!busy) setAction(null); }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ backgroundColor: C.bg, borderRadius: 16, padding: 20, width: '100%', maxWidth: 440 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: C.text }}>{action?.confirmText}</Text>
            <Text style={{ marginVertical: 12, color: C.text }}>{action?.o.orderCode} · {action?.o.customerName} · {vnd(action?.o.total || 0)}</Text>
            <Banner kind="danger" text={actionError} />
            <Btn kind="ok" title={busy ? 'Đang xử lý…' : 'Đồng ý'} onPress={confirmAction} disabled={busy} />
            <Btn kind="ghost" style={{ marginTop: 8 }} title="Giữ lại" onPress={() => setAction(null)} disabled={busy} />
          </View>
        </View>
      </Modal>
      <FlatList data={shown} keyExtractor={(o) => String(o.id)} contentContainerStyle={{ padding: 12, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled" ListHeaderComponent={header}
        ListEmptyComponent={q
          ? <EmptyState icon="search" title="Không tìm thấy" text={`Không có đơn nào khớp "${query}".`} />
          : <EmptyState icon="receipt-outline" title="Không có đơn nào" text="Đơn mới sẽ xuất hiện ở đây." />}
        onRefresh={reload} refreshing={false}
        renderItem={({ item: o }) => {
          const [text, color, bg] = ST[o.status] || ST.pending;
          return (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontWeight: '800', color: C.text, flex: 1, paddingRight: 8 }}>{ICON[o.serviceCode]} {o.serviceName} × {o.quantity}</Text>
                <Badge text={text} color={color} bg={bg} />
              </View>
              <Text style={{ color: C.muted, marginTop: 4 }}>{o.orderCode} · dùng ngày {o.visitDate}</Text>
              <Text style={{ fontWeight: '700', marginTop: 4, color: C.text }}>{o.customerName} · <Text style={{ color: C.info }} onPress={() => Linking.openURL(`tel:${o.phone}`)}>{o.phone}</Text></Text>
              {o.note ? <Text style={{ color: C.muted, marginTop: 2 }}>📝 {o.note}</Text> : null}
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.primary, marginTop: 6 }}>{vnd(o.total)}</Text>
              {o.status === 'pending' ? (
                <View style={{ flexDirection: 'row', marginTop: 10 }}>
                  <Btn small kind="ok" style={{ flex: 1, marginRight: 8 }} title="✓ Đã nhận tiền"
                    onPress={() => act(`/api/staff/orders/${o.id}/confirm-payment`, o, 'Xác nhận đã nhận thanh toán?', 'Đã xác nhận thanh toán')} />
                  <Btn small kind="ghost" title="Huỷ đơn" onPress={() => act(`/api/staff/orders/${o.id}/cancel`, o, 'Huỷ đơn này?', 'Đã huỷ đơn')} />
                </View>
              ) : null}
            </Card>
          );
        }} />
    </View>
  );
}
