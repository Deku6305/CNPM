// Thẻ thông tin nổi phía dưới bản đồ, dùng chung cho map.js (điện thoại) và map.web.js (web)
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLang } from '../shared/i18n';
import { Banner, Btn, Chip } from '../shared/ui';
import { C } from '../shared/theme';

export default function MapSheet({ sel, onClose, onDirections, onListen, busy, err, route, label, tours, onTour, style }) {
    const { t } = useLang();
    return (
        <View style={[{
            position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff',
            borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14,
            elevation: 10, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: -2 },
        }, style]}>
            <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 10 }} />

            {sel ? (
                <View style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                            <Ionicons name="location" size={18} color={C.primary} />
                        </View>
                        <Text numberOfLines={2} style={{ flex: 1, fontSize: 17, fontWeight: '800', color: C.text }}>{sel.title}</Text>
                        <Pressable onPress={onClose} hitSlop={12} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                            <Ionicons name="close" size={22} color={C.muted} />
                        </Pressable>
                    </View>
                    <View style={{ flexDirection: 'row', marginTop: 10 }}>
                        <Btn small style={{ flex: 1, marginRight: 8 }} title={`🧭 ${t('directions')}`} onPress={onDirections} />
                        <Btn small kind="ghost" style={{ flex: 1 }} title={`🎧 ${t('listen')}`} onPress={onListen} />
                    </View>
                </View>
            ) : null}

            {busy ? <ActivityIndicator color={C.primary} style={{ marginVertical: 6 }} /> : null}
            {err ? <Banner kind="danger" text={err} /> : null}
            {route && !busy ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.primaryLight, borderRadius: 12, padding: 10, marginBottom: 10 }}>
                    <Ionicons name="walk" size={18} color={C.primary} />
                    <Text numberOfLines={2} style={{ color: C.primaryDark, fontWeight: '700', marginLeft: 8, flex: 1 }}>
                        {label} · {Math.round(route.distance)} m · ~{Math.max(1, Math.round(route.duration / 60))} {t('min')}
                    </Text>
                </View>
            ) : null}

            {route?.provider === 'straight-line' && !busy ? (
                <Text style={{ color: C.muted, fontSize: 11, marginBottom: 8 }}>{t('route_preview')}</Text>
            ) : null}

            {tours && tours.length ? (
                <>
                    <Text style={{ color: C.muted, fontWeight: '700', marginBottom: 6 }}>{t('tours')}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {tours.map((tr) => <Chip key={tr.id} label={`${tr.name} · ${tr.duration}′`} onPress={() => onTour(tr)} />)}
                    </ScrollView>
                </>
            ) : null}
        </View>
    );
}
