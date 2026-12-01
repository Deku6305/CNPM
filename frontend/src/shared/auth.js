// Phiên đăng nhập cho admin
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setUnauthorizedHandler } from './api';

const Ctx = createContext(null);
const KEY = 'auth_admin';

export function AuthProvider({ children }) {
  const [s, setS] = useState({ admin: null, ready: false });

  useEffect(() => {
    (async () => {
      const a = await AsyncStorage.getItem(KEY);
      setS({ admin: a ? JSON.parse(a) : null, ready: true });
    })();
  }, []);

  // Token hết hạn hoặc JWT_SECRET đổi -> xoá phiên cũ để về trang đăng nhập
  useEffect(() => {
    setUnauthorizedHandler(() => {
      AsyncStorage.removeItem(KEY).catch(() => {});
      setS((x) => (x.admin ? { ...x, admin: null } : x));
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = async (email, password) => {
    const r = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    if (r.user.role !== 'admin') throw new Error('Tài khoản này không có quyền truy cập trang này');
    const v = { token: r.token, user: r.user };
    await AsyncStorage.setItem(KEY, JSON.stringify(v));
    setS((x) => ({ ...x, admin: v }));
  };
  const logout = async () => {
    await AsyncStorage.removeItem(KEY);
    setS((x) => ({ ...x, admin: null }));
  };
  return <Ctx.Provider value={{ ...s, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  return {
    ready: c.ready, session: c.admin, token: c.admin?.token,
    login: (e, p) => c.login(e, p), logout: () => c.logout(),
  };
}

// Giữ tương thích với các chỗ còn gọi useAuth('admin')
export const useAdminAuth = useAuth;
