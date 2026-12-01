import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform, View, Text, ActivityIndicator } from 'react-native';
import { API_URL } from '../config';
import { C } from './theme';
import { clearVisit, getVisitToken, remainingVisitMs, setVisit, setVisitExpiredHandler, visitorClock } from './visitorAccess';
import { stop } from '../user/narrator';
const Context = createContext({ active: false, seconds: 0, checking: true });
let pendingRedemption = null;
const KEY = 'linhung_visit_60_v1';
const stored = () => { try { return window.sessionStorage.getItem(KEY); } catch { return null; } };
const save = (token) => { try { if (token) window.sessionStorage.setItem(KEY, token); else window.sessionStorage.removeItem(KEY); } catch {} };
const words = {
  vi: ['Phiên tham quan đã hết hạn hoặc chưa được cấp', 'Vui lòng quét mã QR mới từ quản trị viên để sử dụng website trong 60 giây.', 'Thời gian tham quan còn lại'],
  en: ['Visit session expired or not granted', 'Scan a new QR code from the administrator for another 60 seconds.', 'Visit time remaining'],
  zh: ['参观会话已过期或未授权', '请扫描管理员提供的新二维码，继续访问60秒。', '剩余参观时间'],
  ko: ['관람 세션이 만료되었거나 승인되지 않았습니다', '관리자의 새 QR 코드를 스캔하여 60초 동안 다시 이용하세요.', '남은 관람 시간'],
};
import { useLang } from './i18n';
export const useVisitorSession = () => useContext(Context);
async function request(endpoint, options = {}) {
  const res = await fetch(`${API_URL}/api/visitor/${endpoint}`, { ...options, cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
export function VisitorSessionProvider({ children }) {
  const [seconds, setSeconds] = useState(0);
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState('');
  const [visitId, setVisitId] = useState(null);
  useEffect(() => {
    let alive = true;
    let busy = false;
    let activeToken = null;
    const expire = () => {
      activeToken = null; clearVisit(); save(null); stop();
      if (alive) { setSeconds(0); setVisitId(null); }
    };
    setVisitExpiredHandler(expire);
    const tick = () => {
      const left = remainingVisitMs();
      if (left <= 0) { if (activeToken || stored()) expire(); else { setSeconds(0); setVisitId(null); } }
      else setSeconds(Math.ceil(left / 1000));
    };
    // QR opens a fresh browser document; remove code from URL after redeem attempt.
    const initialise = async () => {
      if (Platform.OS !== 'web') { setChecking(false); return; }
      busy = true;
      const url = new URL(window.location.href);
      const code = url.pathname.replace(/\/$/, '') === '/user' ? url.searchParams.get('qr') : null;
      let token = stored();
      const startedAt = visitorClock();
      try {
        if (code) {
          expire();
          // Share an in-flight redeem across a React StrictMode effect remount.
          if (pendingRedemption?.code !== code) pendingRedemption = { code, startedAt, promise: request('redeem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }) };
          const pending = pendingRedemption;
          const data = await pending.promise;
          if (!alive) return;
          token = data.accessToken;
          setVisit(token, data.remainingMs, pending.startedAt);
        } else if (token) {
          const data = await request('status', { headers: { 'X-Visitor-Token': token } });
          if (!alive) return;
          setVisit(token, data.remainingMs, startedAt);
        }
        if (token && getVisitToken()) { activeToken = token; save(token); setVisitId(token); tick(); }
        else expire();
      } catch (e) { if (alive) { expire(); setMessage(e.message); } }
      finally {
        busy = false;
        if (alive) {
          if (code) {
            pendingRedemption = null;
            const clean = new URL(window.location.href);
            clean.searchParams.delete('qr');
            window.history.replaceState(window.history.state, '', clean.pathname + clean.search + clean.hash);
          }
          setChecking(false);
        }
      }
    };
    initialise();
    if (Platform.OS !== 'web') return () => { alive = false; setVisitExpiredHandler(null); };
    const timer = setInterval(() => { if (!busy) tick(); }, 200);
    const onFocus = () => { if (!busy) tick(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => { alive = false; clearInterval(timer); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); setVisitExpiredHandler(null); clearVisit(); stop(); };
  }, []);
  return <Context.Provider value={{ active: seconds > 0 && !!getVisitToken(), seconds, checking, message, visitId }}>{children}</Context.Provider>;
}
export function VisitorGate({ children }) {
  const { active, seconds, checking, message } = useVisitorSession();
  const { lang } = useLang();
  const [title, hint, remaining] = words[lang] || words.vi;
  if (checking) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.primary} /></View>;
  if (!active) return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
    <Text style={{ fontSize: 42, marginBottom: 14 }}>⏱</Text>
    <Text style={{ color: C.primary, fontSize: 22, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
    <Text style={{ color: C.text, fontSize: 16, textAlign: 'center', marginTop: 12, maxWidth: 500 }}>{hint}</Text>
    {message && lang === 'vi' ? <Text style={{ color: C.muted, textAlign: 'center', marginTop: 8 }}>{message}</Text> : null}
  </View>;
  return <View style={{ flex: 1 }}><View style={{ padding: 8, backgroundColor: C.primary }}><Text style={{ color: '#fff', fontWeight: '700', textAlign: 'center' }}>{remaining}: {seconds}s</Text></View><View style={{ flex: 1 }}>{children}</View></View>;
}
