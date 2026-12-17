'use client'

import type { RefObject } from 'react'
import { useRouter } from 'next/navigation'
import { MdIosShare, MdArrowBackIosNew } from 'react-icons/md'
import { HiSearch } from 'react-icons/hi'
import type { DisplayLocale } from '@/types/DisplayLocale'
import { messages } from '@/lib/i18n/messages'

type Props = {
  /** 検索窓に表示する語（見ている単語・熟語） */
  query: string
  displayLocale: DisplayLocale
  /** 渡したときだけ共有ボタンを出す */
  onShare?: () => void
  shareBtnRef?: RefObject<HTMLButtonElement>
}

/**
 * SP の単語・熟語ページ上部の帯（戻る + 検索窓 + 共有）。
 * SP ではロゴの Header を隠しているので、iOS の時刻表示に被らないよう safe-area 分を上に取る。
 * Figma xe5UwVx38JWu5doqwXczQu / 2897:6526 準拠。
 */
export default function WordTopBar({ query, displayLocale, onShare, shareBtnRef }: Props) {
  const router = useRouter()
  const t = messages[displayLocale].word
  return (
    <div className="md:hidden sticky top-0 z-30 bg-white border-b border-line pt-[env(safe-area-inset-top)]">
      <div className="max-w-[600px] mx-auto h-14 flex items-center gap-2 px-2">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              router.back()
            } else {
              router.push('/dashboard')
            }
          }}
          className="p-2 rounded-full hover:bg-primary-subtle text-muted shrink-0"
          aria-label={t.back}
        >
          <MdArrowBackIosNew className="size-6" />
        </button>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-mobile-search', { detail: { initialValue: query } }))}
          className="flex-1 min-w-0 h-[33px] flex items-center gap-2 bg-white border border-line rounded-full pl-4 pr-3 text-left"
          aria-label={t.openSearch}
        >
          <span className="flex-1 min-w-0 truncate text-sm text-black">{query}</span>
          <HiSearch className="size-5 text-muted shrink-0" />
        </button>
        {onShare && (
          <button
            ref={shareBtnRef}
            type="button"
            onClick={onShare}
            className="p-2 rounded-full hover:bg-primary-subtle text-muted shrink-0"
            aria-label={t.share}
          >
            <MdIosShare className="size-6" />
          </button>
        )}
      </div>
    </div>
  )
}
