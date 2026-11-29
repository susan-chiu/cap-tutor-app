// 題目回報：作答畫面和模擬考解析都用這一個
import { Alert } from 'react-native';

import { track } from '@/lib/analytics';
import { api, errorText } from '@/lib/api';

export function reportQuestion(questionId: string) {
  const send = (note: string) => api.report(questionId, 'question_wrong', note)
    .then(() => { track('question_report', { question: questionId }); Alert.alert('謝謝回報', '老師會盡快檢查這一題。'); })
    .catch((e) => Alert.alert('回報沒有送出', errorText(e)));
  Alert.alert('回報題目', '這題哪裡有問題？', [
    { text: '答案或解析錯了', onPress: () => { send('答案或解析錯了'); } },
    { text: '題目看不懂、有錯字', onPress: () => { send('題目看不懂或有錯字'); } },
    { text: '取消', style: 'cancel' },
  ]);
}
