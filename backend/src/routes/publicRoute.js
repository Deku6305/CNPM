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

router.get('/services', controller.getAllServices);
router.post('/orders', controller.createOrder);
router.get('/orders', controller.getOrdersByDevice);
router.delete('/orders/:id', controller.deleteCustomerOrder);
router.post('/chat', controller.chat);
router.get('/route', controller.route);

export default router;
