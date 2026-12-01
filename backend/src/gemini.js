// Gọi Gemini REST API: chat, dịch nội dung, text-to-speech
// Đọc env tại thời điểm gọi (không cache ở module scope) để không phụ thuộc thứ tự dotenv.config().
const apiKey = () => process.env.GEMINI_API_KEY;
const chatModel = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const ttsModel = () => process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const enabled = () => !!apiKey();

async function generate(model, body, { timeoutMs = 30000 } = {}) {
  const KEY = apiKey();
  if (!KEY) throw new Error('GEMINI_API_KEY chưa được cấu hình');
  let r;
  try {
    r = await fetch(`${BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new Error('Gemini không phản hồi kịp, vui lòng thử lại sau.');
    }
    throw error;
  }
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  return j;
}

const textOf = (j) => (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');

async function chat({ system, history = [], message }) {
  const contents = [
    ...history.map((h) => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.text }] })),
    { role: 'user', parts: [{ text: message }] },
  ];
  const j = await generate(chatModel(), { system_instruction: { parts: [{ text: system }] }, contents });
  return textOf(j).trim();
}

// Dịch {title, short_description, narration_text} sang ngôn ngữ đích, trả về JSON cùng cấu trúc
async function translatePoi(obj, langName) {
  const prompt =
    `Translate the values of this JSON object into ${langName}. Keep the keys unchanged, keep the tone of a ` +
    `warm tour guide, return ONLY valid JSON.\n` + JSON.stringify(obj);
  const j = await generate(chatModel(), {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json' },
  });
  return JSON.parse(textOf(j));
}

function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

// Trả về Buffer WAV
async function tts(text, voice = 'Kore') {
  const j = await generate(ttsModel(), {
    contents: [{ parts: [{ text }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
    },
  }, { timeoutMs: 45000 });
  const b64 = j.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!b64) throw new Error('TTS không trả về audio');
  return wav(Buffer.from(b64, 'base64'));
}

export default { enabled, chat, translatePoi, tts };
