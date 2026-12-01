// Nghiệp vụ phía khách: heartbeat, ghi lượt nghe, tuyến GPS ẩn danh, lấy thuyết minh (dịch + TTS).
import { db } from '../configs/database.js';
import contentService from './ContentService.js';
import fs from 'fs';
import path from 'path';
import appSessionsRepository from '../repositories/appSessionsRepository.js';
import analyticsRepository from '../repositories/analyticsRepository.js';
import contentRepository from '../repositories/contentRepository.js';
import narrationService from './narrationService.js';
import jobsService from './jobsService.js';
import { LANGUAGES } from '../utils/validate.js';

const language = (value) => (LANGUAGES[value] ? value : 'vi');

export const getLanguages = () => Object.entries(LANGUAGES).map(([code, name]) => ({ code, name }));

export const heartbeat = async ({ deviceId, lang, platform }) => {
  if (!deviceId) throw new Error('deviceId required');
  const id = String(deviceId).slice(0, 64);
  const session = await appSessionsRepository.getAppSessionByDeviceId(id);
  if (session) {
    return appSessionsRepository.updateAppSession(id, { lang, platform, last_seen: new Date() });
  }
  return appSessionsRepository.createAppSession({ device_id: id, lang, platform });
};

export const recordListen = async (poiId, data = {}) => {
  const body = data || {};
  const id = Number(poiId);
  const lang = language(body.lang);
  const source = ['auto', 'manual'].includes(body.source) ? body.source : 'manual';

  // Tự động: bỏ qua nếu cùng thiết bị vừa nghe POI này trong 30 giây
  if (source === 'auto') {
    const recent = await analyticsRepository.recentListen({ poiId: id, lang, deviceId: body.deviceId });
    if (recent) return { duplicate: true, id: recent.id };
  }

  const saved = await analyticsRepository.recordListen({
    poiId: id,
    lang,
    deviceId: body.deviceId,
    source,
    durationMs: body.durationMs,
    completed: body.completed,
    clientId: body.clientId,
  });
  // clientId trùng (app gửi lại) cũng coi như lượt đã ghi
  return saved || { duplicate: true, id: null };
};

export const finishListen = (body = {}) => analyticsRepository.updateListenProgress({
  listenId: Number(body.listenId),
  durationMs: body.durationMs,
  completed: body.completed,
});

export const saveTracks = (deviceId, points) => analyticsRepository.insertTracks(deviceId, points);

const audioUrlFor = (origin, file) => `${origin}/audio/${file}`;

const audioFileExists = (file) => {
  if (!file) return false;
  const name = path.basename(file);
  return fs.existsSync(path.join(narrationService.audioDirectory(), name));
};

/**
 * Trả thuyết minh cho 1 POI theo ngôn ngữ.
 * - Thiếu bản dịch: lấy vi/en làm gốc rồi nhờ narration-service dịch (best effort) và lưu lại.
 * - Thiếu file audio: nhờ narration-service sinh WAV (best effort) và lưu `audio_url`.
 */
export const getNarration = async (poiId, requested, origin) => {
  const lang = language(requested);
  let translation = await contentRepository.getPoiTranslation(poiId, lang);
  let translated = false;

  if (!translation) {
    const source = await contentRepository.getFallbackTranslation(poiId, lang);
    if (!source) throw Object.assign(new Error('Không tìm thấy thuyết minh'), { status: 404 });
    translation = source;

    if (narrationService.available()) {
      if (jobsService.queueEnabled()) {
        // Dịch chạy nền; request này trả bản gốc gần nhất, lần sau sẽ có bản dịch
        await jobsService.enqueueTranslate(poiId, lang).catch((error) => {
          console.warn(`[narration] Không xếp job dịch POI ${poiId} (${lang}):`, error.message);
        });
      } else {
        try {
          const data = await narrationService.translatePoi({
            title: source.title,
            short_description: source.short_description,
            narration_text: source.narration_text,
          }, LANGUAGES[lang]);
          const saved = await contentRepository.upsertPoiTranslation(poiId, lang, {
            title: data.title,
            short: data.short_description,
            narration: data.narration_text,
            autoTranslated: true,
          });
          translation = { ...saved, language_code: lang };
          translated = true;
        } catch (error) {
          console.warn(`[narration] Không dịch được POI ${poiId} sang ${lang}:`, error.message);
        }
      }
    }
  }

  let audioUrl = null;
  // Chỉ sinh audio khi đã có đúng bản dịch của ngôn ngữ được yêu cầu
  if (translation.language_code === lang) {
    if (translation.audio_url && audioFileExists(translation.audio_url)) {
      audioUrl = audioUrlFor(origin, path.basename(translation.audio_url));
    } else if (narrationService.available() && process.env.ENABLE_TTS !== 'false') {
      const file = `poi_${poiId}_${lang}.wav`;
      if (jobsService.queueEnabled()) {
        await jobsService.enqueueTts(poiId, lang).catch((error) => {
          console.warn(`[narration] Không xếp job TTS POI ${poiId} (${lang}):`, error.message);
        });
      } else {
        try {
          const produced = await narrationService.synthesize(translation.narration_text, file, lang);
          await contentRepository.setTranslationAudio(poiId, lang, `/audio/${produced.file}`);
          audioUrl = audioUrlFor(origin, produced.file);
        } catch (error) {
          console.warn(`[narration] Không tạo được audio POI ${poiId} (${lang}):`, error.message);
        }
      }
    }
  }

  return {
    poiId: Number(poiId),
    lang: translation.language_code,
    requestedLang: lang,
    translated,
    title: translation.title,
    short: translation.short_description,
    text: translation.narration_text,
    audioUrl,
  };
};

export const getOrdersByDevice = async (deviceId, lang) => {
    const { rows } = await db.query(
        `SELECT * FROM orders WHERE device_id = $1 AND customer_deleted_at IS NULL
         ORDER BY created_at DESC, id DESC`, [String(deviceId)]
    );
    return rows;
};

// Gỡ khỏi danh sách khách; giữ nguyên đơn đã trả tiền để bảo toàn doanh thu.
// Kiểm tra cả thiết bị sở hữu và mã vé bí mật; không cho xóa đơn của thiết bị khác.
export const deleteCustomerOrder = async (id, { deviceId, qrToken } = {}) => {
    if (!/^[1-9][0-9]*$/.test(String(id)) ||
        typeof deviceId !== 'string' || !deviceId || deviceId.length > 64 ||
        typeof qrToken !== 'string' || !qrToken || qrToken.length > 40) {
        const error = new Error('Thông tin xóa đơn không hợp lệ');
        error.status = 400;
        throw error;
    }
    const { rows } = await db.query(
        `UPDATE orders SET customer_deleted_at = COALESCE(customer_deleted_at, now()),
         status = CASE WHEN status = 'pending' THEN 'cancelled'::order_status ELSE status END
         WHERE id = $1 AND device_id = $2 AND qr_token = $3 RETURNING id`,
        [String(id), deviceId, qrToken]
    );
    if (!rows.length) {
        const error = new Error('Không tìm thấy đơn hàng của thiết bị này');
        error.status = 404;
        throw error;
    }
    return { ok: true, id: rows[0].id };
};

export const createOrder = async (orderData) => {
    try { return await contentService.createOrder(orderData); } catch (error) { throw error; }
};

export default {
  getOrdersByDevice, deleteCustomerOrder, createOrder,
  language, getLanguages, heartbeat, recordListen, finishListen, saveTracks, getNarration,
};
