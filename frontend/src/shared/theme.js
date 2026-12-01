import { Platform } from 'react-native';

// Bảng màu "sơn mài – mạ vàng" cho khu vực người dùng.
// Các khoá cũ (primary, card, border…) vẫn giữ để trang quản trị không phải sửa.
export const C = {
  primary: '#8A2B1B',
  primaryDark: '#5C1710',
  primaryLight: '#F7E6D2',
  accent: '#C0913C',
  accentSoft: '#F0DFB6',
  gold: '#C9A227',
  bg: '#FBF6EC',
  card: '#FFFDF8',
  surface: '#FFF8EC',
  subtle: '#F2E8D8',
  text: '#241B16',
  muted: '#7C6B5D',
  border: '#EADFCB',
  onPrimary: '#FFF6E6',
  jade: '#2E6B58',
  night: '#1E1310',
  ok: '#15803D', okBg: '#DCFCE7', warn: '#B45309', warnBg: '#FEF3C7', danger: '#B91C1C', dangerBg: '#FEE2E2',
  info: '#1D4ED8', infoBg: '#DBEAFE',
};

// Serif cho tiêu đề (cảm giác trang kinh – bia đá), sans cho nội dung.
export const FONT = {
  serif: Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: 'Georgia', android: 'serif', default: 'serif' }),
  sans: Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif', default: undefined }),
};

export const SHADOW = {
  shadowColor: '#3A1F14',
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 8,
};
