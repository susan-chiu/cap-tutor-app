// 使用數據：記錄看了哪個畫面、做了哪些關鍵動作，存在自己的 Supabase（不用第三方分析服務）。
// 不記作答內容、不記裝置識別碼。失敗就丟掉，絕不影響 App 操作。
import { AppState, Platform } from 'react-native';

import { APP_VERSION } from '@/lib/support';
import { supabase } from '@/lib/supabase';

type Props = Record<string, string | number | boolean | null>;
type Ev = { name: string; screen: string | null; props: Props };

const queue: Ev[] = [];
let currentScreen: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let signedIn = false;

/** 登入狀態改變時呼叫；沒登入時不記錄（後端也需要登入才收） */
export function setAnalyticsUser(isSignedIn: boolean) {
  signedIn = isSignedIn;
  if (!isSignedIn) queue.length = 0;
}

/** 記錄一個事件。name 用小寫英文加底線，例如 quiz_done */
export function track(name: string, props: Props = {}) {
  if (!signedIn || __DEV__) return;
  queue.push({ name, screen: currentScreen, props });
  if (queue.length >= 10) void flush();
  else if (!timer) timer = setTimeout(() => { void flush(); }, 15000);
}

/** 畫面切換時呼叫（_layout 會自動呼叫） */
export function trackScreen(pathname: string) {
  if (pathname === currentScreen) return;
  currentScreen = pathname;
  track('screen');
}

export async function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!queue.length || !signedIn) return;
  const batch = queue.splice(0, 50);
  try {
    await supabase.rpc('log_events', {
      p_events: batch, p_platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web', p_app_ver: APP_VERSION,
    });
  } catch { /* 網路不通就算了，不重送，避免累積 */ }
}

// 切到背景時把剩下的送出去，「最後停在哪個畫面」才算得準
AppState.addEventListener('change', (s) => { if (s === 'background') void flush(); });
