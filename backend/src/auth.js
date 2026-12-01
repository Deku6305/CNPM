import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev-secret';

const sign = (user) => jwt.sign(
  { id: user.id, role: user.role},
  SECRET,
  { expiresIn: '12h' }
);

const requireRole = (...roles) => (req, res, next) => {
  try {
    const authorization = req.headers.authorization || '';
    const token = authorization.replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn' });
    const payload = jwt.verify(token, SECRET);
    if (!roles.includes(payload.role)) return res.status(403).json({ error: 'Không có quyền truy cập' });
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn' });
  }
};

export { sign, requireRole };
export default { sign, requireRole };
