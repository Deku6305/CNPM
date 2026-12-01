import publicService from '../services/publicService.js';
import contentService from '../services/ContentService.js';

const originOf = (req) => `${req.protocol}://${req.get('host')}`;

const getLanguages = async (_req, res) => {
  try {
    res.json(publicService.getLanguages());
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const heartbeat = async (req, res) => {
  try {
    await publicService.heartbeat(req.body || {});
    res.json({ ok: true });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getAllPois = async (req, res) => {
  try {
    res.json(await contentService.listPois(req.query.lang));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getAllTours = async (req, res) => {
  try {
    res.json(await contentService.listTours(req.query.lang));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

// Gói dữ liệu đầy đủ cho app lưu offline (SQLite/AsyncStorage)
const sync = async (req, res) => {
  try {
    res.json(await contentService.syncBundle(req.query.lang));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const recordListen = async (req, res) => {
  try {
    const saved = await publicService.recordListen(req.params.id, req.body || {});
    res.json({ ok: true, listenId: saved?.id || null, duplicate: Boolean(saved?.duplicate) });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const finishListen = async (req, res) => {
  try {
    const saved = await publicService.finishListen(req.body || {});
    if (!saved) return res.status(404).json({ error: 'Không tìm thấy lượt nghe' });
    res.json({ ok: true });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const saveTracks = async (req, res) => {
  try {
    const { deviceId, points } = req.body || {};
    const inserted = await publicService.saveTracks(deviceId, points);
    res.json({ ok: true, inserted });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getNarration = async (req, res) => {
  try {
    res.json(await publicService.getNarration(Number(req.params.id), req.query.lang, originOf(req)));
  } catch (error) { res.status(error.status || 400).json({ error: error.message }); }
};

export default {
  getLanguages, heartbeat, getAllPois, getAllTours, sync,
  recordListen, finishListen, saveTracks, getNarration,
};
