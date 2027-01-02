'use client'

import SegmentedToggle from '@/components/SegmentedToggle'
import { ENGLISH_VARIANTS, type EnglishVariant } from '@/types/EnglishVariant'

type Props = {
  value: EnglishVariant
  onChange: (variant: EnglishVariant) => void
  /** ボタンの文字。既定は UK / US */
  labels?: Record<EnglishVariant, string>
  ariaLabel?: string
  size?: 'sm' | 'md'
}

const DEFAULT_LABELS: Record<EnglishVariant, string> = { uk: 'UK', us: 'US' }

// 見出しのスペル・発音記号・音声の英米を切り替えるトグル（単語ページ・設定で共用）。
export default function VariantToggle({
  value,
  onChange,
  labels = DEFAULT_LABELS,
  ariaLabel = 'UK / US',
  size,
}: Props) {
  return (
    <SegmentedToggle
      options={ENGLISH_VARIANTS.map((variant) => ({ value: variant, label: labels[variant] }))}
      value={value}
      onChange={onChange}
      ariaLabel={ariaLabel}
      size={size}
    />
  )
}
