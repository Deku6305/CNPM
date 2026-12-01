import express from 'express';
import multer from 'multer';
import { requireRole } from '../auth.js';
import controller from '../controllers/adminController.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

router.use(requireRole('admin'));

router.get('/revenue', controller.getRevenue);
router.get('/stats', controller.getStats);
router.get('/listens', controller.getListens);
router.get('/listens/history', controller.listensHistory);
router.get('/analytics', controller.analytics);
router.get('/translations', controller.getTranslations);
router.get('/jobs', controller.getJobs);

// POI CMS
router.get('/pois', controller.getAllPois);
router.post('/pois', controller.createPoi);
router.get('/pois/:id', controller.getPoi);
router.put('/pois/:id', controller.updatePoi);
router.delete('/pois/:id', controller.deletePoi);

// Audio
router.get('/audio', controller.listAudio);
router.delete('/audio/:file', controller.deleteAudio);
router.post('/pois/:id/audio/:lang/regenerate', controller.regenerateAudio);

// Upload ảnh / file audio
router.post('/uploads', upload.single('file'), controller.upload);

// Tours
router.get('/tours', controller.listTours);
router.post('/tours', controller.createTour);
router.put('/tours/:id', controller.updateTour);
router.put('/tours/:id/stops', controller.setTourStops);
router.delete('/tours/:id', controller.deleteTour);

export default router;
