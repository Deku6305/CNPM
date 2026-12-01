import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { api } from '../../src/shared/api';
import { useLang } from '../../src/shared/i18n';
import { usePoll } from '../../src/shared/hooks';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, Field, H, LoadingView, Screen } from '../../src/shared/ui';
import { C, vnd } from '../../src/shared/theme';

const ICON = { LUNCH: '🍱', ECART: '🚐', GUIDE: '🧑‍🏫' };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const Stepper = ({ value, onChange }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
    <Pressable onPress={() => onChange(Math.max(1, value - 1))} accessibilityLabel="−"
      style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 24, color: C.primary, fontWeight: '700' }}>−</Text>
    </Pressable>
    <Text style={{ minWidth: 64, textAlign: 'center', fontSize: 22, fontWeight: '800', color: C.text }}>{value}</Text>
    <Pressable onPress={() => onChange(Math.min(50, value + 1))} accessibilityLabel="+"
      style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 24, color: '#fff', fontWeight: '700' }}>+</Text>
    </Pressable>
  </View>
);

// API có thể trả trường theo tên cột DB hoặc theo định dạng giao diện.
// Ưu tiên số tiền đã lưu trong đơn, không lấy giá dịch vụ hiện tại.
function normalizeOrder(order, services) {
  const service = services.find((s) => String(s.id) === String(order.service_id ?? order.serviceId));
  const amount = order.total_amount ?? order.total;
  const unitPrice = order.unit_price ?? order.unitPrice;
  const total = amount != null && amount !== ''
    ? Number(amount)
    : unitPrice != null && unitPrice !== '' && order.quantity != null
      ? Number(unitPrice) * Number(order.quantity)
      : NaN;
  return {
    ...order,
    total: Number.isFinite(total) ? total : null,
    orderCode: order.order_code ?? order.orderCode,
    qrToken: order.qr_token ?? order.qrToken,
    serviceCode: order.service_code ?? order.serviceCode ?? service?.code,
    serviceName: order.service_name ?? order.serviceName ?? service?.name,
    visitDate: order.visit_date ?? order.visitDate,
  };
}
const orderTotalText = (order) => order.total == null ? '—' : vnd(order.total);

const ORDER_LABELS = {
  vi: { remove: 'Xóa đơn', confirm: 'Xóa đơn này khỏi danh sách?', detail: 'Đơn đã thanh toán vẫn được lưu trong lịch sử doanh thu của quản trị viên.', cancel: 'Giữ lại', total: 'Tổng tiền các đơn', count: 'đơn hàng', failed: 'Không thể xóa đơn. Vui lòng thử lại.' },
  en: { remove: 'Delete order', confirm: 'Remove this order from your list?', detail: 'Paid orders remain in the administrator’s revenue history.', cancel: 'Keep order', total: 'Total amount', count: 'orders', failed: 'Could not delete this order. Please try again.' },
  zh: { remove: '删除订单', confirm: '从列表中删除此订单？', detail: '已付款的订单仍保留在管理员的收入记录中。', cancel: '保留订单', total: '订单总金额', count: '个订单', failed: '无法删除订单，请重试。' },
  ko: { remove: '주문 삭제', confirm: '목록에서 이 주문을 삭제할까요?', detail: '결제한 주문은 관리자의 매출 기록에 보관됩니다.', cancel: '주문 유지', total: '주문 총액', count: '개 주문', failed: '주문을 삭제하지 못했습니다. 다시 시도하세요.' },
};
function calculateOrdersTotal(orders) {
  return orders.some((order) => order.total == null || !Number.isFinite(order.total))
    ? null : orders.reduce((sum, order) => sum + order.total, 0);
}

export default function Services() {
  const { t, lang, deviceId } = useLang();
  const [tab, setTab] = useState('book');
  const [data, setData] = useState({ services: [], bankInfo: '' });
  const [loaded, setLoaded] = useState(false);
  const [rawOrders, setOrders] = useState([]);
  const orders = rawOrders.map((order) => normalizeOrder(order, data.services));
  const [form, setForm] = useState(null);
  const [qrId, setQrId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const ordersRevision = useRef(0);
  const labels = ORDER_LABELS[lang] || ORDER_LABELS.en;
  const ordersTotal = calculateOrdersTotal(orders);

  const loadServices = () => {
    setErr(null);
    api(`/api/services?lang=${lang}`).then((d) => { setData(d); setLoaded(true); }).catch((e) => { setErr(e.message); setLoaded(true); });
  };
  useEffect(loadServices, [lang]);
  usePoll(async () => {
    const revision = ordersRevision.current;
    const nextOrders = await api(`/api/orders?deviceId=${encodeURIComponent(deviceId)}&lang=${lang}`);
    if (ordersRevision.current === revision) setOrders(nextOrders);
  }, 8000, [deviceId, lang]);

  const STATUS = {
    pending: { text: t('st_pending'), color: C.warn, bg: C.warnBg },
    paid: { text: t('st_paid'), color: C.ok, bg: C.okBg },
    used: { text: t('st_used'), color: C.info, bg: C.infoBg },
    cancelled: { text: t('st_cancelled'), color: C.danger, bg: C.dangerBg },
  };

  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await api('/api/orders', {
        method: 'POST', body: {
          deviceId, lang, serviceCode: form.svc.code, quantity: form.qty, customerName: form.name,
          phone: form.phone, visitDate: form.date, note: form.note
        }
      });
      ordersRevision.current += 1;
      setOrders((o) => [r.order, ...o]);
      setData((d) => ({ ...d, bankInfo: r.bankInfo }));
      setForm(null); setTab('orders'); setQrId(r.order.id);
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  const deleteOrder = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true); setErr(null);
    try {
      await api(`/api/orders/${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE', body: { deviceId, qrToken: deleteTarget.qrToken },
      });
      ordersRevision.current += 1;
      setOrders((items) => items.filter((item) => String(item.id) !== String(deleteTarget.id)));
      if (String(qrId) === String(deleteTarget.id)) setQrId(null);
      setDeleteTarget(null);
    } catch (e) {
      setErr(e.message || labels.failed);
    } finally { setDeleting(false); }
  };

  const qrOrder = orders.find((o) => String(o.id) === String(qrId));
  const qrSt = qrOrder ? (STATUS[qrOrder.status] || STATUS.pending) : null;
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Screen>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <H>🎫 {t('tab_services')}</H>
        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <Chip label={t('book_title')} active={tab === 'book'} onPress={() => setTab('book')} />
          <Chip label={`${t('orders_mine')} (${orders.length})`} active={tab === 'orders'} onPress={() => setTab('orders')} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 28 }}>
        {tab === 'book' ? (
          !loaded ? <LoadingView text={t('loading')} />
            : err && !data.services.length ? <ErrorState title={t('load_error')} message={err} retryLabel={t('retry')} onRetry={loadServices} />
              : !data.services.length ? <EmptyState icon="ticket-outline" title={t('no_services')} />
                : data.services.map((s) => (
                  <Card key={s.id}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                        <Text style={{ fontSize: 30 }}>{ICON[s.code] || '🎟️'}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>{s.name}</Text>
                        {s.description ? <Text style={{ color: C.muted, marginTop: 2, lineHeight: 19 }}>{s.description}</Text> : null}
                        <Text style={{ color: C.primary, fontWeight: '800', marginTop: 4 }}>{vnd(s.price)} / {s.unit}</Text>
                      </View>
                    </View>
                    <Btn style={{ marginTop: 12 }} title={t('book_title')}
                      onPress={() => { setErr(null); setForm({ svc: s, qty: 1, name: '', phone: '', date: today(), note: '' }); }} />
                  </Card>
                ))
        ) : null}

        {tab === 'orders' && err ? <Banner kind="danger" text={err} /> : null}
        {tab === 'orders' ? (
          orders.length === 0 ? (
            <EmptyState icon="receipt-outline" title={t('no_orders')}
              action={<Btn small title={t('book_title')} onPress={() => setTab('book')} />} />
          ) : orders.map((o) => {
            const st = STATUS[o.status] || STATUS.pending;
            return (
              <Card key={o.id}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontWeight: '800', color: C.text, flex: 1, paddingRight: 8 }}>{ICON[o.serviceCode]} {o.serviceName} × {o.quantity}</Text>
                  <Badge text={st.text} color={st.color} bg={st.bg} />
                </View>
                <Text style={{ color: C.muted, marginTop: 4 }}>{o.orderCode} · {o.visitDate}</Text>
                <Text style={{ color: C.primary, marginTop: 4, fontWeight: '800', fontSize: 16 }}>{t('total')}: {orderTotalText(o)}</Text>
                <Btn small kind="ghost" style={{ marginTop: 10 }} title={`▦ ${t('show_qr')}`} onPress={() => setQrId(o.id)} />
                <Btn small kind="danger" style={{ marginTop: 8 }} title={labels.remove}
                  disabled={deleting} onPress={() => { setErr(null); setDeleteTarget(o); }} />
              </Card>
            );
          })
        ) : null}
      </ScrollView>

      {tab === 'orders' ? (
        <View style={{ padding: 16, borderTopWidth: 1, borderColor: C.border, backgroundColor: C.card }}>
          <Text style={{ color: C.muted, marginBottom: 4 }}>{orders.length} {labels.count}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: C.text, fontWeight: '700', flex: 1 }}>{labels.total}</Text>
            <Text style={{ color: C.primary, fontWeight: '800', fontSize: 22 }}>{ordersTotal == null ? '—' : vnd(ordersTotal)}</Text>
          </View>
        </View>
      ) : null}

      <Modal visible={!!deleteTarget} transparent animationType="fade" onRequestClose={() => { if (!deleting) setDeleteTarget(null); }}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: C.card, borderRadius: 20, padding: 20, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
            <Text style={{ color: C.text, fontSize: 18, fontWeight: '800', marginBottom: 12 }}>{labels.confirm}</Text>
            {deleteTarget ? <Text style={{ color: C.text, marginBottom: 8 }}>{deleteTarget.serviceName} × {deleteTarget.quantity} · {orderTotalText(deleteTarget)}</Text> : null}
            <Text style={{ color: C.muted, marginBottom: 16 }}>{labels.detail}</Text>
            {err ? <Banner kind="danger" text={err} /> : null}
            <Btn kind="danger" title={labels.remove} loading={deleting} onPress={deleteOrder} />
            <Btn kind="ghost" style={{ marginTop: 10 }} title={labels.cancel} disabled={deleting} onPress={() => { setErr(null); setDeleteTarget(null); }} />
          </View>
        </View>
      </Modal>

      {/* Form đặt dịch vụ */}
      <Modal visible={!!form} animationType="slide" onRequestClose={() => setForm(null)}>
        {form ? (
          <Screen>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
                  <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Text style={{ fontSize: 28 }}>{ICON[form.svc.code] || '🎟️'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <H style={{ fontSize: 20 }}>{form.svc.name}</H>
                    <Text style={{ color: C.primary, fontWeight: '800' }}>{vnd(form.svc.price)} / {form.svc.unit}</Text>
                  </View>
                </View>
                <Card>
                  <Field label={t('name')} value={form.name} onChangeText={set('name')} />
                  <Field label={t('phone')} keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
                  <Text style={{ fontSize: 13, color: C.muted, fontWeight: '600', marginBottom: 6 }}>{t('qty')}</Text>
                  <Stepper value={form.qty} onChange={set('qty')} />
                  <Field label={t('visit_date')} value={form.date} onChangeText={set('date')} />
                  <Field label={t('note')} multiline value={form.note} onChangeText={set('note')} />
                </Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: C.primaryLight, borderRadius: 12, padding: 14, marginBottom: 14 }}>
                  <Text style={{ fontWeight: '700', color: C.text }}>{t('total')}</Text>
                  <Text style={{ fontSize: 22, fontWeight: '800', color: C.primary }}>{vnd(form.svc.price * form.qty)}</Text>
                </View>
                {err ? <Banner kind="danger" text={err} /> : null}
                <Btn title={t('submit')} loading={busy} onPress={submit} />
                <Btn kind="ghost" style={{ marginTop: 10 }} title={t('close')} disabled={busy} onPress={() => setForm(null)} />
              </ScrollView>
            </KeyboardAvoidingView>
          </Screen>
        ) : null}
      </Modal>

      {/* Mã QR của đơn */}
      <Modal visible={!!qrOrder} transparent animationType="fade" onRequestClose={() => setQrId(null)}>
        {qrOrder ? (
          <Pressable onPress={() => setQrId(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
            <Pressable style={{ backgroundColor: '#fff', borderRadius: 22, padding: 20, alignItems: 'center', maxWidth: 420, width: '100%', alignSelf: 'center' }}>
              <Text style={{ fontWeight: '800', fontSize: 17, color: C.text, textAlign: 'center' }}>{qrOrder.serviceName} × {qrOrder.quantity}</Text>
              <Text style={{ color: C.muted, marginBottom: 12 }}>{qrOrder.orderCode}</Text>
              <View style={{ padding: 12, borderWidth: 1, borderColor: C.border, borderRadius: 16, backgroundColor: '#fff', opacity: qrOrder.status === 'pending' || qrOrder.status === 'cancelled' ? 0.35 : 1 }}>
                <QRCode value={`LU:${qrOrder.qrToken}`} size={200} />
              </View>
              <View style={{ marginTop: 12 }}>
                <Badge text={qrSt.text} color={qrSt.color} bg={qrSt.bg} />
              </View>
              {qrOrder.status === 'pending' ? (
                <View style={{ marginTop: 12, alignItems: 'center', backgroundColor: C.warnBg, borderRadius: 12, padding: 12, width: '100%' }}>
                  <Text style={{ textAlign: 'center', color: C.text }}>{t('pay_info')}</Text>
                  <Text style={{ fontWeight: '800', marginTop: 6, color: C.text, textAlign: 'center' }} selectable>{data.bankInfo}</Text>
                  <Text style={{ marginTop: 4, color: C.text }}>{t('total')}: <Text style={{ fontWeight: '800' }}>{orderTotalText(qrOrder)}</Text></Text>
                  <Text style={{ marginTop: 2, color: C.text }}>{t('transfer')}: <Text style={{ fontWeight: '800' }} selectable>{qrOrder.orderCode}</Text></Text>
                </View>
              ) : qrOrder.status === 'paid' ? <Text style={{ marginTop: 12, textAlign: 'center', color: C.text }}>{t('qr_hint')}</Text> : null}
              <Btn small kind="ghost" style={{ marginTop: 14 }} title={t('close')} onPress={() => setQrId(null)} />
            </Pressable>
          </Pressable>
        ) : null}
      </Modal>
    </Screen>
  );
}
