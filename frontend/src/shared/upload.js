// Chọn file và upload lên API (multer). Trình duyệt dùng <input type=file>;
// trên điện thoại, admin dán URL công khai thay vì upload trực tiếp.
import { Platform } from 'react-native';
import { API_URL } from '../config';

export const canPickFile = Platform.OS === 'web';

export function pickFile({ accept = 'image/*' } = {}) {
  if (!canPickFile) return Promise.reject(new Error('Trình duyệt/điện thoại không hỗ trợ chọn file tại đây. Hãy dán URL.'));
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    input.onchange = () => resolve(input.files && input.files[0] ? input.files[0] : null);
    document.body.appendChild(input);
    input.click();
  });
}

export async function uploadFile(file, { token, kind = 'image' } = {}) {
  if (!file) throw new Error('Chưa chọn file');
  const form = new FormData();
  form.append('file', file, file.name || `upload.${kind}`);
  let res;
  try {
    res = await fetch(`${API_URL}/api/admin/uploads?kind=${kind}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new Error(`Không kết nối được máy chủ (${API_URL})`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const absoluteUrl = (url) => (!url ? null : /^https?:/.test(url) ? url : `${API_URL}${url}`);
