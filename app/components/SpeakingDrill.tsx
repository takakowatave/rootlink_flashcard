'use client'

import { useEffect, useRef, useState } from 'react'
import { HiSpeakerWave } from 'react-icons/hi2'
import Button from '@/components/Button'
import EntryDetailModal from '@/components/EntryDetailModal'
import { displayPhrase, buildPhraseSpanRegex } from '@/lib/phraseDisplay'
import { splitJaHighlight } from '@/lib/jaHighlight'
import { useTtsAudio } from '@/lib/useTtsAudio'

// 瞬間英作文。和訳を見て英文を声に出し、答えと音声で確かめる。
// まずは管理者だけが開く /admin/eisakubun で使う。

export type SpeakingCard = {
  id: string
  phrase: string
  meaningJa: string
  exampleEn: string
  exampleJa: string
  exampleJaHighlight?: string[] | null
}

const ROUND_SIZE = 10

/** 覚える表現の単語を頭文字だけにする（look after → l___ a____） */
export function toInitialHint(text: string): string {
  return text.replace(/[A-Za-z]+/g, w => w[0] + '_'.repeat(w.length - 1))
}

/** 例文を [テキスト, 覚える表現か] に分ける */
function splitExample(phrase: string, example: string): Array<[string, boolean]> {
  const match = new RegExp(buildPhraseSpanRegex(phrase.toLowerCase().trim()), 'i').exec(example)
  if (!match) return [[example, false]]
  const end = match.index + match[0].length
  const parts: Array<[string, boolean]> = [
    [example.slice(0, match.index), false],
    [match[0], true],
    [example.slice(end), false],
  ]
  return parts.filter(([text]) => text !== '')
}

function Highlighted({ parts }: { parts: Array<[string, boolean]> }) {
  return (
    <>
      {parts.map(([text, hit], i) => (
        <span key={i} className={hit ? 'text-quiz-review' : undefined}>{text}</span>
      ))}
    </>
  )
}

function CardView({ card, onAnswer }: { card: SpeakingCard; onAnswer: (correct: boolean) => void }) {
  const [revealed, setRevealed] = useState(false)
  const [hintShown, setHintShown] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const audio = useTtsAudio({ endpoint: '/audio/phrase', body: { phrase_card_id: card.id } })

  const enParts = splitExample(card.phrase, card.exampleEn)
  const target = enParts.find(([, hit]) => hit)?.[0] ?? card.phrase

  const reveal = () => {
    setRevealed(true)
    audio.play().catch(() => {})
  }

  return (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-8 pb-5">
        <p className="text-sm text-dim mb-3">英語で言ってみよう</p>
        <p className="text-2xl font-bold text-gray-800 leading-relaxed">
          <Highlighted parts={splitJaHighlight(card.meaningJa, card.exampleJa, card.exampleJaHighlight)} />
        </p>

        {!revealed && (
          <div className="mt-6 h-10 flex items-center">
            {hintShown ? (
              <p className="text-lg text-quiz-review tracking-widest">{toInitialHint(target)}</p>
            ) : (
              <Button onClick={() => setHintShown(true)} variant="secondary" size="sm">ヒントを見る</Button>
            )}
          </div>
        )}

        {revealed && (
          <div className="mt-6 pt-6 border-t border-line">
            <p lang="en" className="text-2xl font-bold text-gray-800 leading-relaxed">
              <Highlighted parts={enParts} />
            </p>
            <button
              onClick={audio.play}
              disabled={audio.loading || audio.unavailable}
              aria-label="英文を聞く"
              className="mt-2 -ml-2 p-2 text-primary hover:text-primary-hover transition-colors disabled:opacity-40"
            >
              <HiSpeakerWave className={`size-6 ${audio.loading ? 'animate-pulse' : ''}`} />
            </button>
            <div className="mt-4 bg-surface rounded-xl p-4">
              <p lang="en" className="text-base font-bold text-gray-800">{displayPhrase(card.phrase)}</p>
              <p className="text-sm text-gray-600 mt-1">{card.meaningJa}</p>
              <Button onClick={() => setDetailOpen(true)} variant="secondary" size="sm" className="mt-3">解説を見る</Button>
            </div>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {revealed ? (
          <div className="flex gap-3">
            <Button onClick={() => onAnswer(false)} variant="secondary" size="lg" className="flex-1">まだ</Button>
            <Button onClick={() => onAnswer(true)} variant="primary" size="lg" className="flex-1">言えた</Button>
          </div>
        ) : (
          <Button onClick={reveal} variant="primary" size="lg" fullWidth>答えを見る</Button>
        )}
      </div>

      {detailOpen && (
        <EntryDetailModal
          entry={{ word: card.phrase, dictionary: null, phrase_card_id: card.id }}
          onBack={() => setDetailOpen(false)}
        />
      )}
    </>
  )
}

function ResultView({ cards, results, remaining, onRetry, onNext, onQuit }: {
  cards: SpeakingCard[]
  results: boolean[]
  remaining: number
  onRetry: () => void
  onNext: () => void
  onQuit: () => void
}) {
  const missed = cards.filter((_, i) => !results[i])
  const spoken = cards.length - missed.length

  return (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6">
        <div className="bg-primary-subtle rounded-2xl p-6 text-center">
          <p className="text-sm text-primary-hover">言えた文</p>
          <p className="text-5xl font-bold text-gray-900 mt-2">
            {spoken}<span className="text-2xl text-gray-400 font-normal"> / {cards.length}</span>
          </p>
        </div>
        {missed.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-gray-500">まだの文</h2>
            <ul>
              {missed.map(card => (
                <li key={card.id} className="py-3 border-b border-line last:border-0">
                  <p className="text-sm text-gray-600 leading-relaxed">{card.exampleJa}</p>
                  <p lang="en" className="text-base font-semibold text-gray-800 leading-relaxed mt-1">
                    <Highlighted parts={splitExample(card.phrase, card.exampleEn)} />
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
        {missed.length > 0 && (
          <Button onClick={onRetry} variant="primary" size="lg" fullWidth>まだの{missed.length}文をもう一度</Button>
        )}
        {remaining > 0 ? (
          <Button onClick={onNext} variant={missed.length > 0 ? 'secondary' : 'primary'} size="lg" fullWidth>
            次の{Math.min(ROUND_SIZE, remaining)}文へ
          </Button>
        ) : (
          <Button onClick={onQuit} variant={missed.length > 0 ? 'secondary' : 'primary'} size="lg" fullWidth>終わる</Button>
        )}
      </div>
    </>
  )
}

export default function SpeakingDrill({ cards, onQuit }: { cards: SpeakingCard[]; onQuit: () => void }) {
  const [round, setRound] = useState(() => cards.slice(0, ROUND_SIZE))
  const [nextStart, setNextStart] = useState(ROUND_SIZE)
  const [results, setResults] = useState<boolean[]>([])
  const [attempt, setAttempt] = useState(0)
  const topRef = useRef<HTMLDivElement>(null)

  const done = results.length >= round.length
  const remaining = Math.max(0, cards.length - nextStart)
  const position = Math.min(results.length + 1, round.length)

  // 画面が切り替わったら読み上げソフトの位置を先頭へ戻す
  useEffect(() => { topRef.current?.focus() }, [results.length, attempt])

  const start = (next: SpeakingCard[]) => {
    setRound(next)
    setResults([])
    setAttempt(a => a + 1)
  }

  return (
    <div ref={topRef} tabIndex={-1} className="fixed inset-0 z-50 flex flex-col bg-white outline-none pt-[env(safe-area-inset-top)]">
      <header className="h-12 shrink-0 flex items-center gap-3 px-3 border-b border-line">
        {/* 最後の結果画面は下に「終わる」があるので、同じ役目のボタンを重ねない */}
        {!(done && round.length > 0 && remaining === 0) && (
          <Button onClick={onQuit} variant="secondary" size="sm">やめる</Button>
        )}
        {!done && (
          <>
            <div className="flex-1 h-2 bg-line rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${(position / round.length) * 100}%` }}
              />
            </div>
            <p className="text-sm text-muted tabular-nums">{position} / {round.length}</p>
          </>
        )}
      </header>
      <main className="flex-1 min-h-0 w-full max-w-[700px] mx-auto flex flex-col">
        {round.length === 0 ? (
          <p className="p-6 text-sm text-dim">練習する文がまだありません。</p>
        ) : done ? (
          <ResultView
            cards={round}
            results={results}
            remaining={remaining}
            onRetry={() => start(round.filter((_, i) => !results[i]))}
            onNext={() => {
              start(cards.slice(nextStart, nextStart + ROUND_SIZE))
              setNextStart(n => n + ROUND_SIZE)
            }}
            onQuit={onQuit}
          />
        ) : (
          <CardView
            key={`${attempt}-${results.length}`}
            card={round[results.length]}
            onAnswer={correct => setResults(r => [...r, correct])}
          />
        )}
      </main>
    </div>
  )
}
