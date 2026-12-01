import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Khi quét QR của Expo, hostUri = "<IP máy dev>:8081" -> backend chạy cùng máy ở cổng 3001
const host = Constants.expoConfig?.hostUri?.split(':')[0];

// Web: lấy đúng máy chủ đang mở trang (localhost hoặc IP LAN), backend cùng máy ở cổng 3001.
const webOrigin = Platform.OS === 'web' && typeof window !== 'undefined'
  ? (window.location.protocol === 'https:'
    ? window.location.origin
    : `http://${window.location.hostname}:3001`)
  : null;

// LƯU Ý: API_URL là ORIGIN của backend, KHÔNG kèm "/api".
// Mọi lời gọi đều tự thêm tiền tố /api (vd: api('/api/pois')).
// Nếu để "/api" ở đây sẽ thành ".../api/api/..." -> Express trả 404.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  webOrigin ||
  (host ? `http://${host}:3001` : 'http://192.168.100.40:3001');
