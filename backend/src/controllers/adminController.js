import adminService from '../services/adminService.js';
import uploadsService from '../services/uploadsService.js';

const fail = (res, error) => res.status(error.status || 400).json({ error: error.message });

const getStats = async (_req, res) => {
  try { res.json(await adminService.getStats()); } catch (error) { fail(res, error); }
};

const getListens = async (_req, res) => {
  try { res.json(await adminService.getListens()); } catch (error) { fail(res, error); }
};

const getAllPois = async (_req, res) => {
  try { res.json(await adminService.getAllPois()); } catch (error) { fail(res, error); }
};

const getPoi = async (req, res) => {
  try { res.json(await adminService.getPoi(req.params.id)); } catch (error) { fail(res, error); }
};

const createPoi = async (req, res) => {
  try { res.status(201).json(await adminService.createPoi(req.body || {})); } catch (error) { fail(res, error); }
};

const updatePoi = async (req, res) => {
  try { res.json(await adminService.updatePoi(req.params.id, req.body || {})); } catch (error) { fail(res, error); }
};

const deletePoi = async (req, res) => {
  try {
    const deleted = await adminService.deletePoi(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Không tìm thấy POI' });
    res.json(deleted);
  } catch (error) { fail(res, error); }
};

// Upload ảnh/audio dùng chung
const upload = async (req, res) => {
  try {
    const kind = req.query.kind === 'audio' ? 'audio' : 'image';
    res.status(201).json(await uploadsService.saveUpload(req.file, kind));
  } catch (error) { fail(res, error); }
};

const listAudio = async (_req, res) => {
  try { res.json(await adminService.listAudio()); } catch (error) { fail(res, error); }
};

const deleteAudio = async (req, res) => {
  try { res.json(await adminService.deleteAudio(req.params.file)); } catch (error) { fail(res, error); }
};

const regenerateAudio = async (req, res) => {
  try { res.json(await adminService.regenerateAudio(Number(req.params.id), req.params.lang)); } catch (error) { fail(res, error); }
};

const listTours = async (_req, res) => {
  try { res.json(await adminService.listTours()); } catch (error) { fail(res, error); }
};

const createTour = async (req, res) => {
  try { res.status(201).json(await adminService.createTour(req.body || {})); } catch (error) { fail(res, error); }
};

const updateTour = async (req, res) => {
  try { res.json(await adminService.updateTour(req.params.id, req.body || {})); } catch (error) { fail(res, error); }
};

const setTourStops = async (req, res) => {
  try { res.json(await adminService.setTourStops(req.params.id, req.body?.stops || [])); } catch (error) { fail(res, error); }
};

const deleteTour = async (req, res) => {
  try {
    const deleted = await adminService.deleteTour(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Không tìm thấy tuyến' });
    res.json(deleted);
  } catch (error) { fail(res, error); }
};

const listensHistory = async (req, res) => {
  try { res.json(await adminService.getListensHistory(req.query)); } catch (error) { fail(res, error); }
};

const analytics = async (req, res) => {
  try { res.json(await adminService.getAnalytics(req.query)); } catch (error) { fail(res, error); }
};

const getTranslations = async (_req, res) => {
  try { res.json(await adminService.getTranslations()); } catch (error) { fail(res, error); }
};

const getJobs = async (_req, res) => {
  try { res.json(await adminService.getJobs()); } catch (error) { fail(res, error); }
};

const getRevenue = async (req, res) => {
  try {
    res.json(await adminService.getRevenue(req.query.days));
  } catch (error) { res.status(400).json({ error: error.message }); }
};

export default {
  getRevenue,
  getStats, getListens, getAllPois, getPoi, createPoi, updatePoi, deletePoi,
  upload, listAudio, deleteAudio, regenerateAudio,
  listTours, createTour, updateTour, setTourStops, deleteTour,
  listensHistory, analytics, getTranslations, getJobs,
};
