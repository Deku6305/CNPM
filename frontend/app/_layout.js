import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LangProvider } from '../src/shared/i18n';
import { AuthProvider } from '../src/shared/auth';
import { GuideProvider } from '../src/user/guide';
import { VisitorSessionProvider, useVisitorSession } from '../src/shared/VisitorSession';

function VisitGuide({ children }) {
  const { active } = useVisitorSession();
  return <GuideProvider enabled={active}>{children}</GuideProvider>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LangProvider>
        <AuthProvider>
          <VisitorSessionProvider><VisitGuide>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }} />
          </VisitGuide></VisitorSessionProvider>
        </AuthProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}