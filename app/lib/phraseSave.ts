import { supabase } from '@/lib/supabaseClient'

// 表現カードの保存（saved_phrase_cards）の書き込み。どの画面の保存ボタンもここを通す。
// 失敗したときは false を返すので、呼び出し側は画面の状態を変えない。

/** 保存する。すでに保存済みのものはそのまま */
export async function savePhraseCards(userId: string, phraseCardIds: string[]): Promise<boolean> {
  const { error } = await supabase.from('saved_phrase_cards').upsert(
    phraseCardIds.map((phrase_card_id) => ({ user_id: userId, phrase_card_id })),
    { onConflict: 'user_id,phrase_card_id', ignoreDuplicates: true },
  )
  if (error) console.error('表現を保存できませんでした:', error)
  return !error
}

/** 保存をやめる */
export async function unsavePhraseCard(userId: string, phraseCardId: string): Promise<boolean> {
  const { error } = await supabase.from('saved_phrase_cards').delete().eq('user_id', userId).eq('phrase_card_id', phraseCardId)
  if (error) console.error('表現の保存を外せませんでした:', error)
  return !error
}

/** 保存済みの表現カードの id。一覧の画面が親でまとめて読み、各カードに渡す */
export async function fetchSavedPhraseCardIds(userId: string): Promise<string[]> {
  // 1回で返るのは1000行までなので、分けて読む
  const PAGE_SIZE = 1000
  const ids: string[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('saved_phrase_cards')
      .select('phrase_card_id')
      .eq('user_id', userId)
      .order('id')
      .range(from, from + PAGE_SIZE - 1)
    if (error) {
      console.error('保存した表現を読めませんでした:', error)
      return ids
    }
    ids.push(...(data ?? []).map((r) => r.phrase_card_id as string))
    if (!data || data.length < PAGE_SIZE) return ids
  }
}
