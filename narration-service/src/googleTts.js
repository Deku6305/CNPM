// TTS dự phòng bằng giọng đọc gốc của Google Translate (không cần API key).
// Dùng cho tiếng Việt khi Gemini TTS chưa có khóa hợp lệ; trả về MP3.
const ENDPOINT = 'https://translate.google.com/translate_tts';
const MAX_CHARS = 120;
const PAUSE_MS = 150;

const LANG_CODES = { vi: 'vi', en: 'en', zh: 'zh-CN', ko: 'ko', ja: 'ja', fr: 'fr' };

export const supported = (lang) => Boolean(LANG_CODES[lang]);

// Cắt theo câu/cụm từ để không vượt giới hạn ký tự của endpoint
export const splitText = (text, max = MAX_CHARS) => {
  const chunks = [];
  let rest = String(text || '').replace(/\s+/g, ' ').trim();
  while (rest.length > max) {
    let cut = rest.lastIndexOf('. ', max);
    if (cut < max / 2) cut = rest.lastIndexOf(', ', max);
    if (cut < max / 2) cut = rest.lastIndexOf(' ', max);
    if (cut < max / 2) cut = max;
    chunks.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Trả về Buffer MP3 (nối các đoạn thành một luồng MPEG liên tục)
export async function synthesize(text, lang) {
  const tl = LANG_CODES[lang];
  if (!tl) throw new Error(`Google TTS không hỗ trợ ngôn ngữ: ${lang}`);
  const chunks = splitText(text);
  if (!chunks.length) throw new Error('Nội dung thuyết minh rỗng');

  const parts = [];
  for (let i = 0; i < chunks.length; i++) {
    if (i) await wait(PAUSE_MS);
    const url = `${ENDPOINT}?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunks[i])}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Google TTS HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length) throw new Error('Google TTS không trả về audio');
    parts.push(buffer);
  }
  return Buffer.concat(parts);
}

export default { synthesize, supported, splitText };
