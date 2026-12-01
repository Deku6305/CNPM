// ===== TRANG NGƯỜI DÙNG (không cần đăng nhập) =====
import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../../src/shared/i18n';
import { useGuide } from '../../src/user/guide';
import NarrationModal from '../../src/user/NarrationModal';
import { C } from '../../src/shared/theme';

// Biểu tượng đặc khi chọn, rỗng khi không chọn
const icon = (name) => ({ color, size, focused }) => (
  <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />
);

export default function UserLayout() {
  const { t } = useLang();
  const { popup } = useGuide();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Thanh tab nổi: co theo bề rộng nhưng không kéo dài quá trên màn hình lớn
  const tabWidth = Math.min(width - 24, 520);
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: C.primary,
          tabBarInactiveTintColor: C.muted,
          tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700', letterSpacing: 0.2 },
          tabBarItemStyle: { borderRadius: 16, marginHorizontal: 4, marginVertical: 4 },
          tabBarActiveBackgroundColor: C.primaryLight,
          // Popup thuyết minh đang mở thì ẩn thanh tab để không đè lên nút Đóng
          tabBarStyle: popup ? { display: 'none' } : {
            position: 'absolute',
            left: (width - tabWidth) / 2,
            width: tabWidth,
            bottom: Math.max(insets.bottom, 10),
            height: 66,
            paddingTop: 2,
            paddingBottom: 2,
            borderRadius: 22,
            backgroundColor: C.card,
            borderTopWidth: 0,
            borderWidth: 1,
            borderColor: C.border,
            shadowColor: '#3A1F14',
            shadowOpacity: 0.18,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 8 },
            elevation: 14,
          },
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
