import React, { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/shared/auth';
import { C } from '../../../src/shared/theme';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

export default function AdminPanel() {
  const { ready, session, logout } = useAuth('admin');
  const [msLeft, setMsLeft] = useState(null);

  useEffect(() => {
    if (!session?.loginAt) { setMsLeft(null); return; }
    const deadline = new Date(session.loginAt).getTime() + 24 * 3600 * 1000;
    const tick = () => setMsLeft(Math.max(0, deadline - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [session?.loginAt]);
  if (!ready) return null;
  if (!session) return <Redirect href="/admin/login" />;

  const confirmLogout = () => Alert.alert('Đăng xuất?', 'Bạn sẽ cần đăng nhập lại để quản lý.', [
    { text: 'Ở lại', style: 'cancel' },
    { text: 'Đăng xuất', style: 'destructive', onPress: logout },
  ]);
  const pad = (n) => String(n).padStart(2, '0');
  const hh = Math.floor((msLeft || 0) / 3600000);
  const mm = Math.floor(((msLeft || 0) % 3600000) / 60000);
  const ss = Math.floor(((msLeft || 0) % 60000) / 1000);
  const dl = session?.loginAt ? new Date(new Date(session.loginAt).getTime() + 86400000) : null;
  const expired = msLeft === 0;
  return (
    <View style={{ flex: 1 }}>
      {msLeft != null ? (
        <View style={{
          backgroundColor: expired ? C.dangerBg : C.warnBg,
          borderBottomWidth: 1,
          borderBottomColor: expired ? C.danger : C.warn,
          paddingVertical: 8, paddingHorizontal: 12,
        }}>
          <Text style={{ color: expired ? C.danger : C.warn, fontWeight: '700', textAlign: 'center', fontSize: 12 }}>
            {expired
              ? 'Đã quá 24 giờ từ lúc đăng nhập — vui lòng đổi mật khẩu ngay.'
              : `Bắt buộc đổi mật khẩu trước ${pad(dl.getHours())}:${pad(dl.getMinutes())} ${pad(dl.getDate())}/${pad(dl.getMonth() + 1)} · còn ${pad(hh)}:${pad(mm)}:${pad(ss)}`}
          </Text>
        </View>
      ) : null}
      <Tabs screenOptions={{
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border },
        headerStyle: { backgroundColor: C.bg, shadowOpacity: 0, elevation: 0, borderBottomWidth: 1, borderBottomColor: C.border },
        headerTitleStyle: { fontWeight: '800', color: C.text },
        headerTintColor: C.text,
        headerRight: () => (
          <Pressable onPress={confirmLogout} accessibilityRole="button" accessibilityLabel="Đăng xuất"
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 14 }}>
            <Ionicons name="log-out-outline" size={20} color={C.danger} />
            <Text style={{ color: C.danger, fontWeight: '700', marginLeft: 4 }}>Đăng xuất</Text>
          </Pressable>),
      }}>
        <Tabs.Screen name="index" options={{ title: 'Tổng quan', tabBarIcon: icon('speedometer') }} />
        <Tabs.Screen name="pois" options={{ title: 'Điểm di tích', tabBarIcon: icon('location') }} />
        <Tabs.Screen name="translations" options={{ title: 'Bản dịch', tabBarIcon: icon('language') }} />
        <Tabs.Screen name="tours" options={{ title: 'Tuyến', tabBarIcon: icon('trail-sign') }} />
        <Tabs.Screen name="audio" options={{ title: 'Audio', tabBarIcon: icon('musical-notes') }} />
        <Tabs.Screen name="listens" options={{ title: 'Lịch sử', tabBarIcon: icon('time') }} />
        <Tabs.Screen name="analytics" options={{ title: 'Thống kê', tabBarIcon: icon('analytics') }} />
      </Tabs>
    </View>
  );
}