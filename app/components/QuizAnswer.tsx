'use client'

import type { ReactNode } from 'react'
import { HiSpeakerWave } from 'react-icons/hi2'
import CardHeader from '@/components/CardHeader'
import IllustratedText from '@/components/IllustratedText'
import { splitJaHighlight } from '@/lib/jaHighlight'

// クイズの文・音声・答えの見た目。単語・熟語・瞬間英作文のどれもここの部品だけで組み立てる。
// 文字の大きさ・色・余白を変えるときはこのファイルを直し、各画面には書かない。

/** 出題文・答えの英文 */
export function QuizSentence({ children, lang }: { children: ReactNode; lang?: string }) {
  return <p lang={lang} className="text-2xl font-bold text-gray-800 leading-relaxed">{children}</p>
}

/** [テキスト, 覚える部分か] の並びを、覚える部分だけ色を変えて出す */
export function QuizHighlightedParts({ parts }: { parts: Array<[string, boolean]> }) {
  return (
    <>
      {parts.map(([part, hit], i) => <span key={i} className={hit ? 'text-quiz-review' : undefined}>{part}</span>)}
    </>
  )
}

/** 和訳。強調部分のデータがあればそれを、無ければ意味から推定した部分を光らせる */
export function QuizTranslationText({ text, meaning, highlight }: {
  text: string
  meaning: string
  highlight?: string[] | null
}) {
  if (!meaning && !highlight) return <>{text}</>
  return <QuizHighlightedParts parts={splitJaHighlight(meaning, text, highlight)} />
}

/** 文や見出し語の下に置く音声ボタンの行。children はボタンの左（発音記号など） */
export function QuizAudioRow({ onPlay, loading = false, disabled = false, label, children }: {
  onPlay: () => void
  loading?: boolean
  disabled?: boolean
  label?: string
  children?: ReactNode
}) {
  return (
    <div className={`mt-2 h-5 text-gray-400 ${children === undefined ? '' : 'flex items-center gap-2'}`}>
      {children}
      <button
        type="button"
        onClick={onPlay}
        disabled={loading || disabled}
        aria-label={label}
        className="p-1 hover:text-primary-dark transition-colors disabled:opacity-50"
      >
        {loading
          ? <svg className="size-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" /></svg>
          : <HiSpeakerWave className="size-5" />}
      </button>
    </div>
  )
}

/** 答えを見たあとに線で区切って出すまとまり */
export function QuizAnswerSection({ children }: { children: ReactNode }) {
  return <div className="mt-5 pt-4 border-t border-line">{children}</div>
}

type Props = {
  /** 見出しの上に置くラベル（Badge） */
  badge?: ReactNode
  /** 答えの中に見出しを出すとき（瞬間英作文の覚える表現）。単語クイズは上に見出しがあるので渡さない */
  title?: string
  isSaved?: boolean
  /** 渡さないと保存ボタンを出さない */
  onSave?: () => void
  meaning: string
  example?: ReactNode
  exampleJa?: ReactNode
  /** 意味の右に出すイラスト */
  illustration?: { src: string; alt: string }
  /** 語源や解説の囲み */
  children?: ReactNode
}

/** 答えのカード。見出し・意味・例文・解説の順に並べる */
export default function QuizAnswer({ badge, title, isSaved = false, onSave, meaning, example, exampleJa, illustration, children }: Props) {
  return (
    <QuizAnswerSection>
      {badge}
      {title && <CardHeader title={title} isSaved={isSaved} onSave={onSave} headingLevel="h2" />}
      <IllustratedText illustrationSrc={illustration?.src} alt={illustration?.alt ?? ''}>
        <p className="text-xl font-semibold text-gray-800">{meaning}</p>
      </IllustratedText>
      {example && (
        <div className="mt-3 bg-gray-50 rounded-xl p-3 text-base">
          <p className="text-gray-700 leading-relaxed">{example}</p>
          {exampleJa && <p className="text-gray-400 mt-1.5 leading-relaxed">{exampleJa}</p>}
        </div>
      )}
      {children}
    </QuizAnswerSection>
  )
}
