'use client'

import SegmentedToggle, { type SegmentedToggleOption } from '@/components/SegmentedToggle'

type DisplayLocale = 'en' | 'ja'

const OPTIONS: SegmentedToggleOption<DisplayLocale>[] = [
  { value: 'en', label: 'EN' },
  { value: 'ja', label: 'JA' },
]

type LanguageToggleProps = {
  value: DisplayLocale
  onChange: (locale: DisplayLocale) => void
}

// 日英表示を切り替える再利用用トグル。
export default function LanguageToggle({
  value,
  onChange,
}: LanguageToggleProps) {
  return (
    <SegmentedToggle
      options={OPTIONS}
      value={value}
      onChange={onChange}
      ariaLabel="Language toggle"
      className="self-start"
    />
  )
}
