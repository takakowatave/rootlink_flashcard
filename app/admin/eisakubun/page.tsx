import { notFound } from 'next/navigation'
import { checkAdminServer } from '@/lib/adminAuth'
import { createSupabaseServerClient } from '@/lib/supabaseServer'
import type { SpeakingCard } from '@/components/SpeakingDrill'
import EisakubunClient from './EisakubunClient'

// 瞬間英作文（管理者だけ）。layout とページは並行して描画され、layout の 404 だけでは
// ページのデータが応答に混ざるので、ここでも読み込みの前に確かめる。
// 文は Claude との会話から抽出した表現（phrase_cards.source = 'conversation'）の例文。

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false, follow: false } }

export default async function EisakubunPage() {
  const admin = await checkAdminServer()
  if (!admin.ok) notFound()

  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('phrase_cards')
    .select('id, phrase, meaning_ja, example_en, example_ja, example_ja_highlight')
    .eq('source', 'conversation')
    .is('skip_reason', null)
    .not('example_en', 'is', null)
    .not('example_ja', 'is', null)
    .order('created_at', { ascending: false })
    .order('id')
    .limit(500)
  if (error) throw new Error(`瞬間英作文の読み込みに失敗しました: ${error.message}`)

  const cards: SpeakingCard[] = (data ?? []).map(row => ({
    id: row.id,
    phrase: row.phrase,
    meaningJa: row.meaning_ja ?? '',
    exampleEn: row.example_en,
    exampleJa: row.example_ja,
    exampleJaHighlight: row.example_ja_highlight,
  }))

  return <EisakubunClient cards={cards} />
}
