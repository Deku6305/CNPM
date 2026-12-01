import gemini from '../gemini.js';
import publicService from '../services/publicService.js';
import contentService from '../services/ContentService.js';

const originOf = (req) => `${req.get('x-forwarded-proto') === 'https' ? 'https' : req.protocol}://${req.get('host')}`;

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

const getAllServices = async (req, res) => {
  try {
    const services = await contentService.listServices(req.query.lang);
    res.json({
      services,
      bankInfo: process.env.BANK_INFO || "Vietcombank - 0123456789 - CHUA LINH UNG",
    });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const createOrder = async (req, res) => {
  try {
    const order = await publicService.createOrder(req.body || {});
    if (!order) return res.status(404).json({ error: "Dịch vụ không tồn tại" });
    res.status(201).json({ order, bankInfo: process.env.BANK_INFO || "" });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const getOrdersByDevice = async (req, res) => {
  try {
    const orders = req.query.deviceId
      ? await publicService.getOrdersByDevice(req.query.deviceId, req.query.lang)
      : [];
    res.json(orders);
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const deleteCustomerOrder = async (req, res) => {
  try {
    const result = await publicService.deleteCustomerOrder(req.params.id, req.body || {});
    res.json(result);
  } catch (error) {
    res.status(error.status || 500).json({ error: error.message });
  }
};

const chat = async (req, res) => {
  try {
    const { message, history, lang } = req.body || {};
    if (!message?.trim()) return res.status(400).json({ error: "Empty message" });
    if (!gemini.enabled()) return res.status(503).json({ error: "Chatbot chưa được cấu hình GEMINI_API_KEY ở backend." });
    const reply = await gemini.chat({
      system: `You are a friendly multilingual guide for Linh Ung Pagoda. Answer in ${contentService.LANGUAGES[lang] || "the user language"}.`,
      message: String(message).slice(0, 1000),
      history: Array.isArray(history) ? history.slice(-8) : [],
    });
    res.json({ reply });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const route = async (req, res) => {
  try {
    const points = String(req.query.points || "").split(";").map((point) => point.split(",").map(Number));
    if (points.length < 2 || points.some((point) => point.length !== 2 || point.some(Number.isNaN)))
      return res.status(400).json({ error: "points=lat,lng;lat,lng" });
    const distance = points.slice(1).reduce((total, point, index) => {
      const previous = points[index];
      const lat = (point[0] - previous[0]) * 111000;
      const lng = (point[1] - previous[1]) * 111000;
      return total + Math.sqrt(lat * lat + lng * lng);
    }, 0);
    res.json({
      provider: "straight-line",
      distance,
      duration: distance / 1.3,
      coordinates: points.map(([latitude, longitude]) => ({ latitude, longitude })),
    });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

export default {
  getAllServices, createOrder, getOrdersByDevice, deleteCustomerOrder, chat, route,
  getLanguages, heartbeat, getAllPois, getAllTours, sync,
  recordListen, finishListen, saveTracks, getNarration,
};
