// Thẻ thông tin nổi phía dưới bản đồ, dùng chung cho map.js (điện thoại) và map.web.js (web)
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLang } from '../shared/i18n';
import { C, FONT, SHADOW } from '../shared/theme';
import { Kicker } from './ui';
import { poiImageSource } from './poiImages';

export default function MapSheet({ sel, onClose, onListen, style, footnote }) {
    const { t } = useLang();
    const img = sel ? poiImageSource(sel) : null;

    return (
        <View pointerEvents="box-none" style={{
            position: 'absolute', left: 0, right: 0, bottom: 90, paddingHorizontal: 12,
            alignItems: 'center', zIndex: 10,
        }}>
            <View style={[{
                width: '100%', maxWidth: 700, backgroundColor: C.card,
                borderRadius: 24, borderWidth: 1, borderColor: C.border,
                paddingHorizontal: 14, paddingTop: 8, paddingBottom: 14, ...SHADOW,
            }, style]}>
                <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 10 }} />

                {sel ? (
                    <View>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                            <View style={{ width: 66, height: 66, borderRadius: 18, overflow: 'hidden', backgroundColor: C.primaryLight }}>
                                {img ? (
                                    <Image source={img} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                                ) : (
                                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                                        <Ionicons name="location" size={24} color={C.primary} />
                                    </View>
                                )}
                            </View>
                            <View style={{ flex: 1, marginLeft: 12, paddingRight: 4 }}>
                                <Kicker color={C.accent}>Linh Ứng</Kicker>
                                <Text numberOfLines={2} style={{ fontFamily: FONT.serif, fontSize: 19, fontWeight: '700', color: C.text, lineHeight: 25, marginTop: 3 }}>
                                    {sel.title}
                                </Text>
                            </View>
                            <Pressable onPress={onClose} hitSlop={12} accessibilityLabel={t('close')}
                                style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
                                <Ionicons name="close" size={18} color={C.muted} />
                            </Pressable>
                        </View>

                        <Pressable onPress={onListen} accessibilityRole="button"
                            style={({ pressed }) => ({
                                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 15,
                                marginTop: 12, backgroundColor: C.primary, opacity: pressed ? 0.88 : 1,
                            })}>
                            <Ionicons name="headset" size={17} color={C.accent} />
                            <Text style={{ color: C.onPrimary, fontWeight: '800', fontSize: 14, marginLeft: 8 }}>{t('listen')}</Text>
                        </Pressable>
                    </View>
                ) : (
                    <View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 18 }}>
                                <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.card, borderWidth: 2, borderColor: C.accent, marginRight: 7 }} />
                                <Text style={{ color: C.text, fontSize: 12.5, fontWeight: '600' }}>{t('legend_spot')}</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: 'rgba(192,145,60,0.22)', borderWidth: 1.5, borderColor: C.accent, marginRight: 7 }} />
                                <Text style={{ color: C.text, fontSize: 12.5, fontWeight: '600' }}>{t('legend_radius')}</Text>
                            </View>
                        </View>
                    </View>
                )}
                {footnote ? (
                    <Text style={{ color: C.muted, fontSize: 9.5, marginTop: 8 }}>{footnote}</Text>
                ) : null}
            </View>
        </View>
    );
}
