'use client'

import { startNavigationProgress } from './navigationProgress'

/**
 * 検索から単語ページへ移る直前に呼ぶ (Header / SearchBox / MobileSearchOverlay 共通)。
 *
 * /word/[word] は一度作った画面を使い回す (ISR)。まだ辞書に無かったときに開かれた語は
 * 「見つかりません」の画面が残っているので、そのときだけ捨てて作り直させる。
 * 毎回捨てると、できている画面まで検索のたびに作り直しになり、数秒待たされる。
 */
export async function prepareWordPage(url: string): Promise<void> {
  const word = url.match(/^\/word\/([^/?#]+)/)?.[1]
  if (!word) return
  startNavigationProgress(url)
  try {
    const res = await fetch(url, { method: 'HEAD' })
    if (res.status !== 404) return
    await fetch('/api/revalidate-word', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: decodeURIComponent(word).replace(/_/g, ' ') }),
    })
  } catch {
    // 失敗しても遷移は続ける。古い画面が最長 24h 残るだけ
  }
}
