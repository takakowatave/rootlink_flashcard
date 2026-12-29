'use client'

import type { MouseEvent as ReactMouseEvent } from 'react'
import { HiBookmark, HiOutlineBookmark } from 'react-icons/hi2'
import { useLocale } from '@/lib/LocaleProvider'
import { messages } from '@/lib/i18n/messages'

type Props = {
  isSaved: boolean
  onSave: (e: ReactMouseEvent) => void
  ariaLabels?: { saved?: string; save?: string }
  tutorialAttr?: boolean
  // 並べる場所ごとの位置合わせ（margin）だけを渡す
  className?: string
}

/** 単語・熟語の保存ボタン（ブックマーク）。アイコンの形・大きさ・色はここだけで決める */
export default function SaveButton({ isSaved, onSave, ariaLabels, tutorialAttr = false, className = '' }: Props) {
  const c = messages[useLocale()].common
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onSave(e) }}
      {...(tutorialAttr ? { 'data-tutorial': 'save-button' } : {})}
      aria-label={isSaved ? (ariaLabels?.saved ?? c.savedLabel) : (ariaLabels?.save ?? c.saveLabel)}
      // touch-manipulation: iOS WebView の 300ms タップ遅延を排除
      className={`p-2 touch-manipulation ${className}`.trim()}
    >
      {isSaved
        ? <HiBookmark className="size-6 text-muted" />
        : <HiOutlineBookmark className="size-6 text-primary" />}
    </button>
  )
}
