// Lưu file upload (ảnh minh hoạ, file audio) vào thư mục chia sẻ, trả URL công khai /uploads/...
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const AUDIO_MIME = ['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/aac', 'audio/ogg'];
const EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3',
  'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg',
};

export const uploadDirectory = () => process.env.UPLOAD_DIR || '/data/uploads';

export const saveUpload = async (file, kind = 'image') => {
  if (!file?.buffer?.length) throw new Error('Thiếu file');
  const allowed = kind === 'audio' ? AUDIO_MIME : IMAGE_MIME;
  if (!allowed.includes(file.mimetype)) {
    throw new Error(`Định dạng không hỗ trợ (${file.mimetype || 'unknown'})`);
  }
  const directory = uploadDirectory();
  fs.mkdirSync(directory, { recursive: true });
  const ext = EXT[file.mimetype] || 'bin';
  const name = `${kind}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(directory, name), file.buffer);
  return { url: `/uploads/${name}`, name, sizeBytes: file.size };
};

export const removeUpload = async (url) => {
  const name = path.basename(String(url || ''));
  if (!name) return false;
  const full = path.join(uploadDirectory(), name);
  if (!fs.existsSync(full)) return false;
  fs.unlinkSync(full);
  return true;
};

export default { saveUpload, removeUpload, uploadDirectory };
