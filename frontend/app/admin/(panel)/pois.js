import React, { useRef, useState } from 'react';
import { Alert, FlatList, Image, KeyboardAvoidingView, Linking, Modal, Platform, ScrollView, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { usePoll } from '../../../src/shared/hooks';
import { pickFile, uploadFile, absoluteUrl, canPickFile } from '../../../src/shared/upload';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, Field, H, LoadingView, SearchBar, Screen } from '../../../src/shared/ui';
import { C } from '../../../src/shared/theme';

const LANGS = [
  { code: 'vi', label: 'Tiếng Việt', required: true },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '中文' },
  { code: 'ko', label: '한국어' },
];
const CATEGORIES = ['gate', 'statue', 'hall', 'garden', 'viewpoint', 'other'];
const emptyT = () => ({ title: '', short: '', narration: '', audioUrl: null });
const emptyForm = () => ({
  id: null, code: '', category: 'gate', lat: '', lng: '', radius: '30', priority: '0',
  sortOrder: '0', imageUrl: '', mapUrl: '', isActive: true,
  translations: Object.fromEntries(LANGS.map((l) => [l.code, emptyT()])),
});
const num = (v) => parseFloat(String(v).replace(',', '.'));
const bool = (v) => v === true || v === 'true' || v === 1;

function formFromPoi(p) {
  const translations = Object.fromEntries(LANGS.map((l) => {
    const t = (p.translations || []).find((x) => x.languageCode === l.code);
    return [l.code, t ? {
      title: t.title || '', short: t.short || '', narration: t.narration || '', audioUrl: t.audioUrl || null,
    } : emptyT()];
  }));
  return {
    id: p.id, code: p.code, category: p.category, lat: String(p.lat), lng: String(p.lng),
    radius: String(p.radius), priority: String(p.priority ?? 0), sortOrder: String(p.sortOrder ?? 0),
    imageUrl: p.imageUrl || '', mapUrl: p.mapUrl || '', isActive: p.isActive !== false, translations,
  };
}

export default function Pois() {
  const { token } = useAuth('admin');
  const [pois, setPois] = useState(null);
  const [form, setForm] = useState(null);
  const [tab, setTab] = useState('vi');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(null);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState(null);
  const timer = useRef(null);
  const { reload, err: loadErr } = usePoll(async () => setPois(await api('/api/admin/pois', { token })), 30000, [token]);

  const flash = (kind, text) => {
    setNotice({ kind, text });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 3500);
  };

  const openNew = () => { setErr(null); setTab('vi'); setForm(emptyForm()); };
  const openEdit = (p) => { setErr(null); setTab('vi'); setForm(formFromPoi(p)); };

  const remove = (p) => Alert.alert('Xoá POI?', `${p.code}\n(Xoá luôn bản dịch và thống kê lượt nghe)`, [
    { text: 'Huỷ', style: 'cancel' },
    {
      text: 'Xoá', style: 'destructive', onPress: async () => {
        try { await api(`/api/admin/pois/${p.id}`, { method: 'DELETE', token }); flash('ok', `Đã xoá ${p.code}`); reload(); }
        catch (e) { Alert.alert('Lỗi', e.message); }
      },
    },
  ]);

  const useHere = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setErr('Chưa cấp quyền vị trí.');
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setErr(null);
      setForm((f) => ({ ...f, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }));
    } catch (e) { setErr(e.message); }
  };

  const setT = (lang) => (key) => (value) => setForm((f) => ({
    ...f, translations: { ...f.translations, [lang]: { ...f.translations[lang], [key]: value } },
  }));
  const setF = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const doUpload = async (kind) => {
    try {
      const file = await pickFile({ accept: kind === 'audio' ? 'audio/*' : 'image/*' });
      if (!file) return null;
      setUploading(kind);
      const saved = await uploadFile(file, { token, kind });
      flash('ok', `Đã tải lên ${saved.name}`);
      return saved.url;
    } catch (e) { setErr(e.message); return null; } finally { setUploading(null); }
  };

  const uploadImage = async () => {
    const url = await doUpload('image');
    if (url) setF('imageUrl')(url);
  };
  const uploadAudio = async (lang) => {
    const url = await doUpload('audio');
    if (url) setT(lang)('audioUrl')(url);
  };

  const regenerate = async (lang) => {
    if (!form.id) return;
    setBusy(true); setErr(null);
    try {
      const r = await api(`/api/admin/pois/${form.id}/audio/${lang}/regenerate`, { method: 'POST', token });
      setT(lang)('audioUrl')(r.audioUrl);
      flash('ok', `Đã tạo audio ${lang.toUpperCase()}`);
    } catch (e) { setErr(`Không tạo được audio: ${e.message}`); }
    setBusy(false);
  };

  const save = async () => {
    const translations = {};
    for (const l of LANGS) {
      const t = form.translations[l.code];
      if (t.title.trim() && t.narration.trim()) {
        translations[l.code] = { title: t.title, short: t.short, narration: t.narration, audioUrl: t.audioUrl || null };
      }
    }
    if (!form.id && !translations.vi) return setErr('Cần tiêu đề và nội dung thuyết minh tiếng Việt.');
    if (Number.isNaN(num(form.lat)) || Number.isNaN(num(form.lng))) return setErr('Nhập vĩ độ/kinh độ hợp lệ hoặc lấy vị trí hiện tại.');
    setBusy(true); setErr(null);
    try {
      const body = {
        code: form.code || undefined, category: form.category,
        lat: num(form.lat), lng: num(form.lng),
        radius: parseInt(form.radius, 10) || 30,
        priority: parseInt(form.priority, 10) || 0,
        sortOrder: parseInt(form.sortOrder, 10) || 0,
        imageUrl: form.imageUrl || null,
        mapUrl: form.mapUrl || null,
        isActive: bool(form.isActive),
        translations,
        addToTour: false,
      };
      if (form.id) await api(`/api/admin/pois/${form.id}`, { method: 'PUT', token, body });
      else await api('/api/admin/pois', { method: 'POST', token, body });
      flash('ok', form.id ? 'Đã cập nhật POI' : 'Đã thêm POI');
      setForm(null); reload();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  const q = query.trim().toLowerCase();
  const shown = (pois || []).filter((p) => !q || `${p.code} ${(p.translations || []).map((t) => t.title).join(' ')}`.toLowerCase().includes(q));

  const header = (
    <View>
      <Banner kind={notice?.kind} text={notice?.text} />
      {loadErr && pois ? <Banner kind="danger" text={`Không cập nhật được: ${loadErr}`} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <View style={{ flex: 1, marginRight: 8 }}><SearchBar value={query} onChangeText={setQuery} placeholder="Tìm theo mã hoặc tên" /></View>
        <Btn small title="＋ Thêm" onPress={openNew} />
      </View>
      {pois ? <Text style={{ color: C.muted, marginBottom: 8, fontSize: 12 }}>{shown.length}/{pois.length} POI</Text> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {!pois ? (loadErr ? <ErrorState message={loadErr} onRetry={reload} /> : <LoadingView />) : (
        <FlatList data={shown} keyExtractor={(p) => String(p.id)} contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
          onRefresh={reload} refreshing={false} ListHeaderComponent={header}
          ListEmptyComponent={q
            ? <EmptyState icon="search" title="Không tìm thấy" text={`Không có POI nào khớp "${query}".`} />
            : <EmptyState icon="location-outline" title="Chưa có POI" text="Thêm điểm tham quan đầu tiên."
              action={<Btn small title="＋ Thêm POI" onPress={openNew} />} />}
          renderItem={({ item: p }) => {
            const vi = (p.translations || []).find((t) => t.languageCode === 'vi');
            const audioCount = (p.translations || []).filter((t) => t.audioUrl).length;
            return (
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>{vi?.title || p.code}</Text>
                    <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{p.code} · {p.category}</Text>
                  </View>
                  <Badge text={`P${p.priority}`} color={C.primary} bg={C.primaryLight} />
                </View>
                <Text style={{ color: C.muted, marginTop: 6 }}>📍 {Number(p.lat).toFixed(5)}, {Number(p.lng).toFixed(5)} · bán kính {p.radius} m</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                  {(p.translations || []).map((t) => (
                    <View key={t.languageCode} style={{ marginRight: 6, marginBottom: 4 }}>
                      <Badge text={`${t.languageCode.toUpperCase()}${t.audioUrl ? ' 🔊' : ''}`} color={C.info} bg={C.infoBg} />
                    </View>
                  ))}
                  {audioCount ? <Badge text={`${audioCount} audio`} color={C.ok} bg={C.okBg} /> : null}
                  {p.isActive === false ? <Badge text="TẮT" color={C.danger} bg={C.dangerBg} /> : null}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
                  <Btn small kind="ghost" title="✏️ Sửa" onPress={() => openEdit(p)} style={{ marginRight: 8, marginBottom: 6 }} />
                  {p.mapUrl ? <Btn small kind="ghost" title="🗺 Bản đồ" onPress={() => Linking.openURL(p.mapUrl)} style={{ marginRight: 8, marginBottom: 6 }} /> : null}
                  <Btn small kind="ghost" title="🗑 Xoá" onPress={() => remove(p)} style={{ borderColor: C.danger, marginBottom: 6 }} />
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
                <H style={{ marginBottom: 12 }}>{form.id ? `Sửa ${form.code}` : 'Thêm POI'}</H>

                <Card>
                  <Text style={{ fontWeight: '800', color: C.text, marginBottom: 10 }}>Thông tin chung</Text>
                  <View style={{ flexDirection: 'row' }}>
                    <View style={{ flex: 1, marginRight: 8 }}><Field label="Mã POI" autoCapitalize="characters" value={form.code} onChangeText={setF('code')} placeholder="CONG_CHINH" /></View>
                    <View style={{ flex: 1 }}><Field label="Loại" value={form.category} onChangeText={setF('category')} /></View>
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                    {CATEGORIES.map((c) => <Chip key={c} label={c} active={form.category === c} onPress={() => setF('category')(c)} />)}
                  </ScrollView>
                  <View style={{ flexDirection: 'row' }}>
                    <View style={{ flex: 1, marginRight: 8 }}><Field label="Vĩ độ *" keyboardType="numbers-and-punctuation" value={form.lat} onChangeText={setF('lat')} /></View>
                    <View style={{ flex: 1 }}><Field label="Kinh độ *" keyboardType="numbers-and-punctuation" value={form.lng} onChangeText={setF('lng')} /></View>
                  </View>
                  <View style={{ flexDirection: 'row' }}>
                    <View style={{ flex: 1, marginRight: 8 }}><Field label="Bán kính (m)" keyboardType="numeric" value={form.radius} onChangeText={setF('radius')} /></View>
                    <View style={{ flex: 1, marginRight: 8 }}><Field label="Ưu tiên (0–100)" keyboardType="numeric" value={form.priority} onChangeText={setF('priority')} /></View>
                    <View style={{ flex: 1 }}><Field label="Thứ tự" keyboardType="numeric" value={form.sortOrder} onChangeText={setF('sortOrder')} /></View>
                  </View>
                  <Field label="Link bản đồ (Google Maps)" autoCapitalize="none" value={form.mapUrl} onChangeText={setF('mapUrl')} placeholder="https://maps.google.com/?q=..." />
                  <Btn small kind="ghost" title="📍 Lấy vị trí hiện tại" onPress={useHere} style={{ marginBottom: 10 }} />
                  <Btn small kind={bool(form.isActive) ? 'ok' : 'ghost'} title={bool(form.isActive) ? '✓ Đang hoạt động' : 'Đang tắt'} onPress={() => setF('isActive')(!bool(form.isActive))} />
                </Card>

                <Card>
                  <Text style={{ fontWeight: '800', color: C.text, marginBottom: 8 }}>Ảnh minh hoạ</Text>
                  {form.imageUrl ? (
                    <Image source={{ uri: absoluteUrl(form.imageUrl) }} style={{ width: '100%', height: 150, borderRadius: 10, marginBottom: 8 }} resizeMode="cover" />
                  ) : null}
                  <Field label="URL ảnh" autoCapitalize="none" value={form.imageUrl} onChangeText={setF('imageUrl')} placeholder="/uploads/... hoặc https://..." />
                  {canPickFile ? (
                    <Btn small kind="ghost" title="📷 Tải ảnh lên" loading={uploading === 'image'} onPress={uploadImage} />
                  ) : <Text style={{ color: C.muted, fontSize: 12 }}>Trên điện thoại hãy dán URL ảnh. Upload trực tiếp dùng bản web.</Text>}
                </Card>

                <Card>
                  <Text style={{ fontWeight: '800', color: C.text, marginBottom: 8 }}>Bản dịch & thuyết minh</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                    {LANGS.map((l) => {
                      const t = form.translations[l.code];
                      const done = t.title.trim() && t.narration.trim();
                      return <Chip key={l.code} label={`${done ? '✓ ' : ''}${l.label}`} active={tab === l.code} onPress={() => setTab(l.code)} />;
                    })}
                  </ScrollView>
                  <Field label="Tiêu đề" value={form.translations[tab].title} onChangeText={setT(tab)('title')} />
                  <Field label="Mô tả ngắn" value={form.translations[tab].short} onChangeText={setT(tab)('short')} />
                  <Field label="Nội dung thuyết minh" multiline style={{ height: 140 }} value={form.translations[tab].narration} onChangeText={setT(tab)('narration')} />
                  <Text style={{ color: C.muted, fontSize: 12, marginBottom: 4 }}>
                    Audio: {form.translations[tab].audioUrl || 'chưa có'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {canPickFile ? (
                      <Btn small kind="ghost" title="🎵 Tải audio" loading={uploading === 'audio'} onPress={() => uploadAudio(tab)} style={{ marginRight: 8, marginBottom: 6 }} />
                    ) : null}
                    {form.id ? (
                      <Btn small kind="ghost" title="✨ Tạo lại bằng TTS" loading={busy} onPress={() => regenerate(tab)} style={{ marginBottom: 6 }} />
                    ) : null}
                  </View>
                </Card>

                {err ? <Banner kind="danger" text={err} /> : null}
                <Btn title={form.id ? 'Lưu thay đổi' : 'Tạo POI'} loading={busy} onPress={save} />
                <Btn kind="ghost" style={{ marginTop: 10 }} title="Đóng" disabled={busy} onPress={() => setForm(null)} />
              </ScrollView>
            </KeyboardAvoidingView>
          </Screen>
        ) : null}
      </Modal>
    </View>
  );
}
