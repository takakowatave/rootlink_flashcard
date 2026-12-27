import Image from 'next/image'
import Link from 'next/link'
import { STORE_LINKS } from '@/lib/storeLinks'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Cuppa English「イギリス英語表現集」アプリ（iOS / Android）の LP。
// SEO 記事（/cuppa・ブログ）から内部リンクで集めるため RootLink 内に置く。
// 構成は RootLink の LP（LPHero → LPAbout → LPFeatures → LPDecks → LPCta）にそろえ、
// 配色だけアプリと同じ水色（tailwind の cuppa.*）にしている。画像は public/cuppa-app/。
// 出典となる作品名は出さない（ユーザー方針）。

// 公開後に storeLinks.ts へ URL を入れるとバッジがリンクになる
const { app_store: APP_STORE_URL, google_play: GOOGLE_PLAY_URL } = STORE_LINKS.cuppa
const PRICE = '800円'

export const metadata: Metadata = {
  title: 'Cuppa English｜アメリカ英語との違いまでわかるイギリス英語表現集アプリ',
  description:
    'イギリス英語の会話表現を、アメリカ英語での言い方と並べて日本語で解説するアプリ。イラスト・音声・英作文クイズつき。iPhone / Android、800円の買い切り。',
  alternates: { canonical: '/cuppa/app' },
  openGraph: {
    title: 'Cuppa English｜イギリス英語表現集アプリ',
    description: 'イギリス英語を、アメリカ英語との違いから。日本語解説・イラスト・音声つき。',
    type: 'website',
  },
}

// 背景（RootLink の LP と同じ方眼＋グラデーションを水色にしたもの）
const GRID_BG_LIGHT = {
  backgroundImage: `
    linear-gradient(rgba(85,115,154,0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(85,115,154,0.08) 1px, transparent 1px),
    linear-gradient(223deg, #e6eef7 5%, #f5f7fa 100%)
  `,
  backgroundSize: '32px 32px, 32px 32px, 100% 100%',
}
const GRID_BG_STRONG = {
  backgroundImage: `
    linear-gradient(rgba(20,40,70,0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(20,40,70,0.12) 1px, transparent 1px),
    linear-gradient(89deg, #3d5a7a 0%, #55739a 40%, #8099b5 100%)
  `,
  backgroundSize: '32px 32px, 32px 32px, 100% 100%',
}
const FEATURES_BG = { backgroundImage: 'linear-gradient(41deg, rgba(85,115,154,0.10) 5%, rgba(128,153,181,0.06) 100%)' }

// アプリの画面を HTML で組んだ見本カード（スクショの切り抜きだと余白が崩れるため）。
// 音声アイコンは押しても動かない飾りなので、ボタンに見せず薄い色で添えるだけにする。
function SpeakerMark({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`pointer-events-none shrink-0 fill-[#9aaabd] ${className}`}>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#9aaabd" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function MockCard({ children }: { children: ReactNode }) {
  return (
    <div className="w-full rounded-[24px] bg-white p-6 text-left shadow-[0_10px_30px_rgba(61,90,122,0.16)] md:p-8">{children}</div>
  )
}

function ExpressionMock() {
  return (
    <MockCard>
      <div className="flex items-center gap-2">
        <p className="text-[26px] font-bold leading-tight text-[#111] md:text-[30px]">fancy seeing you here</p>
        <SpeakerMark className="size-6" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {['固定表現', '定番', '口語', 'くだけた'].map((t) => (
          <span key={t} className="rounded-full border border-[#9aaabd] px-3 py-0.5 text-[13px] text-[#6b7b8f]">{t}</span>
        ))}
      </div>
      <p className="mt-5 text-[18px] text-[#111]">こんなところで会うとは</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-[16px] text-[#111]"><span className="font-bold text-cuppa">Fancy seeing you here</span>!</p>
        <SpeakerMark className="size-5" />
      </div>
      <p className="mt-2 text-[16px] text-[#111]"><span className="font-bold text-cuppa">こんなところで会う</span>なんて！</p>
      <div className="mt-5 border-t border-[#e5eaf0] pt-4">
        <p className="text-[13px] font-bold text-[#8a97a8]">🇺🇸 アメリカではどう言う？</p>
        <p className="mt-1.5 text-[16px] font-bold text-[#222]">funny running into you here</p>
        <p className="mt-1 text-[15px] text-[#444]">Funny running into you here!</p>
      </div>
    </MockCard>
  )
}

function QuizMock() {
  return (
    <MockCard>
      <div className="flex items-center gap-3">
        <div className="h-2.5 flex-1 rounded-full bg-[#e3e9f0]">
          <div className="h-full w-[10%] rounded-full bg-cuppa" />
        </div>
        <span className="text-[13px] text-[#8a97a8]">1 / 10</span>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex overflow-hidden rounded-lg border border-[#dfe5ec] text-[14px]">
          <span className="bg-cuppa-light px-3 py-1.5 font-bold text-cuppa-dark">英作文</span>
          <span className="px-3 py-1.5 text-[#6b7b8f]">例文</span>
          <span className="px-3 py-1.5 text-[#6b7b8f]">単語</span>
        </div>
        <span className="rounded-lg bg-cuppa-light px-3 py-1.5 text-[13px] font-bold text-cuppa-dark">ヒント ON</span>
      </div>
      <p className="mt-5 text-[20px] font-bold leading-relaxed text-[#1f2937] md:text-[22px]">
        <span className="inline-block"><span className="text-[#f08a00]">言っておく</span>けど、</span>
        <span className="inline-block">私のパソコンに</span>
        <span className="inline-block">触らないで。</span>
      </p>
      <p className="mt-3 text-[17px] leading-relaxed text-[#374151]">
        <span className="font-bold tracking-[0.12em] text-[#f08a00]">I&apos;_ w______ y__</span>, don&apos;t touch my laptop.
      </p>
    </MockCard>
  )
}

// チェキ風（白枠＋下に表現名）。背景になじみすぎないよう白枠と影で浮かせる
const ILLUSTRATIONS: { src: string; phrase: string; ja: string; tilt: string }[] = [
  { src: '/cuppa-app/ill/fancy.webp', phrase: 'fancy seeing you here', ja: 'こんなところで会うとは', tilt: '-rotate-2' },
  { src: '/cuppa-app/ill/holiday.webp', phrase: 'on holiday', ja: '休暇中で', tilt: 'rotate-2' },
  { src: '/cuppa-app/ill/move.webp', phrase: 'get a move on', ja: '急いで', tilt: 'rotate-1' },
  { src: '/cuppa-app/ill/dare.webp', phrase: "don't you dare", ja: '絶対にしないで', tilt: '-rotate-1' },
]

function IllustrationCheki() {
  return (
    <div className="grid grid-cols-2 gap-4 px-1 py-2 md:gap-6">
      {ILLUSTRATIONS.map((it) => (
        <figure key={it.src} className={`bg-white p-2 pb-3 shadow-[0_8px_20px_rgba(61,90,122,0.22)] md:p-3 md:pb-4 ${it.tilt}`}>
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

// title は改行してよい位置で区切る（「言い/方つき」のような変な折り返しを防ぐ）
const FEATURES: { visual: ReactNode; title: string[]; body: ReactNode }[] = [
  {
    visual: <ExpressionMock />,
    title: ['イギリス英語と', 'アメリカ英語を', '比べられる'],
    body: (
      <>
        「こんなところで会うとは」は<span className="whitespace-nowrap">イギリスなら</span>{' '}
        <span className="whitespace-nowrap">Fancy seeing you here</span>、<span className="whitespace-nowrap">アメリカなら</span>{' '}
        <span className="whitespace-nowrap">Funny running into you here</span>。イギリス英語の表現のほとんどにアメリカでの言い方を並べて、違いを日本語で解説しています。
      </>
    ),
  },
  {
    visual: <IllustrationCheki />,
    title: ['使う場面が', '浮かぶイラスト'],
    body: 'よく使う表現には、使う場面を描いたイラストがついています。言葉と場面をセットで覚えるので、会話の中で思い出しやすくなります。',
  },
  {
    visual: <QuizMock />,
    title: ['和訳を見て答える', '英作文クイズ'],
    body: '和訳を見て英文の空欄を自分で言うクイズです。頭文字のヒントはオンとオフを選べます。覚えたかどうかを記録するので、苦手な表現だけをくり返せます。',
  },
]

const DECKS: { title: string; body: string }[] = [
  { title: '🇬🇧 イギリス英語の会話表現', body: 'イギリスならではの言い方' },
  { title: '💼 職場で使える英語表現', body: '英米どちらでも通じる実用表現' },
]

const SCENES: { slug: string; label: string }[] = [
  { slug: 'greeting', label: 'あいさつ' },
  { slug: 'friends', label: '友だちと' },
  { slug: 'praise', label: '褒める' },
  { slug: 'feelings', label: '気持ちを伝える' },
  { slug: 'argument', label: '喧嘩・文句' },
  { slug: 'travel', label: '旅行' },
  { slug: 'food', label: '食事・パブ' },
  { slug: 'shopping', label: '買い物' },
  { slug: 'work', label: '仕事' },
  { slug: 'home', label: '家・家族' },
]

// Figma「Cuppa」のクレイ素材（node 42-26）を切り抜いたもの。public/cuppa-app/deco/
type Deco = 'cookie' | 'book' | 'teabag' | 'flower' | 'cup' | 'bow' | 'cookies' | 'star' | 'heart' | 'cake' | 'headphones' | 'bitten' | 'books' | 'flowers'

function DecoImg({ name, className, priority = false }: { name: Deco; className: string; priority?: boolean }) {
  return (
    <Image
      src={`/cuppa-app/deco/${name}.webp`}
      alt=""
      aria-hidden="true"
      width={320}
      height={320}
      priority={priority}
      className={`pointer-events-none select-none object-contain drop-shadow-[0_6px_10px_rgba(61,90,122,0.18)] ${className}`}
    />
  )
}

// 見出しの左右にクレイ素材を添える
function DecoHeading({ left, right, children, className = '' }: { left: Deco; right: Deco; children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 md:gap-5 ${className}`}>
      <DecoImg name={left} className="size-10 -rotate-12 md:size-14" />
      <h2 className="text-center text-[28px] font-bold leading-tight text-cuppa md:text-[42px]">{children}</h2>
      <DecoImg name={right} className="size-10 rotate-12 md:size-14" />
    </div>
  )
}

function PhoneShot({
  className,
  priority = false,
  src = '/cuppa-app/screen-home.webp',
  alt = 'Cuppa English のホーム画面',
}: {
  className: string
  priority?: boolean
  src?: string
  alt?: string
}) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-[28px] border-[6px] border-white bg-white shadow-[0_12px_40px_rgba(61,90,122,0.25)] ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        width={600}
        height={1298}
        priority={priority}
        className="block h-auto w-full"
      />
    </div>
  )
}

function StoreBadges({ className }: { className: string }) {
  const badges = [
    { src: '/lp/appstore.png', alt: 'Download on the App Store', href: APP_STORE_URL, size: 'h-[54px] w-[145px]' },
    { src: '/lp/googleplay.png', alt: 'Get it on Google Play', href: GOOGLE_PLAY_URL, size: 'h-[54px] w-[180px]' },
  ]
  return (
    <div className={className}>
      {badges.map((b) =>
        b.href ? (
          <a key={b.alt} href={b.href} target="_blank" rel="noopener noreferrer" className={`relative block ${b.size}`}>
            <Image src={b.src} alt={b.alt} fill className="object-contain" sizes="180px" />
          </a>
        ) : (
          <span key={b.alt} aria-disabled="true" className={`relative block opacity-60 ${b.size}`}>
            <Image src={b.src} alt={`${b.alt}（近日公開）`} fill className="object-contain" sizes="180px" />
          </span>
        ),
      )}
    </div>
  )
}

export default function CuppaAppLandingPage() {
  return (
    <main>
      {/* ── Hero。主役はアプリ画面（スマホ2台）。見出しで「アプリ」と明言する。
             SP は縦（中央寄せ）、PC は横（左に文字、右にスマホ）。クレイ素材は脇役 ── */}
      <section className="relative overflow-hidden px-5 pb-14 pt-10 md:pb-20 md:pt-16" style={GRID_BG_LIGHT}>
        <DecoImg name="cookie" className="absolute left-[3%] top-10 hidden w-16 -rotate-12 lg:block" />
        <DecoImg name="star" className="absolute right-[4%] top-12 hidden w-14 rotate-12 lg:block" />

        <div className="relative mx-auto flex max-w-[1080px] flex-col items-center gap-10 md:flex-row md:items-center md:gap-10">
          <div className="flex flex-col items-center text-center md:flex-1 md:items-start md:text-left">
            <div className="mb-5 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm">
              <Image src="/cuppa-app/icon.png" alt="" width={28} height={28} className="rounded-lg" priority />
              <span className="text-sm font-bold text-gray-800">Cuppa English</span>
              <span className="text-xs font-bold text-cuppa">iPhone / Android アプリ</span>
            </div>
            <p className="mb-2 text-lg font-bold text-cuppa md:text-xl">それ、イギリスでは何て言う？</p>
            <h1 className="mb-4 text-[34px] font-bold leading-tight tracking-tight text-gray-800 md:text-[44px] lg:text-[52px]">
              <span className="whitespace-nowrap">イギリス英語の</span>
              <span className="whitespace-nowrap">会話表現が</span>
              <br />
              <span className="whitespace-nowrap">
                身につく<span className="text-cuppa">アプリ</span>
              </span>
            </h1>
            <p className="mb-7 text-[15px] leading-relaxed text-gray-600 md:text-lg">
              アメリカ英語との違いまで日本語で解説。
              <br />
              イラスト・音声・英作文クイズつき。
            </p>
            <StoreBadges className="flex flex-wrap items-center justify-center gap-3 md:justify-start" />
            <p className="mt-3 text-sm font-bold text-gray-700">
              {PRICE}・買い切り
            </p>
          </div>

          {/* スマホ2台: 手前が表現の詳細画面、奥がホーム画面 */}
          <div className="relative h-[460px] w-full max-w-[400px] md:h-[560px] md:w-[460px] md:max-w-none md:shrink-0">
            <PhoneShot className="absolute left-0 top-10 w-[190px] -rotate-6 opacity-95 md:w-[230px]" />
            <PhoneShot
              src="/cuppa-app/screen-detail.webp"
              alt="表現の詳細画面。イラストと音声、アメリカ英語での言い方がのっている"
              className="absolute right-0 top-0 w-[210px] rotate-3 md:w-[260px]"
              priority
            />
            <div className="absolute bottom-6 left-1/2 w-max -translate-x-1/2 rounded-2xl text-center bg-white px-4 py-2.5 shadow-[0_8px_24px_rgba(61,90,122,0.2)]">
              <p className="text-sm font-bold text-gray-900 md:text-base">🇬🇧 Fancy seeing you here!</p>
              <p className="text-xs text-gray-500 md:text-sm">🇺🇸 Funny running into you here!</p>
            </div>
            <DecoImg name="cup" className="absolute -bottom-4 -left-4 w-16 -rotate-6 md:-left-10 md:w-20" priority />
            <DecoImg name="flower" className="absolute -right-3 top-2 w-10 rotate-12 md:-right-6 md:w-12" />
          </div>
        </div>
      </section>

      {/* ── About（LPAbout と同じ: 中央見出し、文章＋スマホ） ── */}
      <section className="flex w-full flex-col items-center gap-8 bg-white pb-[42px] pt-[42px] md:gap-10 md:pb-[60px] md:pt-[60px]">
        <DecoHeading left="teabag" right="flower">
          <span className="inline-block">米英の違いまで、</span><span className="inline-block">日本語でわかる</span>
        </DecoHeading>
        <div className="flex w-full max-w-[800px] flex-col items-center gap-8 px-4 md:flex-row-reverse md:items-start md:gap-12 md:px-6 lg:px-0">
          <div className="flex flex-col gap-5 text-center md:gap-6 md:pt-4 md:text-left">
            <p className="text-[16px] leading-[32px] tracking-[0.64px] text-[#333] md:text-[18px]">
              Cuppa English は、<strong className="text-[#494f56]">イギリスならではの会話表現を、アメリカ英語との違いまで日本語で解説する</strong>
              表現集アプリです。
            </p>
            <p className="text-[16px] leading-[34px] tracking-[0.64px] text-[#333] md:text-[18px] md:leading-[38px]">
              英米どちらでも通じる職場の表現も収録。全表現に音声がつき、よく使う表現にはイラストもあります。新しい表現は起動時に自動で届きます。ログイン不要で{PRICE}の買い切りです。
            </p>
            <p className="text-[22px] font-bold leading-[36px] tracking-[0.88px] text-cuppa md:text-[23px]">
              イギリス英語の味わいと、どこでも通じる実用表現を一つのアプリで。
            </p>
          </div>
          <PhoneShot className="w-[240px] md:w-[280px]" priority />
        </div>
      </section>

      {/* ── Features（LPFeatures と同じ: 3つの特徴を左右交互） ── */}
      <section className="flex w-full flex-col items-center gap-[32px] py-[42px] md:gap-[42px] md:py-[80px]" style={FEATURES_BG}>
        <DecoHeading left="cookie" right="star">
          <span className="inline-block">見て、聞いて、</span><span className="inline-block">書いて身につく</span>
        </DecoHeading>
        <div className="flex w-full max-w-[1000px] flex-col gap-[48px] px-4 md:gap-[72px] md:px-6 lg:px-0">
          {FEATURES.map((f, i) => (
            <div
              key={f.title.join('')}
              className={`flex flex-col items-center gap-6 md:flex-row md:gap-14 ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}
            >
              <div className="w-full max-w-[460px] shrink-0 md:w-[460px]">
                {f.visual}
              </div>
              <div className="flex flex-1 flex-col items-center gap-4 text-[#333] md:items-start">
                <p className="w-full text-center text-[26px] font-bold leading-[38px] md:text-left md:text-[32px] md:leading-[46px]">
                  {f.title.map((t) => (
                    <span key={t} className="inline-block">{t}</span>
                  ))}
                </p>
                <p className="text-[17px] leading-[30px] tracking-[0.64px] md:text-[19px] md:leading-[34px]">{f.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Decks（LPDecks と同じ: 中央見出し＋横スクロール） ── */}
      <section className="bg-white px-6 py-20">
        <div className="mx-auto max-w-[860px]">
          <div className="mb-14 text-center">
            <DecoHeading left="books" right="heart" className="mb-4">
              <span className="inline-block">職場の英語も、</span><span className="inline-block">これ1つで</span>
            </DecoHeading>
            <p className="text-[15px] leading-relaxed text-gray-500">
              イギリス英語と職場の表現、2つのデッキを収録。あいさつや旅行など、シーンごとにも学べます。
            </p>
          </div>
          <div className="flex flex-col gap-10">
            <div className="grid gap-3 sm:grid-cols-2">
              {DECKS.map((d) => (
                <div key={d.title} className="flex flex-col gap-1 rounded-2xl border border-cuppa-light bg-cuppa-subtle p-5">
                  <p className="text-base font-bold text-gray-950">{d.title}</p>
                  <p className="text-sm text-gray-500">{d.body}</p>
                </div>
              ))}
            </div>
            <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
              {SCENES.map((s) => (
                <div
                  key={s.slug}
                  className="w-[146px] shrink-0 overflow-hidden rounded-2xl border border-cuppa-light bg-white sm:w-[180px]"
                >
                  <Image src={`/cuppa-app/scene-${s.slug}.webp`} alt={s.label} width={360} height={270} className="block h-auto w-full" />
                  <p className="px-3 py-2 text-sm font-bold text-gray-900">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Kindle 本（近日公開）。本のページデザインをそのまま見せる ── */}
      <section className="px-6 py-20" style={FEATURES_BG}>
        <div className="mx-auto flex max-w-[900px] flex-col items-center gap-10 md:flex-row md:gap-14">
          <div className="flex shrink-0 items-end gap-4">
            <Image
              src="/cuppa-app/kindle-expression.webp"
              alt="Kindle本の中のページ。イラストと get a move on の表現"
              width={375}
              height={600}
              className="w-[190px] rounded-md shadow-[0_14px_36px_rgba(61,90,122,0.3)] md:w-[240px]"
            />
          </div>
          <div className="flex flex-col gap-4 text-center md:text-left">
            <p className="flex items-center justify-center gap-2 text-sm font-bold text-cuppa md:justify-start">
              <DecoImg name="book" className="w-9" />
              アプリの表現を本でも
            </p>
            <h2 className="text-[28px] font-bold leading-snug text-gray-900 md:text-[34px]">
              Kindle本も出ます
            </h2>
            <p className="text-[16px] leading-[30px] text-[#333] md:text-[18px]">
              アプリの表現から選んで、Kindle本にまとめます。アプリと同じイラストで、1ページに1表現ずつ米英の違いを紹介します。音声はアプリで聞けます。
            </p>
            <p className="text-sm text-gray-500">Kindle Unlimited 対応・アプリの公開後に発売予定</p>
          </div>
        </div>
      </section>

      {/* ── CTA（LPCta と同じ: 濃い背景、スマホ＋ストアバッジ） ── */}
      <section className="flex w-full flex-col items-center overflow-hidden pt-[32px] md:pt-[60px]" style={GRID_BG_STRONG}>
        <div className="flex w-full max-w-[800px] flex-col items-center gap-8 px-5 md:flex-row md:items-end md:gap-12 md:px-6 lg:px-0">
          <div className="order-1 flex flex-col gap-3 text-center md:order-2 md:text-left">
            <p className="text-[34px] font-bold leading-none text-white md:text-[44px]">iPhone版が出ました</p>
            <p className="text-[20px] font-bold leading-tight text-white md:text-[26px]">
              <span className="inline-block">{PRICE}の買い切り</span>
              <span className="mt-1 block text-[16px] font-medium text-white/85 md:ml-3 md:mt-0 md:inline-block md:text-[18px]">Android版は近日公開</span>
            </p>
            <StoreBadges className="hidden flex-wrap items-center gap-4 pb-[80px] md:flex" />
          </div>
          <div className="order-2 h-[300px] w-[240px] overflow-hidden md:order-1 md:h-[360px] md:w-[270px]">
            <PhoneShot className="w-full rounded-b-none" />
          </div>
        </div>
        <StoreBadges className="flex items-center justify-center gap-2 pb-8 pt-6 md:hidden" />
      </section>

      <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 bg-white py-6 text-sm text-cuppa-dark">
        <Link href="/cuppa" className="hover:underline">
          イギリス英語の表現ブログ
        </Link>
        <Link href="/cuppa/app/privacy" className="hover:underline">
          アプリのプライバシーポリシー
        </Link>
      </nav>
    </main>
  )
}
