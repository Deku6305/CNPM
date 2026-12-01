import express from 'express';
import controller from '../controllers/publicController.js';

const router = express.Router();

router.get('/languages', controller.getLanguages);
router.post('/sessions/heartbeat', controller.heartbeat);

router.get('/pois', controller.getAllPois);
router.get('/pois/:id/narration', controller.getNarration);
router.post('/pois/:id/listen', controller.recordListen);
router.post('/listens/:id/finish', controller.finishListen);

router.get('/tours', controller.getAllTours);

// Gói offline + tuyến GPS ẩn danh
router.get('/sync', controller.sync);
router.post('/tracks', controller.saveTracks);

export default router;
