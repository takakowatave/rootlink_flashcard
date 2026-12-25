'use client'

import { useEffect, useState } from 'react'
import { HiSpeakerWave } from 'react-icons/hi2'
import Button from '@/components/Button'
import { displayPhrase } from '@/lib/phraseDisplay'
import { splitByHighlight, toInitialHint } from '@/lib/speaking'
import { supabase } from '@/lib/supabaseClient'
import { playAudioAtRate } from '@/lib/useTtsAudio'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'
import type { SpeakingInfo } from '@/types/Speaking'

// 瞬間英作文のカードの中身。和訳を見て英文を声に出し、答えと音声で確かめる。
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
      <p className="text-sm text-dim mb-3">{t.speakingPrompt}</p>
      <p className="text-2xl font-bold text-gray-800 leading-relaxed">
        <HighlightedSentence text={ja} highlight={speaking.ja_highlight} />
      </p>

      {!revealed && (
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
          <p lang="en" className="text-2xl font-bold text-gray-800 leading-relaxed">
            <HighlightedSentence text={en} highlight={speaking.en_highlight} />
          </p>
          <button
            onClick={listen}
            disabled={audioState === 'loading'}
            aria-label={t.listen}
            className="mt-2 -ml-2 p-2 text-primary hover:text-primary-hover transition-colors disabled:opacity-40"
          >
            <HiSpeakerWave className={`size-6 ${audioState === 'loading' ? 'animate-pulse' : ''}`} />
          </button>
          {audioState === 'failed' && <p role="alert" className="text-sm text-dim">{t.audioFailed}</p>}
          <div className="mt-4 bg-surface rounded-xl p-4">
            <p lang="en" className="text-base font-bold text-gray-800">{displayPhrase(speaking.phrase)}</p>
            <p className="text-sm text-gray-600 mt-1">{meaning}</p>
          </div>
        </div>
      )}
    </div>
  )
}
