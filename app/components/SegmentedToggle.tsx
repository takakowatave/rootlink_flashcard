'use client'

export type SegmentedToggleOption<T extends string> = {
  value: T
  label: string
}

type Props<T extends string> = {
  options: SegmentedToggleOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}

// 横並びの選択肢から1つを選ぶトグルの共通の見た目。
// 英米（VariantToggle）・日英（LanguageToggle）・My単語帳の単語/熟語で共用する。
export default function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: Props<T>) {
  return (
    <div
      className={`inline-flex items-center rounded-full border border-line bg-zinc-100 p-1 w-fit ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          // カード全体のタップ（モーダルを開く）に伝えない
          onClick={(e) => { e.stopPropagation(); onChange(option.value) }}
          aria-pressed={value === option.value}
          className={[
            'rounded-full px-3 py-1 text-xs font-medium transition',
            value === option.value
              ? 'bg-white text-zinc-900 shadow-sm'
              : 'text-zinc-500 hover:text-primary-dark',
          ].join(' ')}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
