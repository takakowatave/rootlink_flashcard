'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { MdArrowBackIosNew } from 'react-icons/md'
import ModalShell from '@/components/ModalShell'
import PhrasePageClient from '@/components/PhrasePageClient'
import WordPageClient from '@/components/WordPageClient'
import { phraseIllustrationSrc } from '@/lib/phraseIllustration'
import { supabase } from '@/lib/supabaseClient'
import type { WordDetailEntry } from '@/lib/wordDetailStack'
import type { SavedWordDictionary } from '@/types/Dictionary'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'

type PhraseSenseRow = {
  sense_id: string
  meaning_ja: string | null
  meaning_en: string | null
  explanation_ja: string | null
  explanation_en: string | null
  example_en: string | null
  example_ja: string | null
}

type PhraseCardRow = {
  id: string
  phrase: string
  meaning_ja: string | null
  meaning_en: string | null
  explanation_ja: string | null
  explanation_en: string | null
  example_en: string | null
  example_ja: string | null
  type: string | null
  register: string | null
  locale: string | null
  senses: PhraseSenseRow[] | null
  us_equivalent: string | null
}

/** 左上に「戻る」だけが付くモーダル。クイズの結果から解説を開くときに使う */
export function BackModal({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  const t = messages[useDisplayLocale()].quizSession
  return (
    <ModalShell
      open
      onClose={onBack}
      headerLeft={
        <button
          onClick={onBack}
          className="flex items-center gap-1 pl-1 pr-3 py-2 rounded-full hover:bg-primary-subtle transition-colors text-gray-500"
        >
          <MdArrowBackIosNew size={18} />
          <span className="text-sm">{t.back}</span>
        </button>
      }
    >
      {children}
    </ModalShell>
  )
}

// クイズから呼ばれる、解説の半モーダル。
// モーダルは単一 slot。関連語チップから遷移するときは stack せず内容を replace する
// (無限 stack は破綻するため)。戻るは常にクイズに 1手で復帰する。
export default function EntryDetailModal({
  entry,
  onBack,
}: {
  entry: WordDetailEntry
  onBack: () => void
}) {
  const locale = useDisplayLocale()
  const t = messages[locale].quizSession
  const phraseCardId = entry.phrase_card_id ?? null
  const [phraseCard, setPhraseCard] = useState<PhraseCardRow | null>(null)
  const [phraseLoading, setPhraseLoading] = useState(false)

  useEffect(() => {
    if (!phraseCardId) {
      setPhraseCard(null)
      setPhraseLoading(false)
      return
    }
    let cancelled = false
    setPhraseLoading(true)
    setPhraseCard(null)
    supabase
      .from('phrase_cards')
      .select('id, phrase, meaning_ja, meaning_en, explanation_ja, explanation_en, example_en, example_ja, type, register, locale, senses, us_equivalent')
      .eq('id', phraseCardId)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        setPhraseCard((data as PhraseCardRow | null) ?? null)
        setPhraseLoading(false)
      })
    return () => { cancelled = true }
  }, [phraseCardId])

  // 単語の辞書データを持たずに開かれたとき（瞬間英作文）は、ここで取りに行く
  const wordToLoad = !phraseCardId && !entry.dictionary ? entry.word : null
  const [loadedWord, setLoadedWord] = useState<{ word: string; dictionary: SavedWordDictionary | null } | null>(null)

  useEffect(() => {
    if (!wordToLoad) return
    let cancelled = false
    supabase
      .from('words')
      .select('dictionary_cache!inner(payload)')
      .eq('word', wordToLoad)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        const cache = data?.dictionary_cache as { payload: SavedWordDictionary } | { payload: SavedWordDictionary }[] | undefined
        const row = Array.isArray(cache) ? cache[0] : cache
        setLoadedWord({ word: wordToLoad, dictionary: row?.payload ?? null })
      })
    return () => { cancelled = true }
  }, [wordToLoad])

  const wordLoading = wordToLoad !== null && loadedWord?.word !== wordToLoad

  return (
    <BackModal onBack={onBack}>
      <div key={phraseCardId ?? entry.word}>
        {phraseCardId ? (
          phraseLoading || !phraseCard ? (
            <div className="p-6 text-sm text-muted">{t.loading}</div>
          ) : (
            <PhrasePageClient card={phraseCard} illustrationSrc={phraseIllustrationSrc(phraseCard.id)} embedded />
          )
        ) : wordLoading ? (
          <div className="p-6 text-sm text-muted">{t.loading}</div>
        ) : (
          <WordPageClient
            word={entry.word}
            dictionary={entry.dictionary ?? loadedWord?.dictionary ?? null}
            savedId={undefined}
            initialPinnedSenseId={entry.pinned_sense_id ?? null}
            noCard
          />
        )}
      </div>
    </BackModal>
  )
}
