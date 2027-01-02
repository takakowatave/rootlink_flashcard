'use client'

import { useEffect, useState } from 'react'
import FeaturedDeckCard from '@/components/FeaturedDeckCard'
import StoreBadges, { type CtaPlacement } from '@/components/StoreBadges'
import { useLocale } from '@/lib/LocaleProvider'
import { isNativePlatform } from '@/lib/isNativePlatform'
import { CUPPA_RELEASED } from '@/lib/storeLinks'

const ROOTLINK_COPY = {
  ja: { title: 'アプリ RootLink', description: '英単語を語源とクイズで覚える' },
  en: { title: 'RootLink app', description: 'Learn words by their roots and review with quizzes' },
}

const BADGES_CLASS = 'flex items-center justify-center gap-2'

// 検索から来る人が多いページ（単語・熟語・ブログ）に置くアプリの案内カード。
// イギリス英語の熟語には Cuppa English も出し、Cuppa がストアで公開されたら Cuppa だけにする。
// スマホ幅では出さない（全ページ共通。余白も残さないよう、外側の余白は className で渡す）。
// アプリの中 (iOS / Android) では、すでに入れている人しか見ないので出さない。
export default function AppDownloadCta({ placement, className }: { placement: CtaPlacement; className?: string }) {
  const userLocale = useLocale()
  // 熟語とブログは本文が日本語なので、ブラウザ言語にかかわらず日本語で出す
  const locale = placement === 'word' ? userLocale : 'ja'
  const [isNative, setIsNative] = useState(false)
  useEffect(() => setIsNative(isNativePlatform()), [])
  if (isNative) return null

  const isBritish = placement === 'phrase_british'

  return (
    <div className={`hidden flex-col gap-3 md:flex ${className ?? ''}`}>
      {isBritish && (
        <FeaturedDeckCard
          title="アプリ Cuppa English"
          description="この表現をイラスト・音声・英作文クイズで覚える"
          imageSrc="/cuppa-app/icon.png"
          countLabel={CUPPA_RELEASED ? undefined : '近日公開'}
          href="/cuppa/app"
          ctaLabel="アプリを見る"
          action={CUPPA_RELEASED ? <StoreBadges app="cuppa" placement={placement} className={BADGES_CLASS} /> : undefined}
        />
      )}
      {!(isBritish && CUPPA_RELEASED) && (
        <FeaturedDeckCard
          title={ROOTLINK_COPY[locale].title}
          description={ROOTLINK_COPY[locale].description}
          imageSrc="/rootlink-icon.png"
          imageClassName="border border-line"
          action={<StoreBadges app="rootlink" placement={placement} className={BADGES_CLASS} />}
        />
      )}
    </div>
  )
}
