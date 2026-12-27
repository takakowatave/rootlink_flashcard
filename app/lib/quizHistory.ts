import { supabase } from '@/lib/supabaseClient'
import type { QuizResultRow } from '@/lib/quizScope'

const PAGE_SIZE = 1000 // Supabase が 1 回に返す行数の上限
const MAX_PAGES = 20

/**
 * ユーザーの quiz_results を新しい順に全部返す。
 * `.in('word', words)` で絞ると、語数が多いときに URL 長の超過や 1000 行の上限で記録が欠け、
 * 解いたはずの語が「未習得」に戻ってしまうため、語では絞らずページで読む。
 */
export async function fetchQuizHistory(userId: string): Promise<QuizResultRow[]> {
  const rows: QuizResultRow[] = []
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error } = await supabase
      .from('quiz_results')
      .select('word, correct, answered_at')
      .eq('user_id', userId)
      .order('answered_at', { ascending: false })
      .order('id')
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
    if (error) {
      console.error('fetchQuizHistory failed', error)
      break
    }
    rows.push(...((data ?? []) as QuizResultRow[]))
    if ((data ?? []).length < PAGE_SIZE) break
  }
  return rows
}
