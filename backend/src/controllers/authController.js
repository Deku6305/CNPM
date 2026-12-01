import { sign, requireRole } from "../auth.js";
import accountsService from "../services/accountsService.js";

const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: "Thiếu email hoặc mật khẩu" });
    const user = await accountsService.login(email.trim(), password);
    if (!user) return res.status(401).json({ error: "Sai email hoặc mật khẩu" });
    res.json({ token: sign(user), user });
  } catch (error) { console.error("LOGIN ERROR:", error); res.status(400).json({ error: error.message || error.name || "Loi khong xac dinh" }); }
};

const me = async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

export default {
  login,
  me: [requireRole("admin", "staff"), me],
};

