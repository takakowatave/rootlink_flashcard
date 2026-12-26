'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { DISPLAY_LOCALE_STORAGE_KEY, DISPLAY_LOCALE_EVENT_NAME } from '@/types/DisplayLocale'
import type { DisplayLocale } from '@/types/DisplayLocale'
import { detectDisplayLocale, detectPhrasePageLocale } from '@/lib/displayLocale'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { ensureNativeGuestSession } from '@/lib/ensureNativeGuestSession'
import Link from 'next/link'
import { TYPE_LABEL, REGISTER_LABEL, LOCALE_LABEL, pickLabel } from '@/lib/phraseLabels'
import SenseRow from '@/components/SenseRow'
import CardShell from '@/components/CardShell'
import CardHeader from '@/components/CardHeader'
import ReportContentLink from '@/components/ReportContentLink'
import DeckScrollStrip from '@/components/DeckScrollStrip'
import { stripPhraseParens, displayPhrase, phraseHighlightTerms } from '@/lib/phraseDisplay'
import { useAuthReload } from '@/lib/useAuthReload'
import Badge from '@/components/Badge'
import WordTopBar from '@/components/WordTopBar'
import PhraseDetailSections, { type PhraseExtraExample, type PhraseSimilar, type RelatedPhraseLink } from '@/components/PhraseDetailSections'
import FeaturedDeckCard from '@/components/FeaturedDeckCard'

type PhraseSense = {
  sense_id: string
  meaning_ja: string | null
  meaning_en: string | null
  explanation_ja: string | null
  explanation_en: string | null
  example_en: string | null
  example_ja: string | null
  // 和訳の中で光らせる部分（表現に対応する日本語）。前から順に探す。無ければ meaning からの推定
  example_ja_highlight?: string[] | null
}

type PhraseCard = {
  id: string
  phrase: string
  meaning_ja: string | null
  meaning_en: string | null
  explanation_ja: string | null
  explanation_en: string | null
  example_en: string | null
  example_ja: string | null
  // 和訳の中で光らせる部分（表現に対応する日本語）。前から順に探す。無ければ meaning からの推定
  example_ja_highlight?: string[] | null
  type: string | null
  register: string | null
  locale: string | null
  senses: PhraseSense[] | null
  us_equivalent?: string | null
  us_example_en?: string | null
  us_example_ja?: string | null
  us_note_ja?: string | null
  scene_ja?: string | null
  // 解説の書き足し（未入力なら null）
  extra_examples?: PhraseExtraExample[] | null
  usage_note_ja?: string | null
  similar_ja?: PhraseSimilar[] | null
  origin_ja?: string | null
}

type ContainingDeck = {
  slug: string
  label?: string
  shortName: string
  wordCount: number
  imageSrc?: string
}

const STOP_WORDS = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'by', 'for', 'with', 'as', 'is', 'be', 'or', 'and', 'not', 'so', 'but', 'one', 'all', 'out', 'up', 'off', 'had', 'got', 'get', 'do', 'from', 'sth', 'sb', "one's"])

function getComponentWords(phrase: string): string[] {
  return stripPhraseParens(phrase)
    .split(/\s+/)
    .filter(w => /^[a-zA-Z]+$/.test(w) && !STOP_WORDS.has(w.toLowerCase()))
}

export default function PhrasePageClient({ card, containingDecks, linkableComponentWords, relatedPhrases, illustrationSrc, embedded = false }: { card: PhraseCard; containingDecks?: ContainingDeck[]; linkableComponentWords?: string[]; relatedPhrases?: { title: string; items: RelatedPhraseLink[]; similarHrefs?: Record<string, string> }; illustrationSrc?: string; embedded?: boolean }) {
  const [isSaved, setIsSaved] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [headwordAudioUrl, setHeadwordAudioUrl] = useState<string | null>(null)
  const [headwordAudioLoading, setHeadwordAudioLoading] = useState(false)
  const [exampleAudioUrl, setExampleAudioUrl] = useState<Record<string, string>>({})
  const [exampleAudioLoading, setExampleAudioLoading] = useState<Record<string, boolean>>({})
  const [pinnedSenseId, setPinnedSenseId] = useState<string | null>(null)
  const [displayLocale, setDisplayLocale] = useState<DisplayLocale>(embedded ? detectDisplayLocale : detectPhrasePageLocale)

  const senses: PhraseSense[] = useMemo(() => {
    if (card.senses && card.senses.length > 0) return card.senses
    // フォールバック: senses が無い旧データ用（backfill 未実行時の安全網）
    if (card.meaning_ja || card.meaning_en) {
      return [{
        sense_id: 'legacy',
        meaning_ja: card.meaning_ja,
        meaning_en: card.meaning_en,
        explanation_ja: card.explanation_ja,
        explanation_en: card.explanation_en,
        example_en: card.example_en,
        example_ja: card.example_ja,
      }]
    }
    return []
  }, [card])

  // マウント + SIGNED_IN で isSaved を再取得。SIGNED_OUT でクリア。
  useAuthReload(async (uid, event) => {
    if (event === 'SIGNED_OUT' || !uid) {
      setUserId(null)
      setIsSaved(false)
      setPinnedSenseId(null)
      return
    }
    setUserId(uid)
    const { data } = await supabase
      .from('saved_phrase_cards')
      .select('id, pinned_sense_id')
      .eq('user_id', uid)
      .eq('phrase_card_id', card.id)
      .maybeSingle()
    setIsSaved(!!data)
    setPinnedSenseId(data?.pinned_sense_id ?? null)
  })

  useEffect(() => {
    const handler = () => {
      const saved = localStorage.getItem(DISPLAY_LOCALE_STORAGE_KEY) as DisplayLocale | null
      if (saved) setDisplayLocale(saved)
    }
    window.addEventListener(DISPLAY_LOCALE_EVENT_NAME, handler)
    return () => window.removeEventListener(DISPLAY_LOCALE_EVENT_NAME, handler)
  }, [])

  const playHeadwordAudio = async () => {
    if (headwordAudioUrl) { new Audio(headwordAudioUrl).play(); return }
    setHeadwordAudioLoading(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_CLOUDRUN_API_URL}/audio/phrase/headword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phrase_card_id: card.id }),
      })
      const data = await res.json()
      if (data.ok && data.audioUrl) { setHeadwordAudioUrl(data.audioUrl); new Audio(data.audioUrl).play() }
    } catch { /* silent */ } finally { setHeadwordAudioLoading(false) }
  }

  const playExampleAudio = async (senseId: string) => {
    const cached = exampleAudioUrl[senseId]
    if (cached) { new Audio(cached).play(); return }
    setExampleAudioLoading(prev => ({ ...prev, [senseId]: true }))
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_CLOUDRUN_API_URL}/audio/phrase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phrase_card_id: card.id, sense_id: senseId }),
      })
      const data = await res.json()
      if (data.ok && data.audioUrl) {
        setExampleAudioUrl(prev => ({ ...prev, [senseId]: data.audioUrl }))
        new Audio(data.audioUrl).play()
      }
    } catch { /* silent */ } finally {
      setExampleAudioLoading(prev => ({ ...prev, [senseId]: false }))
    }
  }

  const handleSave = async () => {
    const ok = await ensureNativeGuestSession()
    if (!ok) { setShowSignupModal(true); return }
    const { data } = await supabase.auth.getUser()
    const uid = data.user?.id ?? userId
    if (!uid) { setShowSignupModal(true); return }
    if (isSaved) {
      await supabase.from('saved_phrase_cards').delete().eq('user_id', uid).eq('phrase_card_id', card.id)
      setIsSaved(false)
    } else {
      await supabase.from('saved_phrase_cards').insert({ user_id: uid, phrase_card_id: card.id })
      setIsSaved(true)
    }
  }

  const togglePin = async (senseId: string) => {
    const ok = await ensureNativeGuestSession()
    if (!ok) { setShowSignupModal(true); return }
    const { data } = await supabase.auth.getUser()
    const uid = data.user?.id ?? userId
    if (!uid) { setShowSignupModal(true); return }
    const next = pinnedSenseId === senseId ? null : senseId
    setPinnedSenseId(next)
    if (isSaved) {
      await supabase.from('saved_phrase_cards')
        .update({ pinned_sense_id: next })
        .eq('user_id', uid).eq('phrase_card_id', card.id)
    } else {
      await supabase.from('saved_phrase_cards')
        .insert({ user_id: uid, phrase_card_id: card.id, pinned_sense_id: next })
      setIsSaved(true)
    }
  }

  const typeLabel = pickLabel(TYPE_LABEL, card.type, displayLocale)
  const registerLabel = card.register && card.register !== 'neutral'
    ? pickLabel(REGISTER_LABEL, card.register, displayLocale)
    : null
  const localeLabel = pickLabel(LOCALE_LABEL, card.locale, displayLocale)
  const componentWords = getComponentWords(card.phrase)
  // dictionary_cache を持つ語だけリンクにする。キャッシュに無い語を踏むと /word/ が 404 になる
  const linkableSet = useMemo(
    () => new Set((linkableComponentWords ?? []).map((w) => w.toLowerCase())),
    [linkableComponentWords],
  )
  const highlights = phraseHighlightTerms(card.phrase)
  // アメリカ英語での言い方はイギリス英語の表現にだけ出す
  const usEquivalent = card.locale === 'en-GB' ? (card.us_equivalent ?? null) : null
  // 日本語表示では「アメリカではどう言う？」欄にまとめて出すので、解説ボックスの1行は出さない
  const showDetailSections = displayLocale === 'ja' && !embedded
  const isBritish = card.locale === 'en-GB'

  return (
    <div className={embedded ? 'bg-surface' : 'bg-surface min-h-screen pb-12 md:pb-16'}>
      {showSignupModal && <SignupRequiredModal onClose={() => setShowSignupModal(false)} />}
      {!embedded && <WordTopBar query={displayPhrase(card.phrase)} displayLocale={displayLocale} />}
      <CardShell>
        {illustrationSrc && (
          // イラストは正方形。Cuppa English アプリの詳細画面と同じく上下の余白を落として 4:3 で見せる
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={illustrationSrc}
            alt={`${displayPhrase(card.phrase)} のイラスト`}
            className="w-full aspect-[4/3] object-cover rounded-lg bg-surface mb-3"
          />
        )}
        {/* タイトル + 再生 + ブックマーク */}
        <CardHeader
          title={displayPhrase(card.phrase)}
          audioLoading={headwordAudioLoading}
          onPlayAudio={playHeadwordAudio}
          isSaved={isSaved}
          onSave={handleSave}
          headingLevel="h1"
        />

        {/* メタバッジ */}
        {(typeLabel || localeLabel || registerLabel) && (
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {typeLabel && (
              <Badge>{typeLabel}</Badge>
            )}
            {localeLabel && (
              <Badge>{localeLabel}</Badge>
            )}
            {registerLabel && (
              <Badge>{registerLabel}</Badge>
            )}
          </div>
        )}

        {/* Senses ループ */}
        <div className="flex flex-col gap-5">
          {senses.map((sense, idx) => {
            const meaning = displayLocale === 'ja'
              ? (sense.meaning_ja ?? sense.meaning_en ?? '')
              : (sense.meaning_en ?? sense.meaning_ja ?? '')
            const hasMultiple = senses.length > 1
            const explanation = displayLocale === 'ja'
              ? (sense.explanation_ja ?? sense.explanation_en)
              : (sense.explanation_en ?? sense.explanation_ja)

            return (
              <SenseRow
                key={sense.sense_id}
                meaning={meaning}
                ordinal={hasMultiple ? idx + 1 : undefined}
                example={sense.example_en}
                translation={sense.example_ja}
                displayLocale={displayLocale}
                onPlayExample={() => playExampleAudio(sense.sense_id)}
                exampleLoading={!!exampleAudioLoading[sense.sense_id]}
                showPinButton={hasMultiple}
                isPinned={pinnedSenseId === sense.sense_id}
                onTogglePin={() => togglePin(sense.sense_id)}
                highlights={highlights}
                phrase={card.phrase}
                translationHighlight={sense.example_ja_highlight}
                explanation={explanation}
                usEquivalent={idx === 0 && !showDetailSections ? usEquivalent : null}
              />
            )
          })}
        </div>

        {showDetailSections && (
          <PhraseDetailSections
            phrase={card.phrase}
            meaningJa={senses[0]?.meaning_ja ?? card.meaning_ja}
            extraExamples={card.extra_examples}
            sceneJa={card.scene_ja}
            usageNoteJa={card.usage_note_ja}
            similar={card.similar_ja}
            similarHrefs={relatedPhrases?.similarHrefs}
            originJa={card.origin_ja}
            usEquivalent={usEquivalent}
            usExampleEn={isBritish ? card.us_example_en : null}
            usExampleJa={isBritish ? card.us_example_ja : null}
            usNoteJa={isBritish ? card.us_note_ja : null}
            related={relatedPhrases?.items}
            relatedTitle={relatedPhrases?.title}
          />
        )}

        {/* 構成単語リンク */}
        {componentWords.length > 0 && (
          <div className="border-t border-line pt-4 mt-5">
            <p className="text-xs text-muted mb-2">{displayLocale === 'ja' ? '構成単語' : 'Component words'}</p>
            <div className="flex flex-wrap gap-2">
              {componentWords.map(w => (
                linkableSet.has(w.toLowerCase())
                  ? (
                    <Link
                      key={w}
                      href={`/word/${w}`}
                      className="text-sm text-primary hover:underline"
                    >
                      {w}
                    </Link>
                  )
                  : (
                    <span
                      key={w}
                      className="text-sm text-muted"
                    >
                      {w}
                    </span>
                  )
              ))}
            </div>
          </div>
        )}
      </CardShell>
      <ReportContentLink kind="phrase" content={card.phrase} />

      {/* イギリス英語の表現だけ Cuppa English アプリへ案内する */}
      {showDetailSections && isBritish && (
        <section className="w-full mx-auto max-w-[600px] px-4 mt-4">
          <FeaturedDeckCard
            title="アプリ Cuppa English"
            description="この表現をイラスト・音声・英作文クイズで覚える"
            imageSrc="/cuppa-app/icon.png"
            href="/cuppa/app"
            ctaLabel="アプリを見る"
          />
        </section>
      )}

      {/* 収録デッキカルーセル。単語ページ (WordPageClient) と同じ見た目。該当なしなら出さない */}
      {displayLocale === 'ja' && containingDecks && containingDecks.length > 0 && (
        <section className="w-full mx-auto max-w-[600px] px-4 mt-4 pb-6">
          <h2 className="text-xl font-bold text-gray-950 mb-3">この熟語が収録されている単語帳</h2>
          <DeckScrollStrip
            items={containingDecks.map((d) => ({
              key: d.slug,
              label: d.label,
              title: d.shortName,
              imageSrc: d.imageSrc,
              wordCount: d.wordCount,
              href: `/decks/${d.slug}`,
            }))}
          />
        </section>
      )}
    </div>
  )
}
