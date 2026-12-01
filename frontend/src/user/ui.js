// Thành phần giao diện riêng cho khu vực người dùng: tiêu đề serif, nhãn nhỏ,
// thẻ ảnh toàn khung và chip trạng thái trên nền tối.
import React from 'react';
import { ImageBackground, Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, FONT, SHADOW } from '../shared/theme';
import { poiImageSource } from './poiImages';

export const Kicker = ({ children, color = C.accent, style }) => (
  <Text style={[{ color, fontSize: 11, fontWeight: '800', letterSpacing: 1.7, textTransform: 'uppercase' }, style]}>
    {children}
  </Text>
);

export const SerifTitle = ({ children, style, ...rest }) => (
  <Text {...rest} style={[{ fontFamily: FONT.serif, color: C.text, fontSize: 26, fontWeight: '700', letterSpacing: 0.2 }, style]}>
    {children}
  </Text>
);

export const GoldLine = ({ style }) => (
  <View style={[{ width: 46, height: 3, borderRadius: 2, backgroundColor: C.accent }, style]} />
);

export const IconBubble = ({ name, size = 18, color = C.primary, bg = C.primaryLight, style }) => (
  <View style={[{ width: 40, height: 40, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, style]}>
    <Ionicons name={name} size={size} color={color} />
  </View>
);

// Chip trạng thái dùng trên nền sơn mài của phần hero
export const StatusChip = ({ icon, text, warn }) => (
  <View style={{
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    backgroundColor: warn ? 'rgba(201,162,39,0.26)' : 'rgba(255,255,255,0.14)',
    borderWidth: 1, borderColor: warn ? 'rgba(240,223,182,0.55)' : 'rgba(255,255,255,0.24)',
  }}>
    <Ionicons name={icon} size={13} color={warn ? '#F7E1AB' : '#F3E4C9'} />
    <Text numberOfLines={1} style={{ color: warn ? '#FBEBC4' : '#F3E4C9', fontSize: 11.5, fontWeight: '700', marginLeft: 5 }}>
      {text}
    </Text>
  </View>
);

const Shade = ({ children, style }) => <View style={[{ flex: 1, backgroundColor: '#1E1310' }, style]}>{children}</View>;

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };

// React Native Web không tự kéo giãn ảnh nền theo khung, phải ép kích thước
const PHOTO_FILL = { width: '100%', height: '100%' };

// Lớp tối chuyển sắc dưới ảnh: web dùng CSS gradient, native xếp dải mờ dần
export function Fade({ style, alpha = 0.94, color = '24,13,10' }) {
  if (Platform.OS === 'web') {
    return (
      <View pointerEvents="none" style={[{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        backgroundImage: `linear-gradient(to bottom, rgba(${color},0) 0%, rgba(${color},0.14) 24%, rgba(${color},0.52) 58%, rgba(${color},${alpha}) 100%)`,
      }, style]} />
    );
  }
  const steps = 16;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0 }, style]}>
      {Array.from({ length: steps }, (_, i) => (
        <View key={i} style={{ flex: 1, backgroundColor: `rgba(${color},${(Math.pow((i + 1) / steps, 1.7) * alpha).toFixed(3)})` }} />
      ))}
    </View>
  );
}

// Thẻ điểm tham quan: ảnh tràn khung, chữ trắng đè lên lớp tối phía dưới
export function PoiCard({ poi, index, size, listenLabel, onPress }) {
  const source = poiImageSource(poi);
  const number = String(index + 1).padStart(2, '0');
  const body = (
    <>
      <View style={{ ...FILL, backgroundColor: 'rgba(30,19,16,0.06)' }} />
      <Fade style={{ height: '74%' }} alpha={0.95} />
      <View style={{ position: 'absolute', top: 10, left: 10, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(24,13,10,0.55)', borderWidth: 1, borderColor: 'rgba(240,223,182,0.6)', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#F0DFB6', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>{number}</Text>
      </View>
      {poi.dist != null ? (
        <View style={{ position: 'absolute', top: 10, right: 10, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,253,248,0.92)' }}>
          <Text style={{ color: C.primaryDark, fontWeight: '800', fontSize: 11 }}>{Math.round(poi.dist)} m</Text>
        </View>
      ) : null}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12 }}>
        <Text numberOfLines={2} style={{ fontFamily: FONT.serif, color: '#FFF8EA', fontSize: 15.5, fontWeight: '700', lineHeight: 21 }}>
          {poi.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold, marginRight: 6 }} />
          <Text numberOfLines={1} style={{ color: '#F3E4C9', fontSize: 11, fontWeight: '600', flex: 1 }}>{listenLabel}</Text>
        </View>
      </View>
    </>
  );

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={poi.title}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: 22, overflow: 'hidden', backgroundColor: C.primaryDark, opacity: pressed ? 0.92 : 1 })}>
      {source ? (
        <ImageBackground source={source} style={{ flex: 1 }} imageStyle={PHOTO_FILL} resizeMode="cover">{body}</ImageBackground>
      ) : (
        <Shade style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="business-outline" size={40} color="#F0DFB6" />
          {body}
        </Shade>
      )}
    </Pressable>
  );
}

// Thẻ "điểm gần nhất": ảnh lớn, nhãn vàng, nút tròn phát
export function NearestCard({ poi, kicker, listenLabel, onPress }) {
  const source = poiImageSource(poi);
  const body = (
    <>
      <View style={{ ...FILL, backgroundColor: 'rgba(30,19,16,0.10)' }} />
      <Fade style={{ height: '84%' }} alpha={0.95} />
      <View style={{ flex: 1, justifyContent: 'space-between', padding: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: C.accent }}>
            <Text style={{ color: C.night, fontWeight: '800', fontSize: 10.5, letterSpacing: 1.2, textTransform: 'uppercase' }}>{kicker}</Text>
          </View>
          <View style={{ flex: 1 }} />
          {poi.dist != null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,253,248,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' }}>
              <Ionicons name="walk-outline" size={13} color="#FFF8EA" />
              <Text style={{ color: '#FFF8EA', fontWeight: '800', fontSize: 12, marginLeft: 4 }}>{Math.round(poi.dist)} m</Text>
            </View>
          ) : null}
        </View>
        <View>
          <Text numberOfLines={2} style={{ fontFamily: FONT.serif, color: '#FFF8EA', fontSize: 26, fontWeight: '700', lineHeight: 32 }}>{poi.title}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', ...SHADOW }}>
              <Ionicons name="play" size={20} color={C.night} style={{ marginLeft: 2 }} />
            </View>
            <Text style={{ color: '#F6E7CF', fontWeight: '700', fontSize: 13.5, marginLeft: 12 }}>{listenLabel}</Text>
          </View>
        </View>
      </View>
    </>
  );

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={poi.title}
      style={({ pressed }) => ({ height: 214, borderRadius: 26, overflow: 'hidden', backgroundColor: C.primaryDark, opacity: pressed ? 0.94 : 1, ...SHADOW })}>
      {source ? <ImageBackground source={source} style={{ flex: 1 }} imageStyle={PHOTO_FILL} resizeMode="cover">{body}</ImageBackground> : <Shade>{body}</Shade>}
    </Pressable>
  );
}
