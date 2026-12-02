'use client'

import { HiSpeakerWave } from 'react-icons/hi2'
import type { DisplayLocale } from '@/types/DisplayLocale'
import HighlightedText from '@/components/blog/HighlightedText'
import { splitByPhrase } from '@/lib/phraseDisplay'
import { splitJaHighlight } from '@/lib/jaHighlight'

type Props = {
  example: string | null | undefined
  translation: string | null | undefined
  displayLocale: DisplayLocale
  onPlay?: () => void
  isLoading?: boolean
  // 例文の中で強調する表現 (単純一致版)。phrase を使う場合は不要。
  highlights?: string[] | null
  // 熟語の見出し語。渡すと findPhraseSpan で活用・冠詞揺らぎ・挿入語を吸収して
  // example 側をハイライトする。
  phrase?: string | null
  // meaning_ja。渡すと splitJaHighlight で translation 側もハイライトする。
  meaning?: string | null
}

function renderExampleWithPhrase(text: string, phrase: string): React.ReactNode {
  const [before, hit, after] = splitByPhrase(phrase, text)
  return <>{before}{hit && <span className="font-bold text-primary">{hit}</span>}{after}</>
}

function renderTranslationWithMeaning(ja: string, meaning: string): React.ReactNode {
  return splitJaHighlight(meaning, ja).map(([t, hit], i) => hit
    ? <span key={i} className="font-bold text-primary">{t}</span>
    : <span key={i}>{t}</span>)
}

export default function SenseExample({ example, translation, displayLocale, onPlay, isLoading, highlights, phrase, meaning }: Props) {
  const showTranslation = displayLocale === 'ja' && !!translation
  if (!example && !showTranslation) return null

  const terms = (highlights ?? []).filter((t): t is string => !!t && t.length > 0)

  return (
    <div className="mt-2 flex flex-col gap-2 text-sm text-black">
      {example && (
        <div className="flex items-start gap-2">
          <p className="flex-1 min-w-0">
            {phrase
              ? renderExampleWithPhrase(example, phrase)
              : <HighlightedText terms={terms} termClassName="font-bold text-primary">{example}</HighlightedText>}
          </p>
          {onPlay && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onPlay() }}
              disabled={!!isLoading}
              className="shrink-0 flex size-10 items-center justify-center -mr-1 -my-2"
            >
              <HiSpeakerWave className={`size-5 ${isLoading ? 'text-muted animate-pulse' : 'text-muted'}`} />
            </button>
          )}
        </div>
      )}
      {showTranslation && translation && (
        <p>
          {meaning
            ? renderTranslationWithMeaning(translation, meaning)
            : translation}
        </p>
      )}
    </div>
  )
}
