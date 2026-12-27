'use client'

import { useEffect, useState } from 'react'
import { useEnglishVariant } from '@/lib/EnglishVariantProvider'
import { toUsSpelling } from '@/lib/usSpelling'
import type { EnglishVariant } from '@/types/EnglishVariant'

// アメリカ式の発音記号（見出し語 → IPA）。CMU Pronouncing Dictionary を元に作り、
// 品詞で読みが変わる語などは手で直した静的ファイル。
// 約 300KB あるので、アメリカ式を選んだときに 1 回だけ取得する。
const US_IPA_URL = '/us-ipa.json'
type UsIpaMap = Record<string, string>

let usIpa: UsIpaMap | null = null
let usIpaRequest: Promise<UsIpaMap> | null = null

function loadUsIpa(): Promise<UsIpaMap> {
  usIpaRequest ??= fetch(US_IPA_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`us-ipa: ${res.status}`)
      return res.json() as Promise<UsIpaMap>
    })
    .then((map) => (usIpa = map))
    .catch((err) => {
      usIpaRequest = null // 次に単語を開いたときに取り直す
      throw err
    })
  return usIpaRequest
}

export type HeadwordVariant = {
  spelling: string
  ipa?: string
  /** もう一方の綴り。英米で同じなら undefined */
  other?: { variant: EnglishVariant; spelling: string }
  /** アメリカ式を選んでいるが、この語のデータが無いのでイギリス式を見せている */
  isUkFallback: boolean
  /** 見出しの音声（イギリス発音）を鳴らしてよいか。アメリカ式の表示中に英音声は流さない */
  canPlayUkAudio: boolean
}

export function useHeadwordVariant(headword: string, ukIpa?: string, dictionaryUsSpelling?: string): HeadwordVariant {
  const { variant } = useEnglishVariant()
  const [map, setMap] = useState<UsIpaMap | null>(usIpa)
  const [failed, setFailed] = useState(false)
  // 対応表から補う綴りはマウント後に足す（SSR の単語ページの本文を変えないため）
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (variant !== 'us' || map) return
    let cancelled = false
    setFailed(false)
    loadUsIpa()
      .then((loaded) => { if (!cancelled) setMap(loaded) })
      .catch(() => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [variant, map, headword])

  const usSpelling = (mounted ? toUsSpelling(headword) : undefined) ?? dictionaryUsSpelling
  const hasOther = !!usSpelling && usSpelling !== headword

  if (variant === 'uk') {
    return {
      spelling: headword,
      ipa: ukIpa,
      other: hasOther ? { variant: 'us', spelling: usSpelling } : undefined,
      isUkFallback: false,
      canPlayUkAudio: true,
    }
  }

  const loading = !map && !failed
  const found = map && Object.hasOwn(map, headword) ? map[headword] : undefined
  const isUkFallback = !loading && !found
  return {
    spelling: usSpelling ?? headword,
    ipa: found ?? (isUkFallback ? ukIpa : undefined),
    other: hasOther ? { variant: 'uk', spelling: headword } : undefined,
    isUkFallback,
    canPlayUkAudio: isUkFallback,
  }
}
