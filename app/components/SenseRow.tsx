'use client'

import type { DisplayLocale } from '@/types/DisplayLocale'
import type { ExampleAudio } from '@/lib/exampleAudio'
import SenseExample from '@/components/SenseExample'
import SensePinButton from '@/components/SensePinButton'
import Badge from '@/components/Badge'
import GrammarTags, { isRegisterTag, getDisplayedGrammarTag } from '@/components/GrammarTags'
import DomainTag from '@/components/DomainTag'
import { LOCALE_LABEL, pickLabel } from '@/lib/phraseLabels'
import PhraseNotes from '@/components/PhraseNotes'

type Props = {
  meaning: string
  ordinal?: number
  example?: string | null
  translation?: string | null
  displayLocale: DisplayLocale
  // 例文の音声。音声が無い例文のときだけ null を渡す
  exampleAudio: ExampleAudio | null
  grammarTags?: string[]
  // その意味だけがイギリス英語などのとき（en-GB）
  region?: string | null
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
  // その意味が使われる分野（computing / medicine など）
  domains?: string[]
}

export default function SenseRow({
  meaning,
  ordinal,
  example,
  translation,
  displayLocale,
  exampleAudio,
  grammarTags,
  region,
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
  domains,
}: Props) {
  // 口語・軽蔑的などの位相ラベルは、補足があるときだけ灰色の囲みの見出しにする。
  // 補足が無いときに囲みを出すと中身がラベルだけの空き箱に見えるので、意味のすぐ下にラベルだけ出す
  const registerLabels = [...new Set((grammarTags ?? []).filter(isRegisterTag).map((t) => getDisplayedGrammarTag(t, displayLocale)))]
  // 可算・他動詞・イギリス英語など、意味の下に四角い枠で並べるもの
  const regionLabel = pickLabel(LOCALE_LABEL, region, displayLocale)
  const inlineTags = [
    ...(grammarTags ?? []).filter((t) => !isRegisterTag(t)),
    ...(regionLabel ? [regionLabel] : []),
  ]
  const registerBadges = registerLabels.map((label) => (
    <Badge key={label} shape="square">{label}</Badge>
  ))
  const showInlineRegister = !note && registerLabels.length > 0
  return (
    // 縦の間隔は意味・ラベル・例文・和訳のあいだを全部 8px にそろえる。意味どうしの間隔は親の gap で決める
    <div className="group">
      {/* ピンは意味の行だけに置く。例文や囲みは右端まで使い、音声ボタンとピンの右端をそろえる */}
      <div className="flex items-start gap-2">
        <p className="flex-1 min-w-0 text-base font-medium text-black">
          {ordinal != null && (
            <span className="text-muted mr-2">{ordinal}.</span>
          )}
          {meaning}
          {domains?.map((d) => <DomainTag key={d} domain={d} displayLocale={displayLocale} />)}
        </p>
        {showPinButton && onTogglePin && (
          <div className="-my-2 shrink-0">
            <SensePinButton
              isPinned={isPinned}
              onToggle={onTogglePin}
              displayLocale={displayLocale}
              tutorialAttr={tutorialPinAttr}
            />
          </div>
        )}
      </div>

      {(inlineTags.length > 0 || showInlineRegister) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {inlineTags.length > 0 && <GrammarTags tags={inlineTags} displayLocale={displayLocale} />}
          {showInlineRegister && registerBadges}
        </div>
      )}

      {note && (
        <div className="mt-2 flex flex-col gap-2 rounded-lg bg-surface px-3 py-2">
          {registerLabels.length > 0 && <div className="flex flex-wrap gap-2">{registerBadges}</div>}
          <p className="text-sm leading-relaxed text-gray-800">{note}</p>
        </div>
      )}

      <SenseExample
        example={example}
        translation={translation}
        displayLocale={displayLocale}
        audio={exampleAudio}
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
  )
}
