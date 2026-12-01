import React, { useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Linking, Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { usePoll } from '../../../src/shared/hooks';
import { API_URL } from '../../../src/config';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, LoadingView, SearchBar } from '../../../src/shared/ui';
import { C } from '../../../src/shared/theme';

const LANGS = ['vi', 'en', 'zh', 'ko', 'ja'];
const kb = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
const dateText = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// Quản lý file audio thuyết minh: xem, nghe thử, tải về, xoá
export default function AudioFiles() {
  const { token } = useAuth('admin');
  const [files, setFiles] = useState(null);
  const [query, setQuery] = useState('');
  const [lang, setLang] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(null);
  const timer = useRef(null);

  const { reload, err: loadErr } = usePoll(async () => {
    const data = await api('/api/admin/audio', { token });
    setFiles(Array.isArray(data) ? data : []);
  }, 60000, [token]);

  const flash = (kind, text) => {
    setNotice({ kind, text });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 3500);
  };

  const remove = (f) => Alert.alert('Xoá file audio?', `${f.file}\nPOI đang dùng file này sẽ mất audio (vẫn còn TTS trên thiết bị).`, [
    { text: 'Huỷ', style: 'cancel' },
    {
      text: 'Xoá', style: 'destructive', onPress: async () => {
        setBusy(f.file);
        try {
          const r = await api(`/api/admin/audio/${encodeURIComponent(f.file)}`, { method: 'DELETE', token });
          flash('ok', `Đã xoá ${f.file}${r.cleared ? ` (gỡ khỏi ${r.cleared} bản dịch)` : ''}`);
          reload();
        } catch (e) { flash('danger', e.message); }
        setBusy(null);
      },
    },
  ]);

  const openFile = (f) => {
    const url = `${API_URL}${f.url}`;
    if (Platform.OS === 'web') Linking.openURL(url);
    else Linking.openURL(url).catch(() => flash('danger', 'Không mở được file trên thiết bị này.'));
  };

  const stats = useMemo(() => {
    const list = files || [];
    const totalBytes = list.reduce((n, f) => n + (f.sizeBytes || 0), 0);
    const linked = list.filter((f) => f.poiId).length;
    const byLang = {};
    list.forEach((f) => { const k = f.lang || '?'; byLang[k] = (byLang[k] || 0) + 1; });
    return { totalBytes, linked, byLang };
  }, [files]);

  const q = query.trim().toLowerCase();
  const shown = (files || []).filter((f) => {
    if (lang && f.lang !== lang) return false;
    if (!q) return true;
    return `${f.file} ${f.poiCode || ''} ${f.title || ''}`.toLowerCase().includes(q);
  });

  const header = (
    <View>
      <Banner kind={notice?.kind} text={notice?.text} />
      {loadErr && files ? <Banner kind="danger" text={`Không cập nhật được: ${loadErr}`} /> : null}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Ionicons name="musical-notes" size={18} color={C.primary} />
          <Text style={{ fontWeight: '800', color: C.text, marginLeft: 6 }}>
            {(files || []).length} file · {kb(stats.totalBytes)}
          </Text>
        </View>
        <Text style={{ color: C.muted, fontSize: 12 }}>
          {stats.linked} file đang gắn với bản dịch POI. File còn lại là audio cũ hoặc chưa dùng.
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
          {Object.entries(stats.byLang).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
            <View key={k} style={{ marginRight: 6, marginBottom: 4 }}>
              <Badge text={`${k.toUpperCase()} ${n}`} color={C.info} bg={C.infoBg} />
            </View>
          ))}
        </View>
      </Card>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Tìm theo tên file, mã POI, tiêu đề" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
        <Chip label="Tất cả" active={!lang} onPress={() => setLang(null)} />
        {LANGS.map((l) => <Chip key={l} label={l.toUpperCase()} active={lang === l} onPress={() => setLang(l)} />)}
      </View>
      <Text style={{ color: C.muted, fontSize: 12, marginBottom: 8 }}>{shown.length}/{files ? files.length : 0} file</Text>
      <Btn small kind="ghost" title="↻ Tải lại danh sách" onPress={reload} style={{ alignSelf: 'flex-start', marginBottom: 8 }} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {!files ? (loadErr ? <ErrorState message={loadErr} onRetry={reload} /> : <LoadingView />) : (
        <FlatList data={shown} keyExtractor={(f) => f.file} contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
          onRefresh={reload} refreshing={false} ListHeaderComponent={header}
          ListEmptyComponent={q || lang
            ? <EmptyState icon="search" title="Không tìm thấy file" text="Thử bỏ bộ lọc hoặc từ khoá khác." />
            : <EmptyState icon="musical-notes-outline" title="Chưa có file audio"
              text="Vào POI → Tạo lại bằng TTS hoặc tải file audio lên để thuyết minh offline." />}
          renderItem={({ item: f }) => (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontWeight: '800', color: C.text }} numberOfLines={2}>{f.file}</Text>
                  <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
                    {kb(f.sizeBytes)} · {dateText(f.updatedAt)}
                  </Text>
                </View>
                <Badge text={(f.lang || '?').toUpperCase()} color={C.primary} bg={C.primaryLight} />
              </View>

              {f.poiId ? (
                <Text style={{ color: C.text, marginTop: 8 }}>
                  <Text style={{ color: C.muted, fontSize: 12 }}>{f.poiCode} · </Text>{f.title || '(chưa có tiêu đề)'}
                </Text>
              ) : (
                <Text style={{ color: C.warn, marginTop: 8, fontSize: 12, fontWeight: '600' }}>Chưa gắn với bản dịch nào</Text>
              )}

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
                <Btn small kind="ghost" title="▶ Nghe thử" onPress={() => openFile(f)} style={{ marginRight: 8, marginBottom: 6 }} />
                <Btn small kind="ghost" title="⤓ Tải về" onPress={() => openFile(f)} style={{ marginRight: 8, marginBottom: 6 }} />
                <Btn small kind="ghost" title="🗑 Xoá" loading={busy === f.file} onPress={() => remove(f)}
                  style={{ borderColor: C.danger, marginBottom: 6 }} />
              </View>
            </Card>
          )} />
      )}
    </View>
  );
}
