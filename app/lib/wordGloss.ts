import { supabase } from './supabaseClient'

export type WordGloss = { ja?: string; en?: string; pos?: string }

type Row = {
  word: string
  dictionary_cache: {
    pos: string | null
    sense: { senseId?: string; definition?: string } | null
    ja: Record<string, { meaning?: string }> | null
  } | null
}

/**
 * 関連語の横に添える短い意味だけを取る。キーは小文字の見出し語。
 * 辞書データの本体 (1 語で数 KB) は読まず、最初の意味だけを DB 側で抜き出す。
 */
export async function fetchWordGlosses(words: string[]): Promise<Map<string, WordGloss>> {
  const out = new Map<string, WordGloss>()
  if (words.length === 0) return out
  const { data } = await supabase
    .from('words')
    .select(
      'word, dictionary_cache!inner(pos:payload->senseGroups->0->>partOfSpeech, sense:payload->senseGroups->0->senses->0, ja:payload->locales->ja->senses)',
    )
    .in('word', words)
    .limit(words.length)
  for (const r of (data ?? []) as unknown as Row[]) {
    const c = r.dictionary_cache
    if (!c) continue
    out.set(r.word.toLowerCase(), {
      pos: c.pos ?? undefined,
      ja: c.ja?.[c.sense?.senseId ?? '']?.meaning?.trim() || undefined,
      en: c.sense?.definition?.trim() || undefined,
    })
  }
  return out
}
