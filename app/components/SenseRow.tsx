'use client'

import type { DisplayLocale } from '@/types/DisplayLocale'
import SenseExample from '@/components/SenseExample'
import SensePinButton from '@/components/SensePinButton'
import Badge from '@/components/Badge'
import GrammarTags, { isRegisterTag, getDisplayedGrammarTag } from '@/components/GrammarTags'
import PhraseNotes from '@/components/PhraseNotes'

type Props = {
  meaning: string
  ordinal?: number
  example?: string | null
  translation?: string | null
  displayLocale: DisplayLocale
  onPlayExample?: () => void
  exampleLoading?: boolean
  grammarTags?: string[]
  showPinButton?: boolean
  isPinned?: boolean
  onTogglePin?: () => void
  tutorialPinAttr?: boolean
  // フレーズ用: 例文中の強調語（複数）と解説
  highlights?: string[] | null
  // 熟語の見出し語。渡すと buildPhraseSpanRegex で example を活用対応で連続ハイライト。
  phrase?: string | null
  // 例文の強調部分（phrase_cards の senses[].example_en_highlight）
  exampleHighlight?: string[] | null
  // 和訳の強調部分（phrase_cards の senses[].example_ja_highlight）
  translationHighlight?: string[] | null
  explanation?: string | null
  usEquivalent?: string | null
  // 解説の枠の中に出すイラスト（熟語ページの最初の意味だけ）
  illustration?: { src: string; alt: string }
  // 単語の意味ごとの補足（dictionary_cache の locales.ja.senses[].note）
  note?: string | null
}

export default function SenseRow({
  meaning,
  ordinal,
  example,
  translation,
  displayLocale,
  onPlayExample,
  exampleLoading,
  grammarTags,
  showPinButton,
  isPinned = false,
  onTogglePin,
  tutorialPinAttr,
  highlights,
  phrase,
  exampleHighlight,
  translationHighlight,
  explanation,
  note,
  usEquivalent,
  illustration,
}: Props) {
  // 口語・軽蔑的などの位相ラベルは品詞・文法タグとは別の情報なので、タグにせず
  // 意味のすぐ下の灰色の囲みに見出しとして出す（補足があれば同じ囲みに続ける）
  const registerLabels = [...new Set((grammarTags ?? []).filter(isRegisterTag).map((t) => getDisplayedGrammarTag(t, displayLocale)))]
  const inlineTags = (grammarTags ?? []).filter((t) => !isRegisterTag(t))
  return (
    <div className="group flex items-start gap-2 rounded-xl -mx-3 px-3 py-2">
      <div className="flex-1 min-w-0">
        <p className="text-base font-medium text-black">
          {ordinal != null && (
            <span className="text-muted mr-2">{ordinal}.</span>
          )}
          {meaning}
        </p>

        {inlineTags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-2">
            <GrammarTags tags={inlineTags} displayLocale={displayLocale} />
          </div>
        )}

        {(registerLabels.length > 0 || note) && (
          <div className="mt-2 rounded-lg bg-surface px-3 py-2">
            {registerLabels.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {registerLabels.map((label) => (
                  <Badge key={label} shape="square">{label}</Badge>
                ))}
              </div>
            )}
            {note && <p className="mt-1 text-sm leading-relaxed text-gray-800">{note}</p>}
          </div>
        )}

        <SenseExample
          example={example}
          translation={translation}
          displayLocale={displayLocale}
          onPlay={onPlayExample}
          isLoading={exampleLoading}
          highlights={highlights}
          phrase={phrase}
          exampleHighlight={exampleHighlight}
          // meaning_ja ハイライトはフレーズ (phrase 指定時) のみ適用。
          // 単語カードは meaning=「災害」が example_ja「その災害で…」にそのまま含まれて
          // 緑に染まるため、phrase が無ければ渡さない。
          meaning={phrase ? meaning : undefined}
          translationHighlight={phrase ? translationHighlight : undefined}
        />

        {(explanation || usEquivalent || illustration) && (
          <div className="mt-2">
            <PhraseNotes explanation={explanation} usEquivalent={usEquivalent} displayLocale={displayLocale} illustration={illustration} />
          </div>
        )}
      </div>

      {showPinButton && onTogglePin && (
        <SensePinButton
          isPinned={isPinned}
          onToggle={onTogglePin}
          displayLocale={displayLocale}
          tutorialAttr={tutorialPinAttr}
        />
      )}
    </div>
  )
}
