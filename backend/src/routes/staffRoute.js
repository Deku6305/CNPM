import express from 'express';

const router = express.Router();
import { requireRole } from '../auth.js';
import controller from '../controllers/staffController.js';

router.use(requireRole('staff', 'admin'));
router.get('/orders', controller.getAllOrders);
router.post('/orders/:id/confirm-payment', controller.confirmPayment);
router.post('/orders/:id/cancel', controller.cancelOrder);
router.post('/checkin', controller.checkin);

export default router;
