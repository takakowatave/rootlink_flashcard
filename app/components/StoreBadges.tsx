'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { sendEvent } from '@/lib/ga'
import { STORE_LINKS, type AppKey, type StoreKey } from '@/lib/storeLinks'

/** どの種類のページに置いた案内か。GA4 の placement に入る */
export type CtaPlacement = 'lp' | 'word' | 'phrase' | 'phrase_british' | 'blog'

const BADGES: Array<{ store: StoreKey; src: string; alt: string; size: string }> = [
  { store: 'app_store', src: '/lp/appstore.png', alt: 'Download on the App Store', size: 'h-[52px] w-[156px] md:h-[54px] md:w-[145px]' },
  { store: 'google_play', src: '/lp/googleplay.png', alt: 'Get it on Google Play', size: 'h-[52px] w-[176px] md:h-[54px] md:w-[180px]' },
]

/**
 * ストアボタンの並び。未公開のアプリ（URL が空）は薄く表示してリンクにしない。
 * 表示されたら app_cta_view、押されたら app_store_click を GA4 に送る。
 * ページごとの内訳は GA4 が自動で付ける page_location で見る。
 */
export default function StoreBadges({ app, placement, className }: { app: AppKey; placement: CtaPlacement; className: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      sendEvent('app_cta_view', { app, placement })
      observer.disconnect()
    }, { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [app, placement])

  return (
    <div ref={ref} className={className}>
      {BADGES.map(({ store, src, alt, size }) => {
        const href = STORE_LINKS[app][store]
        return href ? (
          <a
            key={store}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => sendEvent('app_store_click', { app, store, placement })}
            className={`relative block ${size}`}
          >
            <Image src={src} alt={alt} fill className="object-contain" sizes="180px" />
          </a>
        ) : (
          <span key={store} aria-disabled="true" className={`relative block opacity-60 ${size}`}>
            <Image src={src} alt={`${alt}（近日公開）`} fill className="object-contain" sizes="180px" />
          </span>
        )
      })}
    </div>
  )
}
