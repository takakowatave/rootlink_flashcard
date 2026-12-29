import { supabase } from './supabaseClient'

export type Plan = 'premium' | 'free'

const CHUNK = 200

/** words のうち、プレミアムのデッキに入っている語を返す (無料プランの出題から外すため) */
export async function fetchPremiumDeckWords(words: string[]): Promise<Set<string>> {
  const chunks: string[][] = []
  for (let i = 0; i < words.length; i += CHUNK) chunks.push(words.slice(i, i + CHUNK))
  const results = await Promise.all(
    chunks.map((chunk) =>
      supabase
        .from('deck_words')
        .select('word, decks!inner(is_premium)')
        .in('word', chunk)
        .eq('decks.is_premium', true)
        .limit(2000),
    ),
  )
  return new Set(results.flatMap(({ data }) => ((data ?? []) as { word: string }[]).map((r) => r.word)))
}
