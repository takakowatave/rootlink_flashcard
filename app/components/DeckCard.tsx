'use client'

import Link from 'next/link'
import NewBadge from '@/components/NewBadge'
import { useDisplayLocale } from '@/lib/useDisplayLocale'

type Props = {
  label?: string
  title: string
  wordCount?: number
  imageSrc?: string
  /** 画像の収め方。default は 'cover'。横長の記事カバーなどは 'contain' で切らずに見せる */
  imageFit?: 'cover' | 'contain'
  /** 追加したばかりの教材。語数の横に NEW を出す */
  isNew?: boolean
  disabled?: boolean
  href?: string
  onClick?: () => void
  className?: string
}

export default function DeckCard({ label, title, wordCount, imageSrc, imageFit = 'cover', isNew, disabled, href, onClick, className }: Props) {
  const locale = useDisplayLocale()
  const wordsLabel = locale === 'en' ? `${wordCount} words` : `${wordCount} 語`
  const displayTitle = label ? `${label} ${title}` : title
  const baseClass = `relative bg-white border border-line rounded-2xl px-2 py-3 flex flex-col items-center justify-center gap-3 overflow-hidden transition-colors ${
    disabled
      ? 'opacity-40 cursor-not-allowed'
      : 'hover:border-primary active:scale-[0.98] cursor-pointer'
  } ${className ?? ''}`

  const inner = (
    <>
      <p className="text-[18px] font-bold text-[#020617] tracking-[-0.27px] leading-[21px] whitespace-nowrap">
        {displayTitle}
      </p>
      <div className="w-full aspect-[546/400] rounded-lg overflow-hidden">
        {imageSrc && (
          <img src={imageSrc} alt={displayTitle} className={`w-full h-full ${imageFit === 'contain' ? 'object-contain' : 'object-cover'}`} />
        )}
      </div>
      {(isNew || typeof wordCount === 'number') && (
        <div className="flex h-5 items-center gap-1.5">
          {isNew && <NewBadge />}
          {typeof wordCount === 'number' && (
            <p className="text-[12px] leading-none text-[#62748e] tracking-[-0.18px]">
              {wordsLabel}
            </p>
          )}
        </div>
      )}
    </>
  )

  if (!disabled && href) {
    return (
      <Link href={href} className={baseClass}>
        {inner}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      className={baseClass}
    >
      {inner}
    </button>
  )
}
