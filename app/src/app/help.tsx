import Ionicons from '@expo/vector-icons/Ionicons';

import { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { Button, Card, H1, H2, Screen, T } from '@/components/ui';
import { api, type Limits } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { APP_VERSION, contactSupport, supportAvailable } from '@/lib/support';
import { C } from '@/lib/theme';
import { canBuy } from '@/lib/store';
import { goBack } from '@/lib/nav';



export default function Help() {
  const { session, profile } = useAuth();
  const [limits, setLimits] = useState<Limits | null>(null);
  useEffect(() => { api.limits().then(setLimits).catch(() => {}); }, []);
  const freeQ = limits?.free_daily_questions ?? 30;
  const freeT = limits?.free_daily_tutor ?? 3;
  const premT = limits?.premium_daily_tutor ?? 50;
  const isParent = profile?.role === 'parent';
  const store = Platform.OS === 'ios'
    ? 'iPhone「設定」→ 最上方你的名字 → 訂閱項目'
    : 'Google Play 商店 → 右上角頭像 → 付款和訂閱 → 訂閱';

  const allFaqs: { q: string; a: string }[] = [
    ...(isParent ? [
      { q: '怎麼看孩子的學習狀況？', a: '請孩子打開 App →「我的」，把 8 碼邀請碼告訴你，在家長首頁輸入就能看到每週練習天數、答對率與較弱的單元。家長看不到孩子和小老師的對話內容。' },
      { q: '可以每週提醒我看週報嗎？', a: '可以。到「我的」打開「每週學習摘要提醒」，每週日晚上 8 點會提醒你。' },
    ] : []),
    { q: '連勝怎麼算？', a: '每天答滿 5 題（答對答錯都算）就保住連勝。連續好幾天都有達成，火焰數字就會一直增加。' },
    { q: '保護卡是什麼？', a: '某一天忘了練習時，會自動用 1 張保護卡幫你保住連勝。註冊送 2 張，每連勝 7 天再送 1 張，最多存 5 張。' },
    { q: 'XP 和等級是什麼？', a: '答對 1 題得 10 XP，錯題「畢業」（弄懂後隔一段時間再考也答對）再得 30 XP。XP 累積越多等級越高（Lv2 要 100 XP、Lv5 要 1000 XP），升級會換新稱號：小種子 → 發芽新手 → 小樹苗 → 勤學綠葉 → 含苞學者 → 開花達人 → 學習大樹 → 智慧森林 → 傳說花神。' },
    { q: '魔物夥伴是什麼？', a: '每個單元住著一種魔物夥伴（五科各 4 種，共 20 種）。打贏世界地圖的領地戰、或把錯題弄懂（淨化），都能收服牠。夥伴有自己的經驗值：在隊伍裡答對同科的題目每題 +5、淨化一道錯題 +30、打贏領地 +20，經驗 60 進化成體、200 覺醒。在「圖鑑 → 夥伴」可以排出戰隊伍，最多 3 隻；題目和隊伍裡的夥伴同科時，夥伴會在勇者攻擊後追擊。' },
    { q: '勇者可以換嗎？', a: '有 8 位勇者可以選，選中的勇者會站在大廳陪你修煉，答錯時也由他用自己的方式發動「心眼」給提示。在大廳按「更換角色」隨時可以換。' },
    { q: '許願池怎麼用？', a: '在「我的」打開「許願池」，寫下願望（例如週末多玩 1 小時手機）並選一個修煉目標，送給爸媽核准。核准後開始計算進度，達成時爸媽會在家長端看到並幫你兌現。家長要先用你的邀請碼綁定帳號。' },
    { q: '答錯時跳出的「心眼」是什麼？', a: '答錯時主角會先給你一個提示，不直接公布答案。你可以「再挑戰一次」，第二次答對加 3 XP；也可以直接看解析。不管有沒有答對，這題都會變成野生魔物收進圖鑑，之後複習再把牠淨化。' },
    { q: '體力是什麼？', a: '大廳上方的體力就是今天還能練的題數：免費版每天有固定題數，隔天補滿；完整版沒有限制。' },
    { q: '段考魔王怎麼打？', a: '每塊大陸頂端的「魔王城」（地圖最上面），選科目後每個段考的「挑戰魔王」就是 Boss 戰：每答對 1 題魔王扣 1 滴血，答錯你會掉 1 顆愛心（愛心掉光也能繼續作答）。結算時答對 9 成以上三顆星、7 成兩顆星、5 成一顆星。每個魔王第一次拿到三顆星會送 1 張保護卡（保護卡最多 5 張，一天最多送 1 張；有選難度的挑戰不列入紀錄）。' },
    { q: '成就徽章怎麼拿？', a: '「我的 → 成就徽章」裡有連勝、答題、淨化、熟練、魔王、等級、夥伴七類徽章，達成目標就會自動點亮，沒達成的也看得到還差多少。' },
    { q: '本週排行怎麼排？', a: '比的是這週（星期一到星期日）得到的 XP，每週一重新開始，國中、國小分開排。排行榜只顯示植物代號（例如「向日葵0427」）和等級，不會出現暱稱。不想出現在排行榜，可以在排行榜頁面最下方關掉。' },
    { q: '野生魔物（錯題本）怎麼運作？', a: '答錯的題目會變成那個單元夥伴的「野生版」，收進「圖鑑 → 野生魔物」：紅燈「狂暴中」是還沒弄懂、黃燈「已削弱」是複習中、綠燈「已淨化」是畢業了。找小老師弄懂、答對相似題後，會在 1 天、3 天、7 天後各再考你一次，都答對就淨化：那種夥伴 +30 經驗，還沒收服的直接收服。已佔領的領地有野生魔物該複習時，地圖上會顯示「入侵」。' },
    { q: '看廣告可以換什麼？', a: '免費版才有。題數用完時看廣告今天多 10 題、一輪結束看廣告讓這一輪的 XP 加倍、小老師用完看廣告多 1 次。每種每天最多 2 次、全部加起來每天最多 5 次，都是你自己按才會播。完整版沒有廣告。' },
    { q: '錯題小老師是什麼？', a: `AI 小老師會一步一步引導你想，不會直接給答案。免費版每天 ${freeT} 次（看廣告每天最多再多 2 次），完整版每天 ${premT} 次。AI 可能會講錯，以課本為準，看到錯誤請按小老師右上角「回報」。` },
    { q: '國小生可以用嗎？', a: '可以。首次設定或「我的」選五年級或六年級，就會切換成國小版：有國語、數學、自然、社會（五上～六下），每單元有簡單、中等、困難三種題目，魔王城分期中考、期末考兩個魔王，一樣有錯題本、完整詳解和小老師（會用國小生聽得懂的說法）。升上七年級後改選七年級，就會換成國中五科與會考模擬考。' },
    { q: '會考模擬考怎麼用？', a: '到地圖最上面的「魔王城」，選「會考模擬考」，選科目後計時作答，題數和時間跟會考一樣（免費版可以考迷你 10 題）。作答中不公布答案，交卷後看分數、各單元表現和錯題解析，成績會記錄下來畫成進步曲線，家長端也看得到。' },
    { q: '英語聽力怎麼練？', a: '英語的「聽力」單元和模擬考的「英語聽力」會用手機語音朗讀題目，建議戴耳機。每題可以重複播放或慢速播放，作答後會顯示聽力原文。聽不到聲音時，請確認手機沒有開靜音、音量有調大。' },
    { q: '免費版和完整版差在哪？', a: `免費版每天可以練 ${freeQ} 題、小老師 ${freeT} 次；完整版題數不限、小老師每天 ${premT} 次、沒有廣告。` },
    { q: '段考全校前三名怎麼免費使用？', a: '到「我的 → 方案」按「全校前三名免費申請」上傳成績單或獎狀照片（請遮住姓名與學號），審核通過就能免費使用到學期結束。' },
    { q: '要怎麼取消訂閱？', a: `訂閱由 ${Platform.OS === 'ios' ? 'App Store' : 'Google Play'} 管理：${store}，找到「勇敢學吧」取消。刪除 App 或刪除帳號都不會自動取消訂閱。` },
    { q: '換了手機，完整版會不見嗎？', a: '用同一個帳號登入即可。若是訂閱，可以在升級頁按「恢復購買」重新同步。' },
    { q: '怎麼改年級、課本版本或每日練習的科目？', a: '年級和每日練習科目在「我的」修改；課本版本在地圖最上面的「魔王城」選好科目後，在上方選康軒、南一或翰林。' },
    { q: '題目和我的課本不一樣？', a: '會考不分版本，題目各版本通用。章節對照整理自各校公開的教學進度表，如果和你的課本不同，以課本為準，也歡迎寫信告訴我們。' },
  ];
  // iPhone 版沒有 App 內購買時（canBuy=false），不提完整版、訂閱與前三名免費開通，避免審核認為有買不到的付費功能（Guideline 3.1.1）
  const HIDE_ON_IOS = ['免費版和完整版差在哪？', '段考全校前三名怎麼免費使用？', '要怎麼取消訂閱？', '換了手機，完整版會不見嗎？'];
  const IOS_TEXT: Record<string, string> = {
    '體力是什麼？': '大廳上方的體力就是今天還能練的題數：每天有固定題數，隔天補滿。',
    '看廣告可以換什麼？': '題數用完時看廣告今天多 10 題、一輪結束看廣告讓這一輪的 XP 加倍、小老師用完看廣告多 1 次。每種每天最多 2 次、全部加起來每天最多 5 次，都是你自己按才會播。',
    '錯題小老師是什麼？': `AI 小老師會一步一步引導你想，不會直接給答案。每天 ${freeT} 次（看廣告每天最多再多 2 次）。AI 可能會講錯，以課本為準，看到錯誤請按小老師右上角「回報」。`,
  };
  const faqs = canBuy ? allFaqs : allFaqs
    .filter((f) => !HIDE_ON_IOS.includes(f.q))
    .map((f) => ({ ...f, a: (IOS_TEXT[f.q] ?? f.a).replace('（免費版可以考迷你 10 題）', '（可以考迷你 10 題）') }));
  const [open, setOpen] = useState<number | null>(null);

  return (
    <Screen edges={['top', 'bottom']}>
      <Pressable accessibilityRole="button" accessibilityLabel="返回" onPress={() => goBack()}
        style={{ width: 44, height: 44, justifyContent: 'center' }}>
        <Ionicons name="chevron-back" size={26} color={C.ink} />
      </Pressable>
      <H1>使用說明與常見問題</H1>

      <Card style={{ gap: 0, paddingVertical: 4 }}>
        {faqs.map((f, i) => (
          <View key={f.q} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} aria-expanded={open === i}
              onPress={() => setOpen(open === i ? null : i)}
              style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 }}>
              <T weight="700" style={{ flex: 1 }}>{f.q}</T>
              <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={C.muted} />
            </Pressable>
            {open === i ? <T size={14} color={C.inkSoft} style={{ paddingBottom: 12 }}>{f.a}</T> : null}
          </View>
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <H2>還是有問題？</H2>
        {supportAvailable ? (
          <>
            <T size={14} color={C.inkSoft}>寫信給我們，通常 2 個工作天內回覆。信裡會自動附上 App 版本，方便我們查詢。</T>
            <Button title="寫信給客服" onPress={() => contactSupport(session?.user.id)} />
            <Button title="回報 App 問題（Bug）" kind="secondary" onPress={() => contactSupport(session?.user.id, '問題回報')} />
          </>
        ) : (
          <T size={14} color={C.muted}>客服信箱設定中。</T>
        )}
      </Card>
      <T size={12} color={C.faint} style={{ textAlign: 'center' }}>勇敢學吧 v{APP_VERSION}</T>
    </Screen>
  );
}
