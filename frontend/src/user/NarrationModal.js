import React from 'react';
import { ImageBackground, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang } from '../shared/i18n';
import { C, FONT, SHADOW } from '../shared/theme';
import { stop } from './narrator';
import { useGuide } from './guide';
import NarrationPlayer from './NarrationPlayer';
import { Fade } from './ui';
import { poiImageSource } from './poiImages';

// Popup tự hiện khi người dùng đi vào vùng geofence (ưu tiên theo priority, có debounce)
export default function NarrationModal() {
  const { popup, dismiss } = useGuide();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const close = () => { stop(); dismiss(); };
  const source = popup?._source || 'auto';
  const img = popup ? poiImageSource(popup) : null;

  return (
    <Modal visible={!!popup} transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(30,19,16,0.55)' }]} onPress={close} accessibilityLabel={t('close')} />
        <View style={{ paddingHorizontal: 10, paddingBottom: 10 + insets.bottom, alignItems: 'center' }}>
        <View style={{
          backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.border,
          paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16,
          width: '100%', maxWidth: 700, ...SHADOW,
        }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 12 }} />

          {img ? (
            <View style={{ height: 132, borderRadius: 18, overflow: 'hidden', marginBottom: 14, backgroundColor: C.primaryDark }}>
              <ImageBackground source={img} style={{ flex: 1 }} imageStyle={{ width: '100%', height: '100%' }} resizeMode="cover">
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0, backgroundColor: 'rgba(30,19,16,0.18)' }} />
                <Fade style={{ height: '78%' }} alpha={0.85} />
                <View style={{
                  position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center',
                  backgroundColor: 'rgba(255,253,248,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
                  borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
                }}>
                  <Ionicons name="navigate" size={12} color="#F7E1AB" />
                  <Text style={{ color: '#FFF8EA', fontWeight: '800', fontSize: 11, marginLeft: 5, letterSpacing: 0.3 }}>{t('you_are_near')}</Text>
                </View>
                <Pressable onPress={close} hitSlop={10} accessibilityLabel={t('close')}
                  style={{ position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(24,13,10,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="close" size={17} color="#FFF8EA" />
                </Pressable>
              </ImageBackground>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                <Ionicons name="location" size={16} color={C.primary} />
              </View>
              <Text style={{ color: C.primary, fontWeight: '700', fontFamily: FONT.serif, fontSize: 16 }}>{t('you_are_near')}</Text>
            </View>
          )}

          {popup ? (
            <NarrationPlayer
              key={`${popup.id}-${source}`}
              poiId={popup.id}
              autoPlay={source === 'auto' ? !popup._silent : true}
              source={source}
            />
          ) : null}

          <Pressable onPress={close} accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 46, borderRadius: 14,
              marginTop: 10, borderWidth: 1, borderColor: C.primary, opacity: pressed ? 0.8 : 1,
            })}>
            <Ionicons name="close" size={16} color={C.primary} />
            <Text style={{ color: C.primary, fontWeight: '700', fontSize: 14, marginLeft: 6 }}>{t('close')}</Text>
          </Pressable>
        </View>
        </View>
      </View>
    </Modal>
  );
}
