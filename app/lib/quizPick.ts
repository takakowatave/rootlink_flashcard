import { buildQuizCards, type QuizEntry } from '@/components/QuizSession'
import { fetchWordDictionaries } from '@/lib/supabaseApi'

/**
 * 出題順に並んだ候補の先頭から、カードにできるものを count 件そろえる。
 * 辞書データは出題する分だけ読む (候補は数百〜千語あり、全部読むと数 MB になる)。
 */
export async function pickQuizEntries(ordered: QuizEntry[], count: number): Promise<QuizEntry[]> {
  const picked: QuizEntry[] = []
  let size = count * 2
  for (let i = 0; i < ordered.length && picked.length < count; ) {
    const batch = ordered.slice(i, i + size)
    i += size
    size = 200 // 辞書に無い語が続いたときに、往復を重ねないようまとめて読む
    const dicts = await fetchWordDictionaries(
      batch.filter((e) => !e.phrase_card_id && !e.dictionary).map((e) => e.word),
    )
    const filled = batch.map((e) =>
      e.phrase_card_id || e.dictionary ? e : { ...e, dictionary: dicts.get(e.word) ?? null },
    )
    picked.push(...filled.filter((e) => buildQuizCards([e]).length > 0))
  }
  return picked.slice(0, count)
}
