import React from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../src/shared/auth';
import { C } from '../../../src/shared/theme';

const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;

export default function AdminPanel() {
  const { ready, session, logout } = useAuth('admin');
  if (!ready) return null;
  if (!session) return <Redirect href="/admin/login" />;

  const confirmLogout = () => Alert.alert('Đăng xuất?', 'Bạn sẽ cần đăng nhập lại để quản lý.', [
    { text: 'Ở lại', style: 'cancel' },
    { text: 'Đăng xuất', style: 'destructive', onPress: logout },
  ]);

  return (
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
  );
}