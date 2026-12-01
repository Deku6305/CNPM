// Điều phối dịch + TTS: ưu tiên narration-service (service-to-service), fallback Gemini trực tiếp.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import gemini from '../gemini.js';
import narrationClient from './narrationClient.js';

const sourceDirectory = path.dirname(fileURLToPath(import.meta.url));

export const audioDirectory = () =>
  process.env.AUDIO_DIR || path.join(sourceDirectory, '../../audio');

export const available = () => gemini.enabled() || narrationClient.enabled();

export const translatePoi = async (payload, language) => {
  if (narrationClient.enabled()) {
    try {
      return { ...(await narrationClient.translatePoi(payload, language)), via: 'narration-service' };
    } catch (error) {
      console.warn('[narration] narration-service lỗi, dùng Gemini trực tiếp:', error.message);
    }
  }
  const data = await gemini.translatePoi(payload, language);
  return { ...data, via: 'gemini-local' };
};

export const synthesize = async (text, file, lang = 'vi') => {
  if (narrationClient.enabled()) {
    try {
      const produced = await narrationClient.tts(text, file, lang);
      return { file: produced, via: 'narration-service' };
    } catch (error) {
      console.warn('[narration] TTS service lỗi, dùng Gemini trực tiếp:', error.message);
    }
  }
  // Tiếng Việt cần giọng gốc; Gemini chỉ dùng khi đã cấu hình khóa hợp lệ
  if (lang === 'vi') throw new Error('Không tạo được audio tiếng Việt');
  const directory = audioDirectory();
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, file), await gemini.tts(text));
  return { file, via: 'gemini-local' };
};

export default { available, translatePoi, synthesize, audioDirectory };
