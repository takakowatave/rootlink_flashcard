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
  /** sm は発音記号の横など、文字の並びに添えるときの小さいサイズ */
  size?: SegmentedToggleSize
  className?: string
}

type SegmentedToggleSize = 'sm' | 'md'

// sm は見た目だけ小さくし、押せる範囲は after で上下左右に広げて高さ 44px を保つ
const SIZES: Record<SegmentedToggleSize, { group: string; button: string }> = {
  sm: {
    group: 'p-0.5',
    button:
      "relative px-2 py-px text-[11px] leading-4 after:absolute after:inset-x-0 after:-inset-y-[13px] after:content-[''] first:after:-left-2 last:after:-right-2",
  },
  md: { group: 'p-1', button: 'px-3 py-1 text-xs' },
}

// 横並びの選択肢から1つを選ぶトグルの共通の見た目。
// 英米（VariantToggle）・日英（LanguageToggle）・My単語帳の単語/熟語で共用する。
export default function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className = '',
}: Props<T>) {
  return (
    <div
      className={`inline-flex items-center rounded-full border border-line bg-zinc-100 w-fit ${SIZES[size].group} ${className}`}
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
            'rounded-full font-medium transition',
            SIZES[size].button,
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
