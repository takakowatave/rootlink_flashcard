'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import NavigationProgressBar from '@/components/NavigationProgressBar'
import { NAVIGATION_START_EVENT, startNavigationProgress } from '@/lib/navigationProgress'
import { useDisplayLocale } from '@/lib/useDisplayLocale'
import { messages } from '@/lib/i18n/messages'

// 通信が切れたときなどに出しっぱなしにしない
const GIVE_UP_MS = 20_000

/**
 * リンクを押した瞬間から次の画面が出るまで、読み込み中の表示を出す。AppShell に1つだけ置く。
 * 押しても画面を移らずモーダルを開くだけの <a> には data-no-progress を付ける。
 */
export default function NavigationProgress() {
  const pathname = usePathname()
  const locale = useDisplayLocale()
  const [active, setActive] = useState(false)

  useEffect(() => { setActive(false) }, [pathname])

  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => setActive(false), GIVE_UP_MS)
    return () => clearTimeout(timer)
  }, [active])

  useEffect(() => {
    const onStart = () => setActive(true)
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      // カード型リンクの中にある音声・保存ボタンは画面を切り替えないので、先に当たったほうで判断する
      const link = e.target instanceof Element ? e.target.closest('a[href], button') : null
      if (!(link instanceof HTMLAnchorElement) || link.dataset.noProgress !== undefined) return
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return
      startNavigationProgress(link.href)
    }
    // 途中で stopPropagation されても拾えるよう、先に受け取る
    document.addEventListener('click', onClick, true)
    window.addEventListener(NAVIGATION_START_EVENT, onStart)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener(NAVIGATION_START_EVENT, onStart)
    }
  }, [])

  return active ? <NavigationProgressBar label={messages[locale].quizSession.loading} /> : null
}
