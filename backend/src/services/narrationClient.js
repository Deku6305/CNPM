// Gọi narration-service (dịch + TTS) qua HTTP nội bộ trong docker network.
const baseUrl = () => (process.env.NARRATION_SERVICE_URL || '').replace(/\/+$/, '');

export const enabled = () => Boolean(baseUrl());

async function call(path, body, { timeoutMs = 60000 } = {}) {
  const base = baseUrl();
  if (!base) throw new Error('NARRATION_SERVICE_URL chưa cấu hình');
  const response = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `narration-service HTTP ${response.status}`);
  return data;
}

export const translatePoi = async (payload, language) => {
  const data = await call('/translate', { payload, language }, { timeoutMs: 40000 });
  if (!data?.title || !data?.narration_text) throw new Error('narration-service trả dữ liệu không hợp lệ');
  return data;
};

export const tts = async (text, file, lang) => {
  const data = await call('/tts', { text, file, lang }, { timeoutMs: 120000 });
  if (!data?.file) throw new Error('narration-service không trả tên file');
  return data.file;
};

export const health = async () => {
  const base = baseUrl();
  if (!base) return { ok: false, reason: 'chưa cấu hình' };
  try {
    const response = await fetch(`${base}/health`, { signal: AbortSignal.timeout(3000) });
    return { ok: response.ok, status: response.status };
  } catch (error) {
    return { ok: false, reason: error.message };
  }
};

export default { enabled, translatePoi, tts, health };
