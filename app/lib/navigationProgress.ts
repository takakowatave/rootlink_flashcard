'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'

/** 画面の切り替えが始まったことを NavigationProgress に知らせるイベント */
export const NAVIGATION_START_EVENT = 'rootlink-navigation-start'

/** 行き先が今と同じパスなら画面は切り替わらないので知らせない */
export function startNavigationProgress(href: string) {
  const to = new URL(href, window.location.href)
  if (to.origin !== window.location.origin || to.pathname === window.location.pathname) return
  window.dispatchEvent(new Event(NAVIGATION_START_EVENT))
}

/**
 * useRouter の代わりに使う。push / replace した瞬間に読み込み表示が出る。
 * <Link> は NavigationProgress がクリックを見ているので、こちらは不要。
 */
export function useProgressRouter(): ReturnType<typeof useRouter> {
  const router = useRouter()
  return useMemo(
    () => ({
      ...router,
      push: (href, options) => {
        startNavigationProgress(href)
        router.push(href, options)
      },
      replace: (href, options) => {
        startNavigationProgress(href)
        router.replace(href, options)
      },
    }),
    [router],
  )
}
