import { API_URL } from '../config';
import { getVisitToken, notifyVisitExpired } from './visitorAccess';

// Được AuthProvider đăng ký: gọi khi token đã gửi lên nhưng server trả 401
// (hết hạn / đổi JWT_SECRET) để app tự đăng xuất và quay về trang đăng nhập.
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export async function api(path, { method = 'GET', body, token } = {}) {
  const visitorPath = /^\/api\/(languages|sessions|pois|listens|tours|sync|tracks|services|orders|chat|route)(?:[/?]|$)/.test(path);
  const visitorToken = visitorPath ? getVisitToken() : null;
  if (visitorPath && !visitorToken) throw new Error('Phiên tham quan đã hết hạn. Vui lòng quét mã QR mới.');
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(visitorToken ? { 'X-Visitor-Token': visitorToken } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`Không kết nối được máy chủ (${API_URL})`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && visitorToken && data.code === 'VISITOR_EXPIRED') notifyVisitExpired(visitorToken);
    if (res.status === 401 && token && onUnauthorized) onUnauthorized(token);
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}
