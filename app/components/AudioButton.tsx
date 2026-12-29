import type { MouseEvent } from 'react'
import { HiSpeakerWave } from 'react-icons/hi2'

type Props = {
  onPlay: () => void
  loading?: boolean
  /** その語に音声が無いと分かったあとは true。薄くして押せなくする */
  unavailable?: boolean
  label: string
  /** lg: 見出しの横 / md: 例文やクイズの文の横 */
  size?: 'md' | 'lg'
  /** 余白など配置用のクラスのみ。見た目のクラスは渡さない */
  className?: string
}

/** 音声アイコン。見出し・例文・クイズのどの画面もこの部品を使う */
export default function AudioButton({ onPlay, loading = false, unavailable = false, label, size = 'md', className = '' }: Props) {
  const handleClick = (e: MouseEvent) => {
    // カード全体がリンクやボタンになっている画面で、音声を押してもページを移らないようにする
    e.preventDefault()
    e.stopPropagation()
    onPlay()
  }
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading || unavailable}
      aria-label={label}
      className={`shrink-0 text-muted disabled:cursor-not-allowed ${className}`}
    >
      <HiSpeakerWave className={`${size === 'lg' ? 'size-6' : 'size-5'} ${unavailable ? 'opacity-30' : loading ? 'animate-pulse' : ''}`} />
    </button>
  )
}
