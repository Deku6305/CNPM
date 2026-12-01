// ===== TRANG NGƯỜI DÙNG (không cần đăng nhập) =====
import React from 'react';
import { VisitorGate } from '../../src/shared/VisitorSession';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLang } from '../../src/shared/i18n';
import NarrationModal from '../../src/user/NarrationModal';
import { C } from '../../src/shared/theme';

// Biểu tượng đặc khi chọn, rỗng khi không chọn
const icon = (name) => ({ color, size, focused }) => (
  <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />
);

export default function UserLayout() {
  return <VisitorGate><UserTabs /></VisitorGate>;
}

function UserTabs() {
  const { t } = useLang();
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: C.primary,
          tabBarInactiveTintColor: C.muted,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('tab_explore'), tabBarIcon: icon('headset') }} />
        <Tabs.Screen name="map" options={{ title: t('tab_map'), tabBarIcon: icon('map') }} />
        <Tabs.Screen name="settings" options={{ title: t('tab_settings'), tabBarIcon: icon('settings') }} />
      </Tabs>
      <NarrationModal />
    </>
  );
}