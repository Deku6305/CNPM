import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, Platform } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { api } from './api';
import { Card, SectionTitle } from './ui';
import { C } from './theme';
export default function VisitQR({ token }) {
  const [input, setInput] = useState(Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/user` : '');
  const [qr, setQR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!qr) return;
    const timer = setTimeout(() => setQR(null), Math.max(0, qr.deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [qr]);
  const issue = async () => {
    setBusy(true); setError('');
    try {
      const url = new URL(input.trim());
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('URL website không hợp lệ');
      url.pathname = '/user'; url.search = ''; url.hash = '';
      const result = await api('/api/visitor/issue', { method: 'POST', token });
      url.searchParams.set('qr', result.code);
      setQR({ url: url.toString(), deadline: Date.now() + result.expiresIn * 1000 });
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  return <><SectionTitle title="Tạo mã QR truy cập website" /><Card style={{ alignItems: 'center' }}>
    <Text style={{ color: C.muted, textAlign: 'center', marginBottom: 10 }}>Mỗi QR chỉ dùng một lần. Người dùng có 60 giây kể từ lúc quét. Mã chưa quét hết hạn sau 5 phút hoặc khi tạo mã mới.</Text>
    <TextInput value={input} onChangeText={setInput} placeholder="https://website.trycloudflare.com/user" autoCapitalize="none" keyboardType="url" style={{ width: '100%', borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 11, color: C.text, marginBottom: 10 }} />
    <Pressable disabled={busy} onPress={issue} style={{ backgroundColor: C.primary, padding: 12, borderRadius: 10, opacity: busy ? 0.5 : 1 }}><Text style={{ color: '#fff', fontWeight: '700' }}>{busy ? 'Đang tạo...' : 'Tạo mã QR mới'}</Text></Pressable>
    {qr ? <><View style={{ backgroundColor: '#fff', padding: 16, marginTop: 12 }}><QRCode value={qr.url} size={220} /></View><Text style={{ color: C.muted, marginTop: 8, textAlign: 'center' }}>Mã dùng một lần. Tạo mã mới cho lượt tiếp theo.</Text></> : null}
    {error ? <Text style={{ color: C.danger, marginTop: 8 }}>{error}</Text> : null}
  </Card></>;
}
