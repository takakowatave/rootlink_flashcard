'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DEFAULT_ENGLISH_VARIANT,
  ENGLISH_VARIANT_STORAGE_KEY,
  isEnglishVariant,
  type EnglishVariant,
} from '@/types/EnglishVariant'
import { getCurrentUser } from '@/lib/currentUser'
import { supabase } from '@/lib/supabaseClient'

// 英米切り替えの選択を全画面で共有する。
//
// SSR と初回描画は必ず 'uk'。検索エンジンに見える単語ページの中身を変えないため。
// マウント後に localStorage（同じ端末での即時反映用）→ profiles.english_variant
// （端末横断の保存先）の順で読み、保存済みの選択に差し替える。
type EnglishVariantContextValue = {
  variant: EnglishVariant
  setVariant: (variant: EnglishVariant) => void
}

const EnglishVariantContext = createContext<EnglishVariantContextValue>({
  variant: DEFAULT_ENGLISH_VARIANT,
  setVariant: () => {},
})

function writeCache(variant: EnglishVariant) {
  try { window.localStorage.setItem(ENGLISH_VARIANT_STORAGE_KEY, variant) } catch {}
}

export function EnglishVariantProvider({ children }: { children: ReactNode }) {
  const [variant, setVariantState] = useState<EnglishVariant>(DEFAULT_ENGLISH_VARIANT)
  // profiles の読み込み中にユーザーが切り替えたら、遅れて届いた古い値で上書きしない
  const touchedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    try {
      const cached = window.localStorage.getItem(ENGLISH_VARIANT_STORAGE_KEY)
      if (isEnglishVariant(cached)) setVariantState(cached)
    } catch {}

    const loadSaved = async (userId: string) => {
      const { data } = await supabase
        .from('profiles')
        .select('english_variant')
        .eq('id', userId)
        .maybeSingle<{ english_variant: string | null }>()
      const saved = data?.english_variant
      if (cancelled || touchedRef.current || !isEnglishVariant(saved)) return
      setVariantState(saved)
      writeCache(saved)
    }

    getCurrentUser()
      .then((user) => (user ? loadSaved(user.id) : undefined))
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const setVariant = useCallback((next: EnglishVariant) => {
    touchedRef.current = true
    setVariantState(next)
    writeCache(next)
    getCurrentUser()
      .then(async (user) => {
        if (!user) return
        await supabase.from('profiles').update({ english_variant: next }).eq('id', user.id)
      })
      .catch(() => {})
  }, [])

  const value = useMemo(() => ({ variant, setVariant }), [variant, setVariant])
  return <EnglishVariantContext.Provider value={value}>{children}</EnglishVariantContext.Provider>
}

export function useEnglishVariant(): EnglishVariantContextValue {
  return useContext(EnglishVariantContext)
}
