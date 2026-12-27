'use client'

import { useState } from 'react'
import DeckClient from '@/decks/[id]/DeckClient'
import { chapterCount } from '@/lib/chapters'
import { buildSpeakingSections } from '@/lib/speaking'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'
import { fetchOwnedDeck, type OwnedDeckData } from '@/lib/supabaseApi'
import { useAuthReload } from '@/lib/useAuthReload'

function countChapters({ deck, entries }: OwnedDeckData): number {
  return entries.some(e => e.speaking)
    ? buildSpeakingSections(entries, 'ja').length
    : chapterCount(entries.length, deck.label)
}

// 本人だけに見えるデッキ。iOS / Android アプリはサーバー側から常に未ログインに見えるので、
// /decks/[id] のような SSR ではなく、端末のログイン状態で読む。
// ほかの人には RLS で行が返らず「見つかりません」になる。
export default function OwnedDeck({ slug, chapter }: { slug: string; chapter?: number }) {
  const locale = useDisplayLocale()
  const t = messages[locale]
  const [data, setData] = useState<OwnedDeckData | 'loading' | 'notFound' | 'failed'>('loading')

  useAuthReload(async (userId, event) => {
    // SIGNED_IN はタブに戻っただけでも来る。クイズ中に読み直して画面が戻らないようにする
    if (event === 'SIGNED_IN' && typeof data === 'object') return
    if (!userId) return setData('notFound')
    try {
      setData((await fetchOwnedDeck(slug, userId)) ?? 'notFound')
    } catch (e) {
      console.error('デッキの読み込みに失敗しました:', e)
      setData('failed')
    }
  })

  if (typeof data === 'string' || (chapter != null && chapter > countChapters(data))) {
    return (
      <p className="py-20 text-center text-gray-400">
        {data === 'loading' ? t.quizSession.loading : data === 'failed' ? t.common.actionFailed : t.deckDetail.notFound}
      </p>
    )
  }
  return (
    <DeckClient
      deck={data.deck}
      initialEntries={data.entries}
      totalWordsHint={data.entries.length}
      chapter={chapter ?? null}
      basePath="/my-decks"
    />
  )
}
