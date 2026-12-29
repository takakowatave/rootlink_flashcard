'use client'

import type { ComponentProps } from 'react'
import PhraseCard from '@/components/PhraseCard'
import { useTtsAudio } from '@/lib/useTtsAudio'

type Props = Omit<
  ComponentProps<typeof PhraseCard>,
  'onPlayHeadword' | 'headwordAudioLoading' | 'onPlayExample' | 'exampleAudioLoading'
>

/** 見出しと例文の音声ボタンをつないだ表現カード。一覧・My単語帳・記事の埋め込みで使う */
export default function PhraseCardWithAudio(props: Props) {
  const example = useTtsAudio({
    endpoint: '/audio/phrase',
    body: { phrase_card_id: props.card.id },
    playbackRate: 1.2,
  })
  const headword = useTtsAudio({
    endpoint: '/audio/phrase/headword',
    body: { phrase_card_id: props.card.id },
  })

  return (
    <PhraseCard
      {...props}
      onPlayHeadword={headword.play}
      headwordAudioLoading={headword.loading}
      onPlayExample={example.play}
      exampleAudioLoading={example.loading}
    />
  )
}
