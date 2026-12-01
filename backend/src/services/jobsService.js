// Hàng đợi job: dịch bản dịch thiếu và tổng hợp TTS chạy nền qua narration-service.
// API chỉ enqueue rồi trả ngay; worker (src/jobs/worker.js) xử lý tuần tự.
import fs from 'fs';
import path from 'path';
import jobsRepository from '../repositories/jobsRepository.js';
import contentRepository from '../repositories/contentRepository.js';
import narrationService from './narrationService.js';
import { LANGUAGES } from '../utils/validate.js';

export const queueEnabled = () => process.env.ENABLE_JOB_QUEUE !== 'false';

export const enqueueTranslate = (poiId, lang) => jobsRepository.enqueue({
  type: 'poi.translate',
  payload: { poiId: Number(poiId), lang },
  dedupeKey: `translate:${poiId}:${lang}`,
  maxAttempts: 3,
});

export const enqueueTts = (poiId, lang) => jobsRepository.enqueue({
  type: 'poi.tts',
  payload: { poiId: Number(poiId), lang },
  dedupeKey: `tts:${poiId}:${lang}`,
  maxAttempts: 5,
});

const handlers = {
  'poi.translate': async ({ poiId, lang }) => {
    if (!LANGUAGES[lang]) throw new Error(`Ngôn ngữ không hỗ trợ: ${lang}`);
    const existing = await contentRepository.getPoiTranslation(poiId, lang);
    if (existing) return;
    const source = await contentRepository.getFallbackTranslation(poiId, lang);
    if (!source) throw new Error(`POI ${poiId} không có bản gốc để dịch`);
    if (!narrationService.available()) throw new Error('Chưa cấu hình Gemini/narration-service');
    const data = await narrationService.translatePoi({
      title: source.title,
      short_description: source.short_description,
      narration_text: source.narration_text,
    }, LANGUAGES[lang]);
    await contentRepository.upsertPoiTranslation(poiId, lang, {
      title: data.title,
      short: data.short_description,
      narration: data.narration_text,
      autoTranslated: true,
    });
    await enqueueTts(poiId, lang);
  },

  'poi.tts': async ({ poiId, lang }) => {
    if (!LANGUAGES[lang]) throw new Error(`Ngôn ngữ không hỗ trợ: ${lang}`);
    const translation = await contentRepository.getPoiTranslation(poiId, lang);
    if (!translation) throw new Error(`POI ${poiId} chưa có bản dịch ${lang}`);
    if (!narrationService.available()) throw new Error('Chưa cấu hình Gemini/narration-service');
    const directory = narrationService.audioDirectory();
    if (translation.audio_url && fs.existsSync(path.join(directory, path.basename(translation.audio_url)))) return;
    const file = `poi_${poiId}_${lang}.wav`;
    const produced = await narrationService.synthesize(translation.narration_text, file, lang);
    await contentRepository.setTranslationAudio(poiId, lang, `/audio/${produced.file}`);
  },
};

export const getStats = () => jobsRepository.stats();

export const processOne = async () => {
  const job = await jobsRepository.pickJob();
  if (!job) return null;
  try {
    const handler = handlers[job.type];
    if (!handler) throw new Error(`Loại job không hỗ trợ: ${job.type}`);
    await handler(job.payload || {});
    await jobsRepository.markDone(job.id);
    return { id: job.id, type: job.type, status: 'done' };
  } catch (error) {
    const retry = job.attempts < job.maxAttempts;
    await jobsRepository.markFailed({ id: job.id, error: error.message, retry, delaySec: job.attempts * 30 });
    console.warn(`[jobs] ${job.type} #${job.id} lỗi (${retry ? 'thử lại' : 'bỏ'}):`, error.message);
    return { id: job.id, type: job.type, status: retry ? 'pending' : 'failed', error: error.message };
  }
};

// Chạy liên tục: hết job sẵn sàng thì chờ intervalMs rồi thử lại
export const startWorker = ({ intervalMs = Number(process.env.JOB_QUEUE_INTERVAL_MS) || 3000 } = {}) => {
  let stopped = false;
  let timer = null;
  let running = false;
  let cycles = 0;

  const tick = async () => {
    if (stopped || running) return;
    running = true;
    try {
      if (cycles++ % 20 === 0) await jobsRepository.requeueStale();
      while (!stopped) {
        const result = await processOne();
        if (!result) break;
      }
    } catch (error) {
      console.warn('[jobs] vòng lặp lỗi:', error.message);
    } finally {
      running = false;
      if (!stopped) timer = setTimeout(tick, intervalMs);
    }
  };

  tick();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
};

export default {
  queueEnabled, enqueueTranslate, enqueueTts, getStats, processOne, startWorker,
};
