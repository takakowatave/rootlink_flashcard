'use client'

import { useProgressRouter } from '@/lib/navigationProgress'
import type { PhraseCardData } from '@/components/PhraseCard'
import PhraseCardWithAudio from '@/components/PhraseCardWithAudio'
import SignupRequiredModal from '@/components/SignupRequiredModal'
import { usePhraseSave } from '@/lib/usePhraseSave'
import { stripPhraseParens } from '@/lib/phraseDisplay'

export type EmbeddedPhrase = PhraseCardData & {
  // 表現イラスト（ある表現だけ）。記事ではカードの直前にチェキ風で出す
  illustrationSrc?: string
}

export default function PhraseCardEmbed({ phrase }: { phrase: EmbeddedPhrase }) {
  const router = useProgressRouter()
  const { isSaved, toggleSave, signupRequired, closeSignup } = usePhraseSave(phrase.id)

  const href = `/word/${stripPhraseParens(phrase.phrase).replace(/\s+/g, '_')}`

  return (
    <div className="not-prose my-6">
      {signupRequired && <SignupRequiredModal onClose={closeSignup} />}
      <PhraseCardWithAudio
        card={phrase}
        isSaved={isSaved}
        onSave={toggleSave}
        onClick={() => router.push(href)}
        bordered
      />
    </div>
  )
}
