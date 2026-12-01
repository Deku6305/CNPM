import React, { useRef, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { usePoll } from '../../../src/shared/hooks';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, Field, H, LoadingView } from '../../../src/shared/ui';
import { C } from '../../../src/shared/theme';

const LANGS = [
  { code: 'vi', label: 'Tiếng Việt' }, { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' }, { code: 'ko', label: '한국어' },
];
const emptyT = () => ({ title: '', narration: '' });
const emptyForm = () => ({
  id: null, code: '', duration: '60', isActive: true,
  translations: Object.fromEntries(LANGS.map((l) => [l.code, emptyT()])),
  stops: [],
});

function formFromTour(t) {
  const translations = Object.fromEntries(LANGS.map((l) => {
    const x = (t.translations || []).find((y) => y.languageCode === l.code);
    return [l.code, x ? { title: x.name || '', narration: x.description || '' } : emptyT()];
  }));
  return {
    id: t.id, code: t.code, duration: String(t.duration || 60), isActive: t.isActive !== false,
    translations, stops: (t.stops || []).map((s) => s.poiId),
  };
}

export default function Tours() {
  const { token } = useAuth('admin');
  const [tours, setTours] = useState(null);
  const [pois, setPois] = useState([]);
  const [form, setForm] = useState(null);
  const [tab, setTab] = useState('vi');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);

  const { reload, err: loadErr } = usePoll(async () => {
    const [t, p] = await Promise.all([
      api('/api/admin/tours', { token }),
      api('/api/admin/pois', { token }),
    ]);
    setTours(Array.isArray(t) ? t : []);
    setPois(Array.isArray(p) ? p : []);
  }, 30000, [token]);

  const flash = (kind, text) => {
    setNotice({ kind, text });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 3500);
  };

  const openNew = () => { setErr(null); setTab('vi'); setForm(emptyForm()); };
  const openEdit = (t) => { setErr(null); setTab('vi'); setForm(formFromTour(t)); };

  const setT = (lang) => (key) => (value) => setForm((f) => ({
    ...f, translations: { ...f.translations, [lang]: { ...f.translations[lang], [key]: value } },
  }));
  const setF = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const toggleStop = (id) => setForm((f) => ({
    ...f, stops: f.stops.includes(id) ? f.stops.filter((x) => x !== id) : [...f.stops, id],
  }));

  const remove = (t) => Alert.alert('Xoá tuyến?', t.code, [
    { text: 'Huỷ', style: 'cancel' },
    {
      text: 'Xoá', style: 'destructive', onPress: async () => {
        try { await api(`/api/admin/tours/${t.id}`, { method: 'DELETE', token }); flash('ok', `Đã xoá ${t.code}`); reload(); }
        catch (e) { Alert.alert('Lỗi', e.message); }
      },
    },
  ]);

  const save = async () => {
    const translations = {};
    for (const l of LANGS) {
      const t = form.translations[l.code];
      if (!t.title.trim()) continue;
      translations[l.code] = { title: t.title, narration: t.narration || t.title };
    }
    if (!translations.vi) return setErr('Cần tên tuyến tiếng Việt.');
    setBusy(true); setErr(null);
    try {
      const body = {
        code: form.code || undefined, duration: parseInt(form.duration, 10) || 60,
        isActive: form.isActive, translations, stops: form.stops,
      };
      if (form.id) await api(`/api/admin/tours/${form.id}`, { method: 'PUT', token, body });
      else await api('/api/admin/tours', { method: 'POST', token, body });
      flash('ok', form.id ? 'Đã cập nhật tuyến' : 'Đã thêm tuyến');
      setForm(null); reload();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {!tours ? (loadErr ? <ErrorState message={loadErr} onRetry={reload} /> : <LoadingView />) : (
        <FlatList data={tours} keyExtractor={(t) => String(t.id)} contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
          onRefresh={reload} refreshing={false}
          ListHeaderComponent={(
            <View>
              <Banner kind={notice?.kind} text={notice?.text} />
              {loadErr ? <Banner kind="danger" text={`Không cập nhật được: ${loadErr}`} /> : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Text style={{ color: C.muted }}>{tours.length} tuyến tham quan</Text>
                <Btn small title="＋ Thêm tuyến" onPress={openNew} />
              </View>
            </View>
          )}
          ListEmptyComponent={<EmptyState icon="trail-sign-outline" title="Chưa có tuyến" text="Tạo tuyến để gợi ý lộ trình cho khách."
            action={<Btn small title="＋ Thêm tuyến" onPress={openNew} />} />}
          renderItem={({ item: t }) => {
            const vi = (t.translations || []).find((x) => x.languageCode === 'vi');
            return (
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>{vi?.name || t.code}</Text>
                    <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{t.code} · {t.duration} phút</Text>
                  </View>
                  {t.isActive === false ? <Badge text="TẮT" color={C.danger} bg={C.dangerBg} /> : <Badge text="BẬT" color={C.ok} bg={C.okBg} />}
                </View>
                <Text style={{ color: C.muted, marginTop: 6 }}>{(t.translations || []).map((x) => x.languageCode.toUpperCase()).join(' · ')}</Text>
                <View style={{ marginTop: 8 }}>
                  {(t.stops || []).map((s, i) => (
                    <Text key={s.poiId} style={{ color: C.text, marginBottom: 3 }}>{i + 1}. {s.title} <Text style={{ color: C.muted, fontSize: 12 }}>({s.code})</Text></Text>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', marginTop: 10 }}>
                  <Btn small kind="ghost" title="✏️ Sửa" onPress={() => openEdit(t)} style={{ marginRight: 8 }} />
                  <Btn small kind="ghost" title="🗑 Xoá" onPress={() => remove(t)} style={{ borderColor: C.danger }} />
                </View>
              </Card>
            );
          }} />
      )}

      <Modal visible={!!form} animationType="slide" onRequestClose={() => setForm(null)}>
        {form ? (
          <Screen>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
              <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
                <H style={{ marginBottom: 12 }}>{form.id ? `Sửa tuyến ${form.code}` : 'Thêm tuyến'}</H>
                <Card>
                  <Field label="Mã tuyến" autoCapitalize="characters" value={form.code} onChangeText={setF('code')} placeholder="TOUR_CHUALINHUNG" />
                  <Field label="Thời lượng (phút)" keyboardType="numeric" value={form.duration} onChangeText={setF('duration')} />
                  <Btn small kind={form.isActive ? 'ok' : 'ghost'} title={form.isActive ? '✓ Đang hoạt động' : 'Đang tắt'}
                    onPress={() => setF('isActive')(!form.isActive)} />
                </Card>

                <Card>
                  <Text style={{ fontWeight: '800', color: C.text, marginBottom: 8 }}>Tên & mô tả tuyến</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                    {LANGS.map((l) => <Chip key={l.code} label={`${form.translations[l.code].title ? '✓ ' : ''}${l.label}`} active={tab === l.code} onPress={() => setTab(l.code)} />)}
                  </ScrollView>
                  <Field label="Tên tuyến" value={form.translations[tab].title} onChangeText={setT(tab)('title')} />
                  <Field label="Mô tả" multiline value={form.translations[tab].narration} onChangeText={setT(tab)('narration')} />
                </Card>

                <Card>
                  <Text style={{ fontWeight: '800', color: C.text, marginBottom: 4 }}>Các điểm dừng ({form.stops.length})</Text>
                  <Text style={{ color: C.muted, fontSize: 12, marginBottom: 8 }}>Bấm theo thứ tự muốn sắp xếp.</Text>
                  {pois.map((p) => {
                    const index = form.stops.indexOf(p.id);
                    const title = (p.translations || []).find((t) => t.languageCode === 'vi')?.title || p.code;
                    return (
                      <Btn key={p.id} small kind={index >= 0 ? 'primary' : 'ghost'} title={`${index >= 0 ? `${index + 1}. ` : '＋ '}${title}`}
                        onPress={() => toggleStop(p.id)} style={{ marginBottom: 6, alignSelf: 'flex-start' }} />
                    );
                  })}
                </Card>

                {err ? <Banner kind="danger" text={err} /> : null}
                <Btn title={form.id ? 'Lưu thay đổi' : 'Tạo tuyến'} loading={busy} onPress={save} />
                <Btn kind="ghost" style={{ marginTop: 10 }} title="Đóng" disabled={busy} onPress={() => setForm(null)} />
              </ScrollView>
            </KeyboardAvoidingView>
          </Screen>
        ) : null}
      </Modal>
    </View>
  );
}
