import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../shared/i18n';
import { Btn } from '../shared/ui';
import { C } from '../shared/theme';
import { stop } from './narrator';
import { useGuide } from './guide';
import NarrationPlayer from './NarrationPlayer';

// Popup tự hiện khi người dùng đi vào vùng geofence (ưu tiên theo priority, có debounce)
export default function NarrationModal() {
  const { popup, dismiss } = useGuide();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const close = () => { stop(); dismiss(); };
  const source = popup?._source || 'auto';
  return (
    <Modal visible={!!popup} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} onPress={close} accessibilityLabel={t('close')} />
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingTop: 10, paddingBottom: 16 + insets.bottom, maxHeight: '88%', width: '100%', maxWidth: 700, alignSelf: 'center' }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
              <Ionicons name="location" size={16} color={C.primary} />
            </View>
            <Text style={{ color: C.primary, fontWeight: '700' }}>{t('you_are_near')}</Text>
          </View>
          {popup ? (
            <NarrationPlayer
              key={`${popup.id}-${source}`}
              poiId={popup.id}
              autoPlay={source === 'auto' ? !popup._silent : true}
              source={source}
            />
          ) : null}
          <Btn kind="ghost" style={{ marginTop: 10 }} title={t('close')} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}
