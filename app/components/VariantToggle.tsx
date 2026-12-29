'use client'

import { ENGLISH_VARIANTS, type EnglishVariant } from '@/types/EnglishVariant'

type Props = {
  value: EnglishVariant
  onChange: (variant: EnglishVariant) => void
  /** ボタンの文字。既定は UK / US */
  labels?: Record<EnglishVariant, string>
  ariaLabel?: string
}

const DEFAULT_LABELS: Record<EnglishVariant, string> = { uk: 'UK', us: 'US' }

// 見出しのスペル・発音記号・音声の英米を切り替えるトグル（単語ページ・設定で共用）。
export default function VariantToggle({
  value,
  onChange,
  labels = DEFAULT_LABELS,
  ariaLabel = 'UK / US',
}: Props) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-line bg-zinc-100 p-1 w-fit"
      role="group"
      aria-label={ariaLabel}
    >
      {ENGLISH_VARIANTS.map((variant) => (
        <button
          key={variant}
          type="button"
          // カード全体のタップ（モーダルを開く）に伝えない
          onClick={(e) => { e.stopPropagation(); onChange(variant) }}
          aria-pressed={value === variant}
          className={[
            'rounded-full px-3 py-1 text-xs font-medium transition',
            value === variant
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-500 hover:text-primary-dark',
          ].join(' ')}
        >
          {labels[variant]}
        </button>
      ))}
    </div>
  )
}
