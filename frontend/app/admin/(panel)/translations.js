// CMS bản dịch: xem độ phủ ngôn ngữ của từng POI và sửa tiêu đề/mô tả/thuyết minh.
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../../src/shared/api';
import { useAuth } from '../../../src/shared/auth';
import { usePoll } from '../../../src/shared/hooks';
import { Badge, Banner, Btn, Card, Chip, EmptyState, ErrorState, Field, LoadingView, SearchBar } from '../../../src/shared/ui';
import { C } from '../../../src/shared/theme';

export default function Translations() {
  const { token } = useAuth('admin');
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState(null);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const { reload, err } = usePoll(async () => {
    const r = await api('/api/admin/translations', { token });
    setData({ languages: r.languages || [], pois: r.pois || [] });
  }, 60000, [token]);

  const languages = data?.languages || [];
  const pois = data?.pois || [];

  const openEdit = (poi, lang) => {
    const tr = poi.translations.find((t) => t.languageCode === lang) || {};
    setEdit({ poiId: poi.id, poiCode: poi.code, lang, title: tr.title || '', short: tr.short || '', narration: tr.narration || '' });
  };

  const save = async () => {
    const title = edit.title.trim();
    const narration = edit.narration.trim();
    if (!title || !narration) { setNotice({ kind: 'danger', text: 'Cần nhập tiêu đề và nội dung thuyết minh.' }); return; }
    setSaving(true);
    try {
      await api(`/api/admin/pois/${edit.poiId}`, {
        method: 'PUT',
        token,
        body: { translations: { [edit.lang]: { title, short: edit.short.trim(), narration } } },
      });
      setNotice({ kind: 'ok', text: `Đã lưu bản dịch ${edit.lang.toUpperCase()} cho ${edit.poiCode}.` });
      setEdit(null);
      reload();
    } catch (error) {
      setNotice({ kind: 'danger', text: error.message });
    }
    setSaving(false);
  };

  const q = query.trim().toLowerCase();
  const shown = useMemo(() => pois.filter((poi) => {
    if (langFilter && !poi.translations.some((t) => t.languageCode === langFilter)) return false;
    if (!q) return true;
    return `${poi.code} ${poi.translations.map((t) => t.title).join(' ')}`.toLowerCase().includes(q);
  }), [pois, langFilter, q]);

  const coverage = useMemo(() => {
    const total = pois.length * languages.length;
    const done = pois.reduce((n, p) => n + p.translations.filter((t) => languages.some((l) => l.code === t.languageCode)).length, 0);
    return { done, total, pct: total ? Math.round((100 * done) / total) : 0 };
  }, [pois, languages]);

  const header = (
    <View>
      <Banner kind={notice?.kind} text={notice?.text} />
      {err && data ? <Banner kind="danger" text={`Không cập nhật được: ${err}`} /> : null}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Ionicons name="language" size={18} color={C.primary} />
          <Text style={{ fontWeight: '800', color: C.text, marginLeft: 6 }}>
            {coverage.done}/{coverage.total} bản dịch · {coverage.pct}%
          </Text>
        </View>
        <Text style={{ color: C.muted, fontSize: 12 }}>
          Chạm vào mã ngôn ngữ trên mỗi POI để sửa. Ô trống nghĩa là ngôn ngữ đó chưa có bản dịch.
        </Text>
      </Card>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Tìm theo mã POI hoặc tiêu đề" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
        <Chip label="Tất cả" active={!langFilter} onPress={() => setLangFilter(null)} />
        {languages.map((l) => (
          <Chip key={l.code} label={l.code.toUpperCase()} active={langFilter === l.code} onPress={() => setLangFilter(l.code)} />
        ))}
      </View>
      <Btn small kind="ghost" title="↻ Tải lại" onPress={reload} style={{ alignSelf: 'flex-start', marginBottom: 8 }} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {!data ? (err ? <ErrorState message={err} onRetry={reload} /> : <LoadingView />) : (
        <FlatList data={shown} keyExtractor={(p) => String(p.id)} contentContainerStyle={{ padding: 14, paddingBottom: 28 }}
          onRefresh={reload} refreshing={false} ListHeaderComponent={header}
          ListEmptyComponent={q || langFilter
            ? <EmptyState icon="search" title="Không tìm thấy POI" text="Thử bỏ bộ lọc hoặc từ khoá khác." />
            : <EmptyState icon="language-outline" title="Chưa có POI" text="Tạo POI trước rồi quay lại thêm bản dịch." />}
          renderItem={({ item: poi }) => {
            const vi = poi.translations.find((t) => t.languageCode === 'vi');
            return (
              <Card>
                <Text style={{ fontWeight: '800', color: C.text }} numberOfLines={2}>{vi?.title || poi.code}</Text>
                <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
                  {poi.code} · {poi.translations.filter((t) => languages.some((l) => l.code === t.languageCode)).length}/{languages.length} ngôn ngữ
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
                  {languages.map((l) => {
                    const tr = poi.translations.find((t) => t.languageCode === l.code);
                    return (
                      <Pressable key={l.code} onPress={() => openEdit(poi, l.code)} accessibilityRole="button"
                        accessibilityLabel={`Sửa bản dịch ${l.code} của ${poi.code}`}
                        style={({ pressed }) => ({ marginRight: 6, marginBottom: 6, opacity: pressed ? 0.7 : 1 })}>
                        <Badge text={`${l.code.toUpperCase()}${tr ? '' : ' •'}`}
                          color={tr ? C.ok : C.muted} bg={tr ? C.okBg : C.subtle} />
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            );
          }} />
      )}

      <Modal visible={!!edit} transparent animationType="slide" onRequestClose={() => setEdit(null)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <View style={{ backgroundColor: C.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '90%' }}>
            {edit ? (
              <ScrollView keyboardShouldPersistTaps="handled">
                <Text style={{ fontWeight: '800', fontSize: 17, color: C.text, marginBottom: 2 }}>
                  {edit.lang.toUpperCase()} · {edit.poiCode}
                </Text>
                <Text style={{ color: C.muted, fontSize: 12, marginBottom: 12 }}>
                  Để trống một ngôn ngữ thì app sẽ dùng bản tiếng Anh/Việt gần nhất.
                </Text>
                <Field label="Tiêu đề" value={edit.title} onChangeText={(v) => setEdit({ ...edit, title: v })} placeholder="Tên điểm tham quan / khu vực" />
                <Field label="Mô tả ngắn" value={edit.short} onChangeText={(v) => setEdit({ ...edit, short: v })} placeholder="Một dòng mô tả vị trí" />
                <Field label="Nội dung thuyết minh" value={edit.narration} onChangeText={(v) => setEdit({ ...edit, narration: v })}
                  placeholder="Đoạn văn đọc cho khách" multiline />
                <View style={{ flexDirection: 'row', marginTop: 4 }}>
                  <Btn kind="ghost" title="Huỷ" onPress={() => setEdit(null)} style={{ flex: 1, marginRight: 8 }} />
                  <Btn title="Lưu bản dịch" loading={saving} onPress={save} style={{ flex: 1 }} />
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}
