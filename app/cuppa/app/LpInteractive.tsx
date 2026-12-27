'use client'

// Cuppa LP の「3つの特徴」で触って試せる見本。アプリの画面を HTML で組んでいる。
// 動きは控えめ・短めにし、OS の「視差効果を減らす」設定（prefers-reduced-motion）では止める。
// 音声は public/cuppa-app/audio/ に置いた mp3。声を差し替えるときはこのファイルを入れ替えるだけでよい
// （LP では最後まで切れずに鳴ることを確かめた音声だけを使う）。

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

const AUDIO = {
  fancyHeadword: '/cuppa-app/audio/fancy-headword.mp3',
  fancyExample: '/cuppa-app/audio/fancy-example.mp3',
  warningExample: '/cuppa-app/audio/warning-example.mp3',
} as const

// 同時に1つだけ鳴らす
let current: HTMLAudioElement | null = null
function useAudio() {
  const [playing, setPlaying] = useState<string | null>(null)
  const play = useCallback((src: string) => {
    if (current) {
      current.pause()
      current.currentTime = 0
    }
    const a = new Audio(src)
    current = a
    setPlaying(src)
    a.onended = () => setPlaying((p) => (p === src ? null : p))
    a.play().catch(() => setPlaying(null))
  }, [])
  return { playing, play }
}

function SpeakerButton({ src, label, playing, onPlay, size = 'md' }: { src: string; label: string; playing: boolean; onPlay: (s: string) => void; size?: 'md' | 'sm' }) {
  const dim = size === 'md' ? 'size-9' : 'size-8'
  return (
    <button
      type="button"
      aria-label={`${label}を再生`}
      onClick={() => onPlay(src)}
      className={`grid shrink-0 place-items-center rounded-full transition-colors duration-150 hover:bg-cuppa-subtle active:bg-cuppa-light ${dim} ${playing ? 'bg-cuppa-light' : ''}`}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className={`${size === 'md' ? 'size-6' : 'size-5'} ${playing ? 'motion-safe:animate-pulse' : ''}`}>
        <path d="M4 9h4l5-4v14l-5-4H4z" className={playing ? 'fill-cuppa' : 'fill-[#8a9bb0]'} />
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" className={playing ? 'stroke-cuppa' : 'stroke-[#8a9bb0]'} strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </button>
  )
}

function Card({ children }: { children: ReactNode }) {
  return <div className="w-full rounded-[24px] bg-white p-6 text-left shadow-[0_10px_30px_rgba(61,90,122,0.16)] md:p-8">{children}</div>
}

function TapHint({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-center text-[13px] text-[#8a97a8]">{children}</p>
}

// ── 表現カード: 音声が鳴る＋イギリス/アメリカを切り替え ──
const VARIANTS = {
  uk: { flag: '🇬🇧', label: 'イギリス', phrase: 'fancy seeing you here', example: 'Fancy seeing you here', audio: true },
  us: { flag: '🇺🇸', label: 'アメリカ', phrase: 'funny running into you here', example: 'Funny running into you here', audio: false },
} as const

export function ExpressionDemo() {
  const [v, setV] = useState<keyof typeof VARIANTS>('uk')
  const { playing, play } = useAudio()
  const cur = VARIANTS[v]
  return (
    <div className="w-full">
      <Card>
        <div role="tablist" aria-label="言い方を切り替え" className="mb-5 inline-flex rounded-full bg-cuppa-surface p-1 text-[14px]">
          {(Object.keys(VARIANTS) as (keyof typeof VARIANTS)[]).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={v === k}
              type="button"
              onClick={() => setV(k)}
              className={`rounded-full px-4 py-1.5 font-bold transition-colors duration-200 ${v === k ? 'bg-white text-cuppa-dark shadow-sm' : 'text-[#8a97a8] hover:text-cuppa-dark'}`}
            >
              {VARIANTS[k].flag} {VARIANTS[k].label}
            </button>
          ))}
        </div>
        <div key={v} className="motion-safe:animate-[cuppaFadeUp_220ms_ease-out]">
          <div className="flex min-h-[40px] items-center gap-1">
            <p className="text-[24px] font-bold leading-tight text-[#111] md:text-[28px]">{cur.phrase}</p>
            {cur.audio && <SpeakerButton src={AUDIO.fancyHeadword} label="見出し" playing={playing === AUDIO.fancyHeadword} onPlay={play} />}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {['固定表現', '口語', 'くだけた'].map((t) => (
              <span key={t} className="rounded-full border border-[#9aaabd] px-3 py-0.5 text-[13px] text-[#6b7b8f]">{t}</span>
            ))}
          </div>
          <p className="mt-5 text-[18px] text-[#111]">こんなところで会うとは</p>
          <div className="mt-3 flex min-h-[32px] items-center justify-between gap-3">
            <p className="text-[16px] text-[#111]"><span className="font-bold text-cuppa">{cur.example}</span>!</p>
            {cur.audio && <SpeakerButton src={AUDIO.fancyExample} label="例文" playing={playing === AUDIO.fancyExample} onPlay={play} size="sm" />}
          </div>
          <p className="mt-2 text-[16px] text-[#111]"><span className="font-bold text-cuppa">こんなところで会う</span>なんて！</p>
        </div>
      </Card>
      <TapHint>🔊 で音声、🇬🇧 / 🇺🇸 で言い方を切り替えられます</TapHint>
    </div>
  )
}

// ── クイズ: その場で1問解ける ──
export function QuizDemo() {
  const [hint, setHint] = useState(true)
  const [shown, setShown] = useState(false)
  const [result, setResult] = useState<'ok' | 'again' | null>(null)
  const { play } = useAudio()
  const reveal = () => {
    setShown(true)
    play(AUDIO.warningExample)
  }
  const reset = () => {
    setShown(false)
    setResult(null)
  }
  const blank = hint ? "I'_ w______ y__" : '___ _______ ___'
  return (
    <div className="w-full">
      <Card>
        <div className="flex items-center gap-3">
          <div className="h-2.5 flex-1 rounded-full bg-[#e3e9f0]">
            <div className={`h-full rounded-full bg-cuppa transition-[width] duration-500 ease-out ${result ? 'w-[20%]' : 'w-[10%]'}`} />
          </div>
          <span className="text-[13px] tabular-nums text-[#8a97a8]">{result ? 2 : 1} / 10</span>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex overflow-hidden rounded-lg border border-[#dfe5ec] text-[14px]">
            <span className="bg-cuppa-light px-3 py-1.5 font-bold text-cuppa-dark">英作文</span>
            <span className="px-3 py-1.5 text-[#6b7b8f]">例文</span>
            <span className="px-3 py-1.5 text-[#6b7b8f]">単語</span>
          </div>
          <button
            type="button"
            aria-pressed={hint}
            onClick={() => setHint((h) => !h)}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-bold transition-colors duration-150 ${hint ? 'bg-cuppa-light text-cuppa-dark' : 'bg-[#f1f3f6] text-[#8a97a8]'}`}
          >
            ヒント {hint ? 'ON' : 'OFF'}
          </button>
        </div>
        <p className="mt-5 text-[20px] font-bold leading-relaxed text-[#1f2937] md:text-[22px]">
          <span className="inline-block"><span className="text-[#f08a00]">言っておく</span>けど、</span>
          <span className="inline-block">私のパソコンに</span>
          <span className="inline-block">触らないで。</span>
        </p>
        <p className="mt-3 min-h-[60px] text-[17px] leading-relaxed text-[#374151]">
          {shown ? (
            <span key="a" className="inline-block font-bold text-[#f08a00] motion-safe:animate-[cuppaPop_260ms_ease-out]">I&apos;m warning you</span>
          ) : (
            <span key="q" className="font-bold tracking-[0.12em] text-[#f08a00]">{blank}</span>
          )}
          , don&apos;t touch my laptop.
        </p>
        <div className="mt-4 min-h-[44px]">
          {!shown && (
            <button type="button" onClick={reveal} className="w-full rounded-xl bg-cuppa py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-cuppa-hover active:scale-[0.99]">
              答えを見る
            </button>
          )}
          {shown && !result && (
            <div className="grid grid-cols-2 gap-3 motion-safe:animate-[cuppaFadeUp_200ms_ease-out]">
              <button type="button" onClick={() => setResult('again')} className="rounded-xl border border-[#dfe5ec] py-2.5 text-[15px] font-bold text-[#6b7b8f] hover:bg-[#f6f8fa]">まだ</button>
              <button type="button" onClick={() => setResult('ok')} className="rounded-xl bg-cuppa py-2.5 text-[15px] font-bold text-white hover:bg-cuppa-hover">覚えた</button>
            </div>
          )}
          {result && (
            <div className="flex items-center justify-between gap-3 motion-safe:animate-[cuppaFadeUp_200ms_ease-out]">
              <p className="text-[15px] font-bold text-cuppa-dark">{result === 'ok' ? '🎉 覚えた！' : '📌 苦手リストに入れました'}</p>
              <button type="button" onClick={reset} className="text-[14px] font-bold text-cuppa underline-offset-4 hover:underline">もう一度</button>
            </div>
          )}
        </div>
      </Card>
      <TapHint>「答えを見る」で正解と音声が出ます</TapHint>
    </div>
  )
}

// ── チェキ: スクロールで1枚ずつ置かれ、触ると持ち上がる ──
const ILLUSTRATIONS: { src: string; phrase: string; ja: string; tilt: string }[] = [
  { src: '/cuppa-app/ill/fancy.webp', phrase: 'fancy seeing you here', ja: 'こんなところで会うとは', tilt: '-rotate-2' },
  { src: '/cuppa-app/ill/holiday.webp', phrase: 'on holiday', ja: '休暇中で', tilt: 'rotate-2' },
  { src: '/cuppa-app/ill/move.webp', phrase: 'get a move on', ja: '急いで', tilt: 'rotate-1' },
  { src: '/cuppa-app/ill/dare.webp', phrase: "don't you dare", ja: '絶対にしないで', tilt: '-rotate-1' },
]

function useInView<T extends Element>() {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true)
      return
    }
    const ob = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true)
          ob.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    ob.observe(el)
    return () => ob.disconnect()
  }, [])
  return { ref, inView }
}

export function ChekiDemo() {
  const { ref, inView } = useInView<HTMLDivElement>()
  return (
    <div ref={ref} className="grid grid-cols-2 gap-4 px-1 py-2 md:gap-6">
      {ILLUSTRATIONS.map((it, i) => (
        <figure
          key={it.src}
          style={{ transitionDelay: inView ? `${i * 90}ms` : '0ms', animationDelay: `${i * 0.6}s` }}
          className={`${it.tilt} bg-white p-2 pb-3 shadow-[0_8px_20px_rgba(61,90,122,0.22)] md:p-3 md:pb-4 motion-safe:transition-[opacity,transform,box-shadow] motion-safe:duration-300 motion-safe:ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:rotate-0 motion-safe:hover:shadow-[0_16px_30px_rgba(61,90,122,0.28)] motion-safe:active:-translate-y-1.5 motion-safe:active:rotate-0 ${inView ? 'opacity-100 motion-safe:animate-[cuppaFloat_4.5s_ease-in-out_infinite]' : 'motion-safe:translate-y-4 motion-safe:scale-95 motion-safe:opacity-0'}`}
        >
          <Image src={it.src} alt={`${it.phrase}（${it.ja}）のイラスト`} width={480} height={480} className="block h-auto w-full" sizes="(max-width: 768px) 45vw, 210px" />
          <figcaption className="mt-2 text-center leading-tight">
            <span className="block text-[13px] font-bold text-[#333] md:text-[15px]">{it.phrase}</span>
            <span className="block text-[11px] text-[#8a97a8] md:text-[12px]">{it.ja}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

// スクロールで少し浮き上がって出る（特徴の各行に使う）
export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>()
  return (
    <div
      ref={ref}
      className={`motion-safe:transition-[opacity,transform] motion-safe:duration-500 motion-safe:ease-out ${inView ? 'opacity-100' : 'motion-safe:translate-y-6 motion-safe:opacity-0'} ${className}`}
    >
      {children}
    </div>
  )
}

// ── MV の下を流れるイラストの帯（アプリに入っているイラストから。全部ではないので「一部」と書く）──
const MARQUEE: { slug: string; phrase: string; ja: string }[] = [
  { slug: 'fancy', phrase: 'fancy seeing you here', ja: 'こんなところで会うとは' },
  { slug: 'wrong-hands', phrase: 'in the wrong hands', ja: '悪い人の手に渡ると' },
  { slug: 'stand-back', phrase: 'stand back', ja: '下がって' },
  { slug: 'holiday', phrase: 'on holiday', ja: '休暇中で' },
  { slug: 'slip-off', phrase: 'slip off', ja: 'こっそり抜け出す' },
  { slug: 'count-on', phrase: 'count on something', ja: '〜を当てにする' },
  { slug: 'sticky-end', phrase: 'come to a sticky end', ja: 'ろくな目にあわない' },
  { slug: 'move', phrase: 'get a move on', ja: '急いで' },
  { slug: 'not-to-worry', phrase: 'not to worry', ja: '心配いらない' },
  { slug: 'try-out', phrase: 'try out', ja: '試してみる' },
  { slug: 'reminds-me', phrase: 'that reminds me', ja: 'それで思い出した' },
  { slug: 'dare', phrase: "don't you dare", ja: '絶対にしないで' },
  { slug: 'flutter', phrase: 'all of a flutter', ja: 'そわそわして' },
  { slug: 'money-worth', phrase: "get one's money's worth", ja: '元を取る' },
  { slug: 'be-oneself', phrase: 'be oneself', ja: '自然体でいる' },
  { slug: 'mean-to-tell', phrase: 'do you mean to tell me', ja: 'まさか〜だと言うのか' },
  { slug: 'mixed-up', phrase: 'get mixed up with someone', ja: '〜と関わり合う' },
  { slug: 'will-do', phrase: 'that will do', ja: 'それで十分' },
  { slug: 'shame', phrase: 'seem a shame', ja: 'もったいない' },
]
const TILTS = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2']

export function IllustrationMarquee() {
  // 2周分並べて -50% まで流すと継ぎ目なくループする。動きを減らす設定では止めて横スクロールにする
  const items = [...MARQUEE, ...MARQUEE]
  return (
    <div className="group relative w-full overflow-x-auto motion-safe:overflow-hidden">
      <div className="flex w-max gap-5 px-4 py-6 motion-safe:animate-[cuppaMarquee_70s_linear_infinite] motion-safe:group-hover:[animation-play-state:paused] md:gap-7">
        {items.map((it, i) => (
          <figure
            key={`${it.slug}-${i}`}
            aria-hidden={i >= MARQUEE.length ? true : undefined}
            className={`${TILTS[i % TILTS.length]} w-[150px] shrink-0 bg-white p-2 pb-2.5 shadow-[0_8px_20px_rgba(61,90,122,0.2)] transition-transform duration-300 hover:-translate-y-1.5 hover:rotate-0 md:w-[190px]`}
          >
            <Image src={`/cuppa-app/ill/${it.slug}.webp`} alt={i < MARQUEE.length ? `${it.phrase}（${it.ja}）のイラスト` : ''} width={360} height={360} className="block h-auto w-full" sizes="190px" />
            <figcaption className="mt-1.5 text-center leading-tight">
              <span className="block truncate text-[12px] font-bold text-[#333] md:text-[13px]">{it.phrase}</span>
              <span className="block truncate text-[10px] text-[#8a97a8] md:text-[11px]">{it.ja}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
