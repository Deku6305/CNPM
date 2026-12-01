import express from 'express';
import { requireRole } from '../auth.js';
import { visitorSessions } from '../services/visitorSessions.js';
const router = express.Router();
const noCache = (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); };
export const requireVisitor = (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!visitorSessions.status(req.get('X-Visitor-Token'))) {
    return res.status(401).json({ code: 'VISITOR_EXPIRED', error: 'Phiên tham quan đã hết hạn. Vui lòng quét mã QR mới.' });
  }
  next();
};
router.post('/issue', noCache, requireRole('admin'), (_req, res) => res.status(201).json(visitorSessions.issue()));
router.post('/redeem', noCache, (req, res) => {
  const result = visitorSessions.redeem(req.body?.code);
  if (!result) return res.status(410).json({ error: 'Mã QR đã dùng, hết hạn hoặc không hợp lệ. Vui lòng quét mã mới.' });
  res.json(result);
});
router.get('/status', noCache, requireVisitor, (req, res) => {
  const result = visitorSessions.status(req.get('X-Visitor-Token'));
  if (!result) return res.status(401).json({ code: 'VISITOR_EXPIRED', error: 'Phiên đã hết hạn.' });
  res.json(result);
});
export default router;
