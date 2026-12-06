import { Stack, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button, Card, H1, Loading, Screen, T } from '@/components/ui';
import { WebDialogHost } from '@/components/web-dialog';
import { setAnalyticsUser, track, trackScreen } from '@/lib/analytics';
import { AuthProvider, useAuth } from '@/lib/auth';
import { Sentry } from '@/lib/sentry';
import { initSound } from '@/lib/sound';
import { isConfigured } from '@/lib/supabase';
import { C } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { session, profile, loading, profileError, refreshProfile, signOut } = useAuth();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);
  useEffect(() => { initSound(); }, []);
  // 使用數據：登入後才記錄；每次打開 App 記一次 app_open，畫面切換記 screen
  const pathname = usePathname();
  const uid = session?.user.id ?? null;
  useEffect(() => {
    setAnalyticsUser(!!uid);
    if (uid) track('app_open');
  }, [uid]);
  useEffect(() => { if (uid && pathname) trackScreen(pathname); }, [uid, pathname]);

  if (!isConfigured) return <SetupNeeded />;
  if (!loading && session && !profile && profileError) {
    return <OfflineScreen onRetry={refreshProfile} onSignOut={signOut} />;
  }
  if (loading || (session && !profile)) {
    return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}><Loading /></View>;
  }

  const signedIn = !!session;
  const needsOnboarding = signedIn && profile?.role === 'student' && !profile.grade;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={needsOnboarding}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !needsOnboarding}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="quiz" options={{ gestureEnabled: false }} />
        <Stack.Screen name="tutor" />
        <Stack.Screen name="top-three" />
        <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
        <Stack.Screen name="help" />
        <Stack.Screen name="mock-exam" options={{ gestureEnabled: false }} />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="badges" />
        <Stack.Screen name="wishes" />
        <Stack.Screen name="heroes" />
        <Stack.Screen name="trials" />
        <Stack.Screen name="shop" />
      </Stack.Protected>
    </Stack>
  );
}

/**
 * 畫面在繪製時出錯的最後一道防線（Expo Router 的 ErrorBoundary 慣例）。
 * 放在最上層的 _layout，所以底下任何一頁出錯都會接到這裡，不會變成一片白畫面。
 * 注意：只接得到「繪製時」的錯誤；按鈕事件、async、setTimeout 裡的錯誤不會進來。
 * 這裡不用 Screen（它需要 SafeAreaProvider），因為出錯時外層可能還沒掛上。
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const [busy, setBusy] = useState(false);
  // 回報給 Sentry：沒設定 DSN 時這行不會做任何事
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 16 }}>
      <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', gap: 12 }}>
        <H1>這一頁出了點問題</H1>
        <Card style={{ gap: 12 }}>
          <T>不是你的錯，練習紀錄都有存起來。按下面的按鈕再試一次就好。</T>
          <Button title="再試一次" loading={busy} onPress={async () => {
            setBusy(true);
            try { await retry(); } finally { setBusy(false); }
          }} />
          <T size={12} color={C.muted}>一直出現的話，請到「我的 → 聯絡客服／意見回饋」告訴我們。</T>
          {__DEV__ ? <T size={12} color={C.muted}>{String(error?.message ?? error)}</T> : null}
        </Card>
      </View>
    </View>
  );
}

function OfflineScreen({ onRetry, onSignOut }: { onRetry: () => Promise<void>; onSignOut: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <H1>連不上網路</H1>
      <Card style={{ gap: 12 }}>
        <T>讀取資料失敗，可能是網路不穩。確認連線後再試一次。</T>
        <Button title="再試一次" loading={busy} onPress={async () => {
          setBusy(true);
          try { await onRetry(); } finally { setBusy(false); }
        }} />
        <Button title="登出" kind="secondary" onPress={() => { onSignOut(); }} />
      </Card>
    </Screen>
  );
}

function SetupNeeded() {
  return (
    <Screen>
      <H1>還差一步設定</H1>
      <Card style={{ gap: 8 }}>
        <T>App 還沒有連上後端。請在 app 資料夾建立 .env 檔，填入：</T>
        <T weight="700">EXPO_PUBLIC_SUPABASE_URL</T>
        <T weight="700">EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY</T>
        <T color={C.muted}>詳細步驟請看專案根目錄的 README.md。</T>
      </Card>
    </Screen>
  );
}

// 網頁試用版（EXPO_PUBLIC_DEMO=1）：最上方提示資料只存在這個瀏覽器
const IS_DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <View style={{ backgroundColor: C.night, paddingHorizontal: 12, paddingVertical: 6 }}>
      <T size={12} color="#FFFFFF" style={{ textAlign: 'center' }}>
        試用版・資料只存在這個瀏覽器・小老師為示範回覆（正式版是 AI）・忘記密碼驗證碼輸入任意 6 位數
      </T>
    </View>
  );
}

function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <DemoBanner />
        <RootNavigator />
        <WebDialogHost />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default Sentry.wrap(RootLayout);
