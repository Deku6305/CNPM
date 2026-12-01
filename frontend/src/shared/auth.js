// Phiên đăng nhập tách riêng cho admin và staff
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setUnauthorizedHandler } from './api';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [s, setS] = useState({ admin: null, staff: null, ready: false });
  useEffect(() => {
    (async () => {
      const [a, st] = await Promise.all([AsyncStorage.getItem('auth_admin'), AsyncStorage.getItem('auth_staff')]);
      setS({ admin: a ? JSON.parse(a) : null, staff: st ? JSON.parse(st) : null, ready: true });
    })();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((token) => {
      setS((prev) => {
        const next = { ...prev };
        for (const role of ['admin', 'staff']) if (prev[role]?.token === token) {
          AsyncStorage.removeItem('auth_' + role).catch(() => { }); next[role] = null;
        }
        return next;
      });
    });
    return () => setUnauthorizedHandler(null);
  }, []);
  const login = async (role, email, password) => {
    const r = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    if (r.user.role !== role) throw new Error('Tài khoản này không có quyền truy cập trang này');
    const v = { token: r.token, user: r.user, loginAt: new Date().toISOString() };
    await AsyncStorage.setItem('auth_' + role, JSON.stringify(v));
    setS((x) => ({ ...x, [role]: v }));
  };
  const logout = async (role) => {
    await AsyncStorage.removeItem('auth_' + role);
    setS((x) => ({ ...x, [role]: null }));
  };
  return <Ctx.Provider value={{ ...s, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth(role = 'admin') {
  const c = useContext(Ctx);
  return {
    ready: c.ready, session: c[role], token: c[role]?.token,
    login: (e, p) => c.login(role, e, p), logout: () => c.logout(role),
  };
}

export const useAdminAuth = () => useAuth('admin');
