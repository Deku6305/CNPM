// narration-service: service riêng phụ trách dịch nội dung + tổng hợp giọng nói (Gemini).
// API chính gọi service này qua HTTP nội bộ (NARRATION_SERVICE_URL).
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import gemini from './gemini.js';
import googleTts from './googleTts.js';

dotenv.config();

const app = express();
app.use(express.json({ limit: '2mb' }));

const audioDirectory = () => process.env.AUDIO_DIR || '/data/audio';

// Tiếng Việt mặc định dùng giọng gốc Google cho phát âm chuẩn;
// có thể đổi sang Gemini bằng TTS_PROVIDER_VI=gemini.
const providerFor = (lang) => {
  if (lang === 'vi') return (process.env.TTS_PROVIDER_VI || 'google').toLowerCase();
  return gemini.enabled() ? 'gemini' : 'google';
};

const synthesizeWith = async (provider, text, lang) => {
  if (provider === 'gemini' && gemini.enabled()) {
    try {
      return { buffer: await gemini.tts(text), ext: 'wav', provider: 'gemini' };
    } catch (error) {
      console.warn('[tts] Gemini lỗi, dùng Google TTS:', error.message);
    }
  }
  return { buffer: await googleTts.synthesize(text, lang), ext: 'mp3', provider: 'google' };
};

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'narration', gemini: gemini.enabled(), viProvider: providerFor('vi') });
});

app.post('/translate', async (req, res) => {
  try {
    const { payload, language } = req.body || {};
    if (!payload?.title || !payload?.narration_text) {
      return res.status(400).json({ error: 'payload.title và payload.narration_text là bắt buộc' });
    }
    const data = await gemini.translatePoi(payload, language || 'English');
    res.json(data);
  } catch (error) {
    console.error('[translate]', error.message);
    res.status(502).json({ error: error.message });
  }
});

app.post('/tts', async (req, res) => {
  try {
    const { text, file, lang = 'vi' } = req.body || {};
    if (!text) return res.status(400).json({ error: 'text là bắt buộc' });
    if (!googleTts.supported(lang)) return res.status(400).json({ error: `Ngôn ngữ không hỗ trợ: ${lang}` });
    const requested = path.basename(String(file || `tts_${Date.now()}.wav`));
    const base = requested.replace(/\.(wav|mp3)$/i, '');
    const directory = audioDirectory();
    fs.mkdirSync(directory, { recursive: true });
    const result = await synthesizeWith(providerFor(lang), text, lang);
    const name = `${base}.${result.ext}`;
    fs.writeFileSync(path.join(directory, name), result.buffer);
    res.json({ file: name, provider: result.provider });
  } catch (error) {
    console.error('[tts]', error.message);
    res.status(502).json({ error: error.message });
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, '0.0.0.0', () => console.log(`narration-service listening on :${PORT}`));
