'use client'

import { useEffect, useState } from 'react'
import { HiSpeakerWave } from 'react-icons/hi2'
import Button from '@/components/Button'
import PhraseCard, { type PhraseCardData } from '@/components/PhraseCard'
import PhraseCardEmbed from '@/components/PhraseCardEmbed'
import { splitByHighlight, toInitialHint } from '@/lib/speaking'
import { displayPhrase } from '@/lib/phraseDisplay'
import { supabase } from '@/lib/supabaseClient'
import { playAudioAtRate } from '@/lib/useTtsAudio'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'
import type { SpeakingInfo } from '@/types/Speaking'

// 瞬間英作文のカードの中身。和訳を見て英文を声に出し、答えと音声で確かめる。
// speaking.recall が 'meaning' の文は、表現を見て意味を思い出す。
// 進み具合・答えを見る・まだ/覚えた は QuizSession のものを使う。

export function HighlightedSentence({ text, highlight }: { text: string; highlight: string[] }) {
  return (
    <>
      {splitByHighlight(text, highlight).map(([part, hit], i) => (
        <span key={i} className={hit ? 'text-quiz-review' : undefined}>{part}</span>
      ))}
    </>
  )
}

async function requestAudio(cardKey: string): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return null
    const res = await fetch('/api/speaking/audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ key: cardKey }),
    })
    const data = await res.json()
    return res.ok && typeof data?.audioUrl === 'string' ? data.audioUrl : null
  } catch {
    return null
  }
}

/**
 * 覚える表現のカード。RootLink に登録があればその表現カード、無ければ文に付いた意味と解説で同じ形のカードを作る。
 * 読み込み中は null
 */
function useSpeakingPhrase(speaking: SpeakingInfo, meaning: string): { phrase: PhraseCardData; registered: boolean } | null {
  const { note, phrase, phrase_card_id: phraseCardId } = speaking
  const [loaded, setLoaded] = useState<{ id: string; card: PhraseCardData | null } | null>(null)

  useEffect(() => {
    if (!phraseCardId) return
    let cancelled = false
    supabase
      .from('phrase_cards')
      .select('id, phrase, meaning_ja, meaning_en, explanation_ja, explanation_en, example_en, example_ja, type, register, locale, senses, us_equivalent')
      .eq('id', phraseCardId)
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('表現カードの読み込みに失敗しました:', error)
        if (!cancelled) setLoaded({ id: phraseCardId, card: data as PhraseCardData | null })
      })
    return () => { cancelled = true }
  }, [phraseCardId])

  if (phraseCardId && loaded?.id !== phraseCardId) return null
  if (loaded?.card) return { phrase: loaded.card, registered: true }
  return {
    registered: false,
    phrase: {
      id: phrase,
      phrase,
      meaning_ja: meaning,
      meaning_en: null,
      explanation_ja: note?.explanation ?? null,
      explanation_en: null,
      example_en: note?.example_en ?? null,
      example_ja: note?.example_ja ?? null,
      example_ja_highlight: note?.example_ja_highlight ?? null,
      type: null,
      register: null,
      locale: null,
      senses: null,
    },
  }
}

export default function SpeakingCardBody({
  cardKey, ja, en, meaning, speaking, audioUrl: savedAudioUrl, revealed, autoPlay = false,
}: {
  cardKey: string
  ja: string
  en: string
  meaning: string
  speaking: SpeakingInfo
  audioUrl?: string | null
  revealed: boolean
  /** 答えを見たときに音声を流す。まだ作っていない音声は作らない */
  autoPlay?: boolean
}) {
  const locale = useDisplayLocale()
  const t = messages[locale].quizSession
  const recallsMeaning = speaking.recall === 'meaning'
  const loadedPhrase = useSpeakingPhrase(speaking, meaning)
  // 意味はカードの外に出すので、解説の無い文では同じ内容のカードを重ねない
  const phraseCard = recallsMeaning && !loadedPhrase?.registered && !speaking.note ? null : loadedPhrase
  const [hintShown, setHintShown] = useState(false)
  const [audioUrl, setAudioUrl] = useState(savedAudioUrl ?? null)
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'failed'>('idle')

  useEffect(() => {
    if (revealed && autoPlay && savedAudioUrl) playAudioAtRate(savedAudioUrl)
  }, [revealed, autoPlay, savedAudioUrl])

  const listen = async () => {
    if (audioUrl) return playAudioAtRate(audioUrl)
    setAudioState('loading')
    const url = await requestAudio(cardKey)
    setAudioState(url ? 'idle' : 'failed')
    if (!url) return
    setAudioUrl(url)
    playAudioAtRate(url)
  }

  return (
    <div>
      <p className="text-sm text-dim mb-3">{recallsMeaning ? t.meaningPrompt : t.speakingPrompt}</p>
      {recallsMeaning ? (
        <p lang="en" className="text-4xl font-bold text-gray-800 tracking-wide">{displayPhrase(speaking.phrase)}</p>
      ) : (
        <p className="text-2xl font-bold text-gray-800 leading-relaxed">
          <HighlightedSentence text={ja} highlight={speaking.ja_highlight} />
        </p>
      )}
      {speaking.subject_hint && !recallsMeaning && !revealed && (
        <p className="mt-2 text-sm text-dim">{t.speakingSubject} <span lang="en" className="font-bold text-gray-800">{speaking.subject_hint}</span></p>
      )}

      {!recallsMeaning && !revealed && (
        <div className="mt-6 min-h-10 flex items-center">
          {hintShown ? (
            <p className="text-lg text-quiz-review tracking-widest">
              {toInitialHint(speaking.en_highlight.join(' … '))}
            </p>
          ) : (
            <Button onClick={() => setHintShown(true)} variant="secondary" size="sm">{t.showHint}</Button>
          )}
        </div>
      )}

      {revealed && (
        <div className="mt-6 pt-6 border-t border-line">
          {recallsMeaning && <p className="mb-6 text-2xl font-bold text-gray-800 leading-relaxed">{meaning}</p>}
          <p lang="en" className="text-2xl font-bold text-gray-800 leading-relaxed">
            <HighlightedSentence text={en} highlight={speaking.en_highlight} />
          </p>
          {recallsMeaning && (
            <p className="mt-2 text-base text-gray-600 leading-relaxed">
              <HighlightedSentence text={ja} highlight={speaking.ja_highlight} />
            </p>
          )}
          <button
            onClick={listen}
            disabled={audioState === 'loading'}
            aria-label={t.listen}
            className="mt-2 -ml-2 p-2 text-primary hover:text-primary-hover transition-colors disabled:opacity-40"
          >
            <HiSpeakerWave className={`size-6 ${audioState === 'loading' ? 'animate-pulse' : ''}`} />
          </button>
          {audioState === 'failed' && <p role="alert" className="text-sm text-dim">{t.audioFailed}</p>}
          {phraseCard && (
            <section className="mt-4">
              <h2 className="text-xs text-dim -mb-4">{t.speakingPhrase}</h2>
              {phraseCard.registered ? (
                <PhraseCardEmbed phrase={phraseCard.phrase} linked={false} />
              ) : (
                // 文に付いた解説は日本語だけなので、表示言語によらず日本語で出す
                <div className="my-6">
                  <PhraseCard card={phraseCard.phrase} displayLocale="ja" onClick={null} bordered />
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
