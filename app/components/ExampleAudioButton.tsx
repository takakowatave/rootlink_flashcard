'use client'

import AudioButton from '@/components/AudioButton'
import type { ExampleAudio } from '@/lib/exampleAudio'
import { messages } from '@/lib/i18n/messages'
import { useLocale } from '@/lib/LocaleProvider'
import { useTtsAudio } from '@/lib/useTtsAudio'

type Props = {
  audio: ExampleAudio
  onPlay?: () => void
  className?: string
}

/** 例文の横の音声アイコン。音声の取り込みと再生までこの部品が受け持つ */
export default function ExampleAudioButton({ audio, onPlay, className }: Props) {
  const locale = useLocale()
  const { play, loading, unavailable } = useTtsAudio({
    endpoint: audio.endpoint,
    body: audio.body,
    playbackRate: 1.2,
    initialUrl: audio.url ?? null,
  })
  return (
    <AudioButton
      onPlay={() => { onPlay?.(); void play() }}
      loading={loading}
      unavailable={unavailable}
      label={messages[locale].common.audioPlay}
      className={className}
    />
  )
}
