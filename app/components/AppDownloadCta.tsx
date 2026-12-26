'use client'

import { useEffect, useState } from 'react'
import LPCta from '@/components/LPCta'
import CuppaCta from '@/components/CuppaCta'
import type { CtaPlacement } from '@/components/StoreBadges'
import { useLocale } from '@/lib/LocaleProvider'
import { isNativePlatform } from '@/lib/isNativePlatform'
import { CUPPA_RELEASED } from '@/lib/storeLinks'

const LEAD = {
  ja: '英単語を語源で覚えるアプリ RootLink',
  en: 'RootLink: learn words by their roots',
}

// 検索から来る人が多いページ（単語・熟語・ブログ）の末尾に置くアプリの案内。LP の部品をそのまま使う。
// アプリの中 (iOS / Android) では、すでに入れている人しか見ないので出さない。
export default function AppDownloadCta({ placement, className }: { placement: CtaPlacement; className?: string }) {
  const userLocale = useLocale()
  // 熟語とブログは本文が日本語なので、ブラウザ言語にかかわらず日本語で出す
  const locale = placement === 'word' ? userLocale : 'ja'
  const [isNative, setIsNative] = useState(false)
  useEffect(() => setIsNative(isNativePlatform()), [])
  if (isNative) return null

  return (
    <div className={className}>
      {placement === 'phrase_british' && CUPPA_RELEASED
        ? <CuppaCta placement={placement} />
        : <LPCta locale={locale} placement={placement} lead={LEAD[locale]} />}
    </div>
  )
}
