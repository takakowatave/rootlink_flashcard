'use client'

import { useEffect, useState } from 'react'
import { useProgressRouter } from '@/lib/navigationProgress'
import { getCurrentUser } from '@/lib/currentUser'
import { supabase } from '@/lib/supabaseClient'
import PhraseCard, { type PhraseCardData } from '@/components/PhraseCard'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { ensureNativeGuestSession } from '@/lib/ensureNativeGuestSession'
import { useTtsAudio } from '@/lib/useTtsAudio'
import { stripPhraseParens } from '@/lib/phraseDisplay'

export type EmbeddedPhrase = PhraseCardData & {
  // 表現イラスト（ある表現だけ）。記事ではカードの直前にチェキ風で出す
  illustrationSrc?: string
}

export default function PhraseCardEmbed({ phrase, linked = true }: {
  phrase: EmbeddedPhrase
  /** false ならカードを押しても熟語ページへ移動しない（クイズの途中など） */
  linked?: boolean
}) {
  const router = useProgressRouter()
  const [isSaved, setIsSaved] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

  const example = useTtsAudio({
    endpoint: '/audio/phrase',
    body: { phrase_card_id: phrase.id },
    playbackRate: 1.2,
  })
  const headword = useTtsAudio({
    endpoint: '/audio/phrase/headword',
    body: { phrase_card_id: phrase.id },
  })

  useEffect(() => {
    let alive = true
    getCurrentUser().then(async (user) => {
      if (!user || !alive) return
      setUserId(user.id)
      const { data } = await supabase
        .from('saved_phrase_cards')
        .select('id')
        .eq('user_id', user.id)
        .eq('phrase_card_id', phrase.id)
        .maybeSingle()
      if (alive) setIsSaved(!!data)
    })
    return () => { alive = false }
  }, [phrase.id])

  const handleSave = async () => {
    const ok = await ensureNativeGuestSession()
    if (!ok) { setShowModal(true); return }
    const user = await getCurrentUser()
    const uid = user?.id ?? userId
    if (!uid) { setShowModal(true); return }
    if (isSaved) {
      await supabase.from('saved_phrase_cards')
        .delete()
        .eq('user_id', uid)
        .eq('phrase_card_id', phrase.id)
      setIsSaved(false)
    } else {
      await supabase.from('saved_phrase_cards')
        .insert({ user_id: uid, phrase_card_id: phrase.id })
      setIsSaved(true)
    }
  }

  const href = `/word/${stripPhraseParens(phrase.phrase).replace(/\s+/g, '_')}`

  return (
    <div className="not-prose my-6">
      {showModal && <SignupRequiredModal onClose={() => setShowModal(false)} />}
      <PhraseCard
        card={phrase}
        isSaved={isSaved}
        onSave={handleSave}
        onClick={linked ? () => router.push(href) : null}
        onPlayHeadword={headword.play}
        headwordAudioLoading={headword.loading}
        onPlayExample={example.play}
        exampleAudioLoading={example.loading}
        bordered
      />
    </div>
  )
}
