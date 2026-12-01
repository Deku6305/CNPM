import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from './theme';

export function Screen({ children, style, noTop }) {
  const insets = useSafeAreaInsets();
  return <View style={[{ flex: 1, backgroundColor: C.bg, paddingTop: noTop ? 0 : insets.top }, style]}>{children}</View>;
}

export function Btn({ title, onPress, kind = 'primary', disabled, loading, style, small }) {
  const bg = kind === 'primary' ? C.primary : kind === 'danger' ? C.danger : kind === 'ok' ? C.ok : '#fff';
  const fg = kind === 'ghost' ? C.primary : '#fff';
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
      style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      kind === 'ghost' && { borderWidth: 1, borderColor: C.primary }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }, small && { fontSize: 13 }]}>{title}</Text>}
    </Pressable>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export function Field({ label, style, right, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View>
        <TextInput placeholderTextColor="#9CA3AF" {...props}
          onFocus={(e) => { setFocus(true); props.onFocus && props.onFocus(e); }}
          onBlur={(e) => { setFocus(false); props.onBlur && props.onBlur(e); }}
          style={[s.input, focus && { borderColor: C.primary }, right && { paddingRight: 48 },
          props.multiline && { height: 96, textAlignVertical: 'top' }, style]} />
        {right ? <View style={s.right}>{right}</View> : null}
      </View>
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.chip, active && { backgroundColor: C.primary, borderColor: C.primary }]}>
      <Text style={{ color: active ? '#fff' : C.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ text, color, bg }) {
  return <Text style={{ color, backgroundColor: bg, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, fontSize: 12, fontWeight: '700', overflow: 'hidden' }}>{text}</Text>;
}

export const H = ({ children, style }) => <Text style={[{ fontSize: 22, fontWeight: '800', color: C.text }, style]}>{children}</Text>;

/* ---------- Thành phần mới dùng cho khu vực Admin ---------- */

export function SectionTitle({ title, right }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 8 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: C.text }}>{title}</Text>
      {right}
    </View>
  );
}

export function StatCard({ label, value, sub, color = C.text, icon, tint = C.primaryLight, wide, style }) {
  return (
    <View style={[s.card, { width: wide ? '100%' : '48.5%', marginBottom: 10, padding: 12 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        {icon ? <View style={[s.iconBox, { backgroundColor: tint }]}><Ionicons name={icon} size={16} color={color} /></View> : null}
        <Text numberOfLines={2} style={{ flex: 1, color: C.muted, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: wide ? 28 : 22, fontWeight: '800', color }}>{value}</Text>
      {sub ? <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{sub}</Text> : null}
    </View>
  );
}

// Thanh tiến độ ngang: pct từ 0 đến 100
export function BarRow({ label, valueText, pct, color = C.primary, track = C.primaryLight, sub }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text numberOfLines={2} style={{ fontWeight: '700', color: C.text, flex: 1, paddingRight: 8 }}>{label}</Text>
        <Text style={{ fontWeight: '800', color }}>{valueText}</Text>
      </View>
      <View style={{ height: 8, backgroundColor: track, borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
        <View style={{ height: 8, width: `${Math.max(0, Math.min(100, pct || 0))}%`, backgroundColor: color, borderRadius: 4 }} />
      </View>
      {sub ? <Text style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{sub}</Text> : null}
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder = 'Tìm kiếm' }) {
  return (
    <View style={s.search}>
      <Ionicons name="search" size={18} color={C.muted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9CA3AF"
        style={{ flex: 1, fontSize: 15, color: C.text, paddingVertical: 10, marginLeft: 8 }} returnKeyType="search" />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Xoá nội dung tìm kiếm">
          <Ionicons name="close-circle" size={18} color={C.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function LoadingView({ text = 'Đang tải dữ liệu…' }) {
  return (
    <View style={s.center}>
      <ActivityIndicator color={C.primary} size="large" />
      <Text style={{ color: C.muted, marginTop: 10 }}>{text}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', title, text, action }) {
  return (
    <View style={s.center}>
      <View style={[s.iconBox, { width: 56, height: 56, borderRadius: 28, backgroundColor: C.primaryLight }]}>
        <Ionicons name={icon} size={26} color={C.primary} />
      </View>
      <Text style={{ fontWeight: '800', color: C.text, fontSize: 16, marginTop: 12 }}>{title}</Text>
      {text ? <Text style={{ color: C.muted, textAlign: 'center', marginTop: 4 }}>{text}</Text> : null}
      {action ? <View style={{ marginTop: 14 }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({ title = 'Không tải được dữ liệu', message, onRetry, retryLabel = 'Thử lại' }) {
  return (
    <View style={s.center}>
      <View style={[s.iconBox, { width: 56, height: 56, borderRadius: 28, backgroundColor: C.dangerBg }]}>
        <Ionicons name="alert-circle" size={28} color={C.danger} />
      </View>
      <Text style={{ fontWeight: '800', color: C.text, fontSize: 16, marginTop: 12, textAlign: 'center' }}>{title}</Text>
      {message ? <Text style={{ color: C.muted, textAlign: 'center', marginTop: 4 }}>{message}</Text> : null}
      {onRetry ? <Btn small kind="ghost" title={retryLabel} onPress={onRetry} style={{ marginTop: 14 }} /> : null}
    </View>
  );
}

// Thông báo ngắn: kind = 'ok' | 'danger' | 'warn'
export function Banner({ kind = 'ok', text }) {
  if (!text) return null;
  const map = { ok: [C.ok, C.okBg, 'checkmark-circle'], danger: [C.danger, C.dangerBg, 'alert-circle'], warn: [C.warn, C.warnBg, 'warning'] };
  const [fg, bg, icon] = map[kind] || map.ok;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: bg, borderRadius: 10, padding: 10, marginBottom: 10 }}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={{ color: fg, fontWeight: '600', flex: 1, marginLeft: 8 }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 14 },
  btnText: { fontWeight: '700', fontSize: 15 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border, marginBottom: 12 },
  label: { fontSize: 13, color: C.muted, marginBottom: 4, fontWeight: '600' },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, backgroundColor: '#fff', color: C.text },
  right: { position: 'absolute', right: 4, top: 0, bottom: 0, width: 44, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 40, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: '#fff', marginRight: 8, marginBottom: 8, justifyContent: 'center' },
  iconBox: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 12, minHeight: 46 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 32 },
});
