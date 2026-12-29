'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { ensureNativeGuestSession } from '@/lib/ensureNativeGuestSession'

/**
 * 表現カードの保存（saved_phrase_cards）。保存した表現は My単語帳に出る。
 * phraseCardId がまだ無い表現は、押したときに createCard で用意してから保存する
 */
export function usePhraseSave(phraseCardId: string | null, createCard?: () => Promise<string | null>) {
  const [isSaved, setIsSaved] = useState(false)
  const [createdId, setCreatedId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [signupRequired, setSignupRequired] = useState(false)
  const cardId = phraseCardId ?? createdId

  useEffect(() => {
    if (!phraseCardId) return
    let alive = true
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('saved_phrase_cards')
        .select('id')
        .eq('user_id', user.id)
        .eq('phrase_card_id', phraseCardId)
        .limit(1)
        .maybeSingle()
      if (alive) setIsSaved(!!data)
    })().catch(e => console.error('保存状態の読み込みに失敗しました:', e))
    return () => { alive = false }
  }, [phraseCardId])

  const toggleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      const { data: { user } } = await ensureNativeGuestSession()
        ? await supabase.auth.getUser()
        : { data: { user: null } }
      if (!user) { setSignupRequired(true); return }

      const id = cardId ?? await createCard?.()
      if (!id) return
      if (!cardId) setCreatedId(id)

      const { error } = isSaved
        ? await supabase.from('saved_phrase_cards').delete().eq('user_id', user.id).eq('phrase_card_id', id)
        : await supabase.from('saved_phrase_cards').upsert(
            { user_id: user.id, phrase_card_id: id },
            { onConflict: 'user_id,phrase_card_id', ignoreDuplicates: true },
          )
      if (error) console.error('表現を保存できませんでした:', error)
      else setIsSaved(!isSaved)
    } catch (e) {
      console.error('表現を保存できませんでした:', e)
    } finally {
      setSaving(false)
    }
  }

  return { isSaved, toggleSave, signupRequired, closeSignup: () => setSignupRequired(false) }
}
