'use client'

import DeckCard from '@/components/DeckCard'
import DeckLabelBadge from '@/components/DeckLabelBadge'
import { DECK_CARD_WIDTH_CLASS } from '@/components/deckCardWidth'

export type DeckStripItem = {
  key: string
  label?: string
  title: string
  imageSrc?: string
  /** 画像の収め方。横長の記事カバーなどを切らずに見せるときは 'contain' */
  imageFit?: 'cover' | 'contain'
  wordCount?: number
  isNew?: boolean
  href: string
}

type Props = {
  /** ラベル (TOEIC / IELTS / ...)。未指定なら見出し行を出さない */
  label?: string
  /** 見出しの横に NEW を出す */
  labelIsNew?: boolean
  items: DeckStripItem[]
  /** カード幅を大きくしたいときに上書き。default: "w-[146px] sm:w-[180px]" */
  cardWidthClass?: string
}

/**
 * ラベルごとの教材を横スクロールする strip。
 * Dashboard / /decks / LP で共通利用するために切り出したもの。
 * カードサイズは Dashboard に揃えて 146-180px。
 */
export default function DeckScrollStrip({
  label,
  labelIsNew,
  items,
  cardWidthClass = DECK_CARD_WIDTH_CLASS,
}: Props) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      {label && <DeckLabelBadge label={label} isNew={labelIsNew} />}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {items.map((item) => (
          <DeckCard
            key={item.key}
            label={item.label}
            title={item.title}
            imageSrc={item.imageSrc}
            imageFit={item.imageFit}
            wordCount={item.wordCount}
            isNew={item.isNew}
            href={item.href}
            className={`shrink-0 ${cardWidthClass}`}
          />
        ))}
      </div>
    </section>
  )
}
