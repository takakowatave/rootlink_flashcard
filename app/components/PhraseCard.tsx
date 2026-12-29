'use client'

import { useEffect, useState } from 'react'
import { useProgressRouter } from '@/lib/navigationProgress'
import { DISPLAY_LOCALE_STORAGE_KEY, DISPLAY_LOCALE_EVENT_NAME } from '@/types/DisplayLocale'
import type { DisplayLocale } from '@/types/DisplayLocale'
import { detectDisplayLocale } from '@/lib/displayLocale'
import CardShell from '@/components/CardShell'
import CardHeader from '@/components/CardHeader'
import SenseExample from '@/components/SenseExample'
import IllustratedText from '@/components/IllustratedText'
import PhraseNotes from '@/components/PhraseNotes'
import { TYPE_LABEL, REGISTER_LABEL, LOCALE_LABEL, pickLabel } from '@/lib/phraseLabels'
import { stripPhraseParens, displayPhrase, pickPhraseContent } from '@/lib/phraseDisplay'
import Badge from '@/components/Badge'

export type PhraseCardSense = {
  sense_id: string
  meaning_ja: string | null
  meaning_en: string | null
  example_en: string | null
  example_ja: string | null
  // 例文の中で光らせる部分。見出しと例文の言葉が違うとき（once every ... と once every six months など）に入れる
  example_en_highlight?: string[] | null
  // 和訳の中で光らせる部分（表現に対応する日本語）。前から順に探す。無ければ meaning からの推定
  example_ja_highlight?: string[] | null
  explanation_ja?: string | null
  explanation_en?: string | null
}

export type PhraseCardData = {
  id: string
  phrase: string
  meaning_ja: string | null
  meaning_en: string | null
  example_en: string | null
  example_ja: string | null
  // 例文の中で光らせる部分。見出しと例文の言葉が違うとき（once every ... と once every six months など）に入れる
  example_en_highlight?: string[] | null
  // 和訳の中で光らせる部分（表現に対応する日本語）。前から順に探す。無ければ meaning からの推定
  example_ja_highlight?: string[] | null
  type: string | null
  register: string | null
  locale: string | null
  senses: PhraseCardSense[] | null
  explanation_ja?: string | null
  explanation_en?: string | null
  // アメリカ英語での言い方（locale が en-GB のときだけ表示）
  us_equivalent?: string | null
}

type Props = {
  card: PhraseCardData
  isSaved?: boolean
  // 渡さないと保存ボタンを出さない（RootLink に登録の無い表現）
  onSave?: () => void
  displayLocale?: DisplayLocale
  onPlayHeadword?: () => void
  headwordAudioLoading?: boolean
  onPlayExample?: () => void
  exampleAudioLoading?: boolean
  // null ならカードを押しても移動しない。未指定なら熟語ページへ移動する
  onClick?: (() => void) | null
  bordered?: boolean
  // 意味と例文の右に小さく出すイラスト
  illustrationSrc?: string
}

export default function PhraseCard({
  card,
  isSaved = false,
  onSave,
  displayLocale: displayLocaleProp,
  onPlayHeadword,
  headwordAudioLoading,
  onPlayExample,
  exampleAudioLoading,
  onClick: onClickProp,
  bordered = false,
  illustrationSrc,
}: Props) {
  const router = useProgressRouter()
  const [displayLocale, setDisplayLocale] = useState<DisplayLocale>(() => displayLocaleProp ?? detectDisplayLocale())

  useEffect(() => {
    if (displayLocaleProp) { setDisplayLocale(displayLocaleProp); return }
    const handler = () => {
      const saved = localStorage.getItem(DISPLAY_LOCALE_STORAGE_KEY) as DisplayLocale | null
      if (saved) setDisplayLocale(saved)
    }
    window.addEventListener(DISPLAY_LOCALE_EVENT_NAME, handler)
    return () => window.removeEventListener(DISPLAY_LOCALE_EVENT_NAME, handler)
  }, [displayLocaleProp])

  const { meaning, example, exampleHighlight, exampleJa, exampleJaHighlight, explanation, usEquivalent } = pickPhraseContent(card, displayLocale)

  const typeLabel = pickLabel(TYPE_LABEL, card.type, displayLocale)
  const registerLabel = card.register && card.register !== 'neutral'
    ? pickLabel(REGISTER_LABEL, card.register, displayLocale)
    : null
  const localeLabel = pickLabel(LOCALE_LABEL, card.locale, displayLocale)
  const defaultHref = `/word/${stripPhraseParens(card.phrase).replace(/\s+/g, '_')}`
  const handleCardClick = onClickProp === null ? undefined : (onClickProp ?? (() => router.push(defaultHref)))

  return (
    <CardShell onClick={handleCardClick} bordered={bordered}>
      {/* HEADER */}
      <CardHeader
        title={displayPhrase(card.phrase)}
        audioLoading={headwordAudioLoading}
        onPlayAudio={onPlayHeadword}
        isSaved={isSaved}
        onSave={onSave}
        headingLevel="h2"
      />

      <div className="mt-2 flex flex-col gap-4">
        <div>
          {/* メタ */}
          {(typeLabel || localeLabel || registerLabel) && (
            <div className="flex flex-wrap items-center gap-2">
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

          <IllustratedText illustrationSrc={illustrationSrc} alt={`${displayPhrase(card.phrase)} のイラスト`}>
            {/* 意味 */}
            {meaning && (
              <p className="mt-2 text-base font-medium text-black">{meaning}</p>
            )}

            {/* 例文 */}
            <SenseExample
              example={example}
              translation={exampleJa}
              displayLocale={displayLocale}
              onPlay={onPlayExample}
              isLoading={exampleAudioLoading}
              phrase={card.phrase}
              exampleHighlight={exampleHighlight}
              meaning={meaning}
              translationHighlight={displayLocale === 'ja' ? exampleJaHighlight : null}
            />
          </IllustratedText>

          {(explanation || usEquivalent) && (
            <div className="mt-2">
              <PhraseNotes explanation={explanation} usEquivalent={usEquivalent} displayLocale={displayLocale} />
            </div>
          )}
        </div>
      </div>
    </CardShell>
  )
}
