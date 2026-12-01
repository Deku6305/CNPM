import express from 'express';

const router = express.Router();
import controller from '../controllers/authController.js';

// Mật khẩu so khớp bằng pgcrypto (bcrypt) ngay trong DB
router.post('/login', controller.login);
router.get('/me', controller.me);
export default router;
