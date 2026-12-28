'use client'

import { useEffect, useState } from 'react'
import { useEnglishVariant } from '@/lib/EnglishVariantProvider'
import { toUsSpelling } from '@/lib/usSpelling'
import { playAudioAtRate } from '@/lib/useTtsAudio'
import type { EnglishVariant } from '@/types/EnglishVariant'

// アメリカ式の発音記号と音声ファイル名（見出し語 → データ）。
// 発音記号は CMU Pronouncing Dictionary を元に作り、品詞で読みが変わる語などは手で直した。
// 音声はデッキの単語だけ用意してある。
// 約 500KB あるので、アメリカ式を選んだときに 1 回だけ取得する。
const US_HEADWORDS_URL = '/us-headwords.json'
const US_AUDIO_BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/word-audio/us`

type UsHeadword = { ipa: string; audio?: string }
type UsHeadwordMap = Record<string, UsHeadword>

let usHeadwords: UsHeadwordMap | null = null
let usHeadwordsRequest: Promise<UsHeadwordMap> | null = null

function loadUsHeadwords(): Promise<UsHeadwordMap> {
  usHeadwordsRequest ??= fetch(US_HEADWORDS_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`us-headwords: ${res.status}`)
      return res.json() as Promise<UsHeadwordMap>
    })
    .then((map) => (usHeadwords = map))
    .catch((err) => {
      usHeadwordsRequest = null // 次に単語を開いたときに取り直す
      throw err
    })
  return usHeadwordsRequest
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
  /** アメリカ発音の音声。無ければ undefined */
  usAudioUrl?: string
}

type HeadwordAudio = { play: () => Promise<void>; loading: boolean; unavailable: boolean }

/** 表示中の英米に合う見出し音声を選ぶ。合う音声が無ければ unavailable */
export function pickHeadwordAudio(shown: HeadwordVariant, ukAudio: HeadwordAudio): HeadwordAudio {
  const { usAudioUrl } = shown
  if (usAudioUrl) {
    return { play: async () => playAudioAtRate(usAudioUrl), loading: false, unavailable: false }
  }
  if (!shown.canPlayUkAudio) return { play: async () => {}, loading: false, unavailable: true }
  return ukAudio
}

export function useHeadwordVariant(headword: string, ukIpa?: string, dictionaryUsSpelling?: string): HeadwordVariant {
  const { variant } = useEnglishVariant()
  const [map, setMap] = useState<UsHeadwordMap | null>(usHeadwords)
  const [failed, setFailed] = useState(false)
  // 対応表から補う綴りはマウント後に足す（SSR の単語ページの本文を変えないため）
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    if (variant !== 'us' || map) return
    let cancelled = false
    setFailed(false)
    loadUsHeadwords()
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
    ipa: found?.ipa ?? (isUkFallback ? ukIpa : undefined),
    other: hasOther ? { variant: 'uk', spelling: headword } : undefined,
    isUkFallback,
    canPlayUkAudio: isUkFallback,
    usAudioUrl: found?.audio ? `${US_AUDIO_BASE}/${found.audio}.mp3` : undefined,
  }
}
