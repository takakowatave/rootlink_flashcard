'use client'

import { HiSpeakerWave } from 'react-icons/hi2'
import type { DisplayLocale } from '@/types/DisplayLocale'
import HighlightedText from '@/components/blog/HighlightedText'
import { splitExampleHighlight } from '@/lib/phraseDisplay'
import { splitJaHighlight } from '@/lib/jaHighlight'

type Props = {
  example: string | null | undefined
  translation: string | null | undefined
  displayLocale: DisplayLocale
  onPlay?: () => void
  isLoading?: boolean
  // 例文の中で強調する表現 (単純一致版)。phrase を使う場合は不要。
  highlights?: string[] | null
  // 熟語の見出し語。渡すと buildPhraseSpanRegex で活用・冠詞揺らぎ・連続スパンを吸収して
  // example 側をハイライトする。
  phrase?: string | null
  // 例文の強調部分のデータ。あれば phrase からの推定より優先する
  exampleHighlight?: string[] | null
  // meaning_ja。渡すと jaHighlightMatches で translation 側もハイライトする。
  meaning?: string | null
  // 和訳の強調部分（phrase_cards の example_ja_highlight）。あれば meaning からの推定より優先する
  translationHighlight?: string[] | null
}

function renderExampleWithPhrase(text: string, phrase: string, explicit?: string[] | null): React.ReactNode {
  return splitExampleHighlight(text, phrase, explicit).map(([p, hit], i) => hit
    ? <span key={i} className="font-bold text-primary">{p}</span>
    : <span key={i}>{p}</span>)
}

function renderTranslationWithMeaning(ja: string, meaning: string, explicit?: string[] | null): React.ReactNode {
  return splitJaHighlight(meaning, ja, explicit).map(([t, hit], i) => hit
    ? <span key={i} className="font-bold text-primary">{t}</span>
    : <span key={i}>{t}</span>)
}

export default function SenseExample({ example, translation, displayLocale, onPlay, isLoading, highlights, phrase, exampleHighlight, meaning, translationHighlight }: Props) {
  const showTranslation = displayLocale === 'ja' && !!translation
  if (!example && !showTranslation) return null

  const terms = (highlights ?? []).filter((t): t is string => !!t && t.length > 0)

  return (
    <div className="mt-2 flex flex-col gap-2 text-sm text-black">
      {example && (
        <div className="flex items-start gap-2">
          <p className="flex-1 min-w-0">
            {phrase
              ? renderExampleWithPhrase(example, phrase, exampleHighlight)
              : <HighlightedText terms={terms} termClassName="font-bold text-primary">{example}</HighlightedText>}
          </p>
          {onPlay && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onPlay() }}
              disabled={!!isLoading}
              className="shrink-0 flex size-10 items-center justify-center -mr-1 -my-2.5"
            >
              <HiSpeakerWave className={`size-5 ${isLoading ? 'text-muted animate-pulse' : 'text-muted'}`} />
            </button>
          )}
        </div>
      )}
      {showTranslation && translation && (
        <p>
          {meaning
            ? renderTranslationWithMeaning(translation, meaning, translationHighlight)
            : translation}
        </p>
      )}
    </div>
  )
}
