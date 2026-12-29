'use client'

import { useProgressRouter } from '@/lib/navigationProgress'
import PhraseCard, { type PhraseCardData } from '@/components/PhraseCard'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { usePhraseSave } from '@/lib/usePhraseSave'
import { useTtsAudio } from '@/lib/useTtsAudio'
import { stripPhraseParens } from '@/lib/phraseDisplay'

export type EmbeddedPhrase = PhraseCardData & {
  // 表現イラスト（ある表現だけ）。記事ではカードの直前にチェキ風で出す
  illustrationSrc?: string
}

export default function PhraseCardEmbed({ phrase }: { phrase: EmbeddedPhrase }) {
  const router = useProgressRouter()
  const { isSaved, toggleSave, signupRequired, closeSignup } = usePhraseSave(phrase.id)

  const example = useTtsAudio({
    endpoint: '/audio/phrase',
    body: { phrase_card_id: phrase.id },
    playbackRate: 1.2,
  })
  const headword = useTtsAudio({
    endpoint: '/audio/phrase/headword',
    body: { phrase_card_id: phrase.id },
  })

  const href = `/word/${stripPhraseParens(phrase.phrase).replace(/\s+/g, '_')}`

  return (
    <div className="not-prose my-6">
      {signupRequired && <SignupRequiredModal onClose={closeSignup} />}
      <PhraseCard
        card={phrase}
        isSaved={isSaved}
        onSave={toggleSave}
        onClick={() => router.push(href)}
        onPlayHeadword={headword.play}
        headwordAudioLoading={headword.loading}
        onPlayExample={example.play}
        exampleAudioLoading={example.loading}
        bordered
      />
    </div>
  )
}
