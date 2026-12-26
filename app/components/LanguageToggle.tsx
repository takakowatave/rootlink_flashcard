'use client'

import type { DisplayLocale } from '@/types/DisplayLocale'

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
    <div
      className="inline-flex self-start items-center rounded-full border border-line bg-zinc-100 p-1 w-fit"
      role="group"
      aria-label="表示言語 / Language"
    >
      {/* 画面を日本語にするボタン */}
      <button
        type="button"
        onClick={() => onChange('ja')}
        aria-pressed={value === 'ja'}
        className={[
          'rounded-full px-3 py-1 text-xs font-medium transition',
          value === 'ja'
            ? 'bg-white text-zinc-900 shadow-sm'
            : 'text-zinc-500 hover:text-primary-dark',
        ].join(' ')}
      >
        日本語
      </button>

      {/* 画面を英語にするボタン */}
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={value === 'en'}
        className={[
          'rounded-full px-3 py-1 text-xs font-medium transition',
          value === 'en'
            ? 'bg-white text-zinc-900 shadow-sm'
            : 'text-zinc-500 hover:text-primary-dark',
        ].join(' ')}
      >
        English
      </button>
    </div>
  )
}
