import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { Banner, Btn, Card, Field, H, Screen } from './ui';
import { C } from './theme';

const DEMO = { admin: 'admin1@demo.com' };

export default function LoginScreen({ role, title }) {
  const router = useRouter();
  const { login } = useAuth(role);
  const [email, setEmail] = useState(DEMO[role]);
  const [password, setPassword] = useState('123456');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true); setErr(null);
    try { await login(email.trim(), password); router.replace(`/${role}`); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                <Ionicons name="shield-checkmark" size={30} color={C.primary} />
              </View>
              <H style={{ textAlign: 'center', marginBottom: 4 }}>{title}</H>
              <Text style={{ textAlign: 'center', color: C.muted }}>Chùa Linh Ứng · Đăng nhập</Text>
            </View>
            <Card>
              <Field label="Email" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" value={email} onChangeText={setEmail} />
              <Field label="Mật khẩu" secureTextEntry={!show} value={password} onChangeText={setPassword} onSubmitEditing={submit}
                right={<Pressable onPress={() => setShow((v) => !v)} hitSlop={8} accessibilityLabel={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                  <Ionicons name={show ? 'eye-off' : 'eye'} size={20} color={C.muted} />
                </Pressable>} />
              {err ? <Banner kind="danger" text={err} /> : null}
              <Btn title="Đăng nhập" loading={busy} onPress={submit} />
            </Card>
            <View style={{ alignItems: 'center', marginTop: 10 }}>
              <Btn small kind="ghost" title="← Về trang khách" onPress={() => router.replace('/user')} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
