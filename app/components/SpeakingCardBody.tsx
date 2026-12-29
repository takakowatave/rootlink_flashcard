'use client'

import { useEffect, useState } from 'react'
import Badge from '@/components/Badge'
import PhraseBadges from '@/components/PhraseBadges'
import Button from '@/components/Button'
import type { PhraseCardData } from '@/components/PhraseCard'
import PhraseNotes from '@/components/PhraseNotes'
import QuizAnswer, {
  QuizAnswerSection, QuizAudioRow, QuizHighlightedParts, QuizSentence, QuizTranslationText,
} from '@/components/QuizAnswer'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { displayPhrase, pickPhraseContent, splitExampleHighlight } from '@/lib/phraseDisplay'
import { splitByHighlight, buildPhraseHint } from '@/lib/speaking'
import { phraseExampleAudio } from '@/lib/exampleAudio'
import { supabase } from '@/lib/supabaseClient'
import { playAudioAtRate } from '@/lib/useTtsAudio'
import { usePhraseSave } from '@/lib/usePhraseSave'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'
import type { SpeakingInfo } from '@/types/Speaking'

// 瞬間英作文のカードの中身。和訳を見て英文を声に出し、答えと音声で確かめる。
// 進み具合・答えを見る・まだ/覚えた は QuizSession のものを使う。

function HighlightedSentence({ text, highlight }: { text: string; highlight: string[] }) {
  return <QuizHighlightedParts parts={splitByHighlight(text, highlight)} />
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
 * 覚える表現の中身。RootLink に登録があればその表現カード、無ければ文に付いた意味と解説を使う。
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
      example_en_highlight: note?.example_en_highlight ?? null,
      example_ja_highlight: note?.example_ja_highlight ?? null,
      type: null,
      register: null,
      locale: null,
      senses: null,
    },
  }
}

/** 保存できるように、RootLink に無い表現のカードを本人用に作る */
async function createPhraseCard(cardKey: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('ensure_speaking_phrase_card', { p_key: cardKey })
  if (error) console.error('表現カードを作れませんでした:', error)
  return typeof data === 'string' ? data : null
}

function SpeakingAnswer({ cardKey, phrase: card, registered }: {
  cardKey: string
  phrase: PhraseCardData
  registered: boolean
}) {
  const locale = useDisplayLocale()
  const { isSaved, toggleSave, signupRequired, closeSignup } = usePhraseSave(
    registered ? card.id : null,
    () => createPhraseCard(cardKey),
  )
  // 文に付いた解説は日本語だけなので、表示言語によらず日本語で出す
  const contentLocale = registered ? locale : 'ja'
  const content = pickPhraseContent(card, contentLocale)

  return (
    <>
      {signupRequired && <SignupRequiredModal onClose={closeSignup} />}
      <QuizAnswer
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{messages[locale].quizSession.speakingPhrase}</Badge>
            <PhraseBadges locale={card.locale} displayLocale={locale} />
          </div>
        }
        title={displayPhrase(card.phrase)}
        isSaved={isSaved}
        onSave={toggleSave}
        meaning={content.meaning}
        example={content.example && (
          <QuizHighlightedParts parts={splitExampleHighlight(content.example, card.phrase, content.exampleHighlight)} />
        )}
        // RootLink に登録の無い表現は、例文の音声を作る先が無い
        exampleAudio={registered ? phraseExampleAudio(card.id) : null}
        exampleJa={contentLocale === 'ja' && content.exampleJa && (
          <QuizTranslationText text={content.exampleJa} meaning={content.meaning} highlight={content.exampleJaHighlight} />
        )}
      >
        <div className="mt-2">
          <PhraseNotes explanation={content.explanation} usEquivalent={content.usEquivalent} displayLocale={contentLocale} />
        </div>
      </QuizAnswer>
    </>
  )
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
  const phraseCard = useSpeakingPhrase(speaking, meaning)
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
      <div className="mb-2 flex gap-2">
        <Badge>{t.speakingPrompt}</Badge>
        {speaking.subject_hint && !revealed && <Badge>{t.speakingSubject} {speaking.subject_hint}</Badge>}
      </div>
      <QuizSentence>
        <HighlightedSentence text={ja} highlight={speaking.ja_highlight} />
      </QuizSentence>
      {!revealed && (
        <div className="mt-6 min-h-10 flex items-center">
          {hintShown ? (
            <p lang="en" className="text-lg text-quiz-review tracking-widest">
              {buildPhraseHint(displayPhrase(speaking.phrase))}
            </p>
          ) : (
            <Button onClick={() => setHintShown(true)} variant="secondary" size="sm">{t.showHint}</Button>
          )}
        </div>
      )}

      {revealed && (
        <>
          <QuizAnswerSection>
            <QuizSentence lang="en">
              <HighlightedSentence text={en} highlight={speaking.en_highlight} />
            </QuizSentence>
            <QuizAudioRow onPlay={listen} loading={audioState === 'loading'} label={t.listen} />
            {audioState === 'failed' && <p role="alert" className="mt-2 text-sm text-dim">{t.audioFailed}</p>}
          </QuizAnswerSection>
          {phraseCard && <SpeakingAnswer cardKey={cardKey} {...phraseCard} />}
        </>
      )}
    </div>
  )
}
