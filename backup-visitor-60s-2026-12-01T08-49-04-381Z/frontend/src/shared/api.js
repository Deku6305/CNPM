import { API_URL } from '../config';

// Được AuthProvider đăng ký: gọi khi token đã gửi lên nhưng server trả 401
// (hết hạn / đổi JWT_SECRET) để app tự đăng xuất và quay về trang đăng nhập.
let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export async function api(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`Không kết nối được máy chủ (${API_URL})`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) onUnauthorized(token);
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}
