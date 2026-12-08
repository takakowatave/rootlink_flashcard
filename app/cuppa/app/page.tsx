import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Cuppa English「イギリス英語表現集」アプリ（iOS / Android）の LP。
// SEO 記事（/cuppa・ブログ）から内部リンクで集めるため RootLink 内に置く。
// 構成は RootLink の LP（LPHero → LPAbout → LPFeatures → LPDecks → LPCta）にそろえ、
// 配色だけアプリと同じ水色（tailwind の cuppa.*）にしている。画像は public/cuppa-app/。
// 出典となる作品名は出さない（ユーザー方針）。

// ストア公開前なので空。公開後に URL を入れるとバッジがリンクになる
const APP_STORE_URL = ''
const GOOGLE_PLAY_URL = ''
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

const FEATURES: { src: string; w: number; h: number; title: string; body: string }[] = [
  {
    src: '/cuppa-app/feat-us.webp',
    w: 828,
    h: 541,
    title: '全表現に、アメリカ英語での言い方つき',
    body: '「イギリスではこう言うけど、アメリカならこう」。どの表現にも🇺🇸アメリカ英語での言い方と例文がついていて、違いを日本語で説明しています。',
  },
  {
    src: '/cuppa-app/feat-ill.webp',
    w: 780,
    h: 780,
    title: '使う場面が浮かぶイラスト',
    body: '表現ごとに、使う場面を描いたイラストがついています。言葉と場面をセットで覚えるから、実際の会話で思い出せます。',
  },
  {
    src: '/cuppa-app/feat-quiz.webp',
    w: 828,
    h: 608,
    title: '和訳を見て答える英作文クイズ',
    body: '和訳を見て、英文の空欄を自分で言う形式です。頭文字のヒントはオン・オフでき、覚えた・まだを記録して苦手な表現だけをくり返せます。',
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

function PhoneShot({ className, priority = false }: { className: string; priority?: boolean }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-[28px] border-[6px] border-white bg-white shadow-[0_12px_40px_rgba(61,90,122,0.25)] ${className}`}
    >
      <Image
        src="/cuppa-app/screen-home.webp"
        alt="Cuppa English のホーム画面"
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
      {/* ── Hero。SP は縦（中央寄せ）、PC は横（左に文字、右にイラスト）。枠は Kindle 本と同じ水色の角丸 ── */}
      <section className="relative overflow-hidden px-5 pb-14 pt-10 md:pb-20 md:pt-16" style={GRID_BG_LIGHT}>
        {/* 背景に散らすクレイ素材（PC のみ） */}
        <DecoImg name="cookie" className="absolute left-[3%] top-10 hidden w-20 -rotate-12 lg:block" />
        <DecoImg name="heart" className="absolute bottom-16 left-[6%] hidden w-14 rotate-12 lg:block" />
        <DecoImg name="star" className="absolute right-[4%] top-12 hidden w-16 rotate-12 lg:block" />
        <DecoImg name="bow" className="absolute bottom-10 right-[3%] hidden w-24 -rotate-6 lg:block" />

        <div className="relative mx-auto flex max-w-[1120px] flex-col items-center gap-10 md:flex-row md:items-center md:gap-12">
          <div className="flex flex-col items-center text-center md:flex-1 md:items-start md:text-left">
            <div className="mb-5 flex items-center gap-2">
              <Image src="/cuppa-app/icon.png" alt="" width={40} height={40} className="rounded-xl shadow-sm" priority />
              <span className="text-base font-bold text-gray-800">Cuppa English</span>
              <span className="text-sm text-cuppa-dark">イギリス英語表現集</span>
            </div>
            <h1 className="mb-4 text-[36px] font-bold leading-tight tracking-tight text-gray-800 md:text-[44px] lg:text-[54px]">
              <span className="whitespace-nowrap">
                それ、<span className="text-cuppa">イギリスでは</span>
              </span>
              <br />
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                何て言う？
                <DecoImg name="flower" className="inline-block w-11 rotate-12 md:w-14" priority />
              </span>
            </h1>
            <p className="mb-8 text-[15px] leading-relaxed text-gray-600 md:text-lg">
              イラストで覚える、イギリス英語の会話表現。
              <br />
              アメリカ英語との違いまで日本語で。
            </p>
            <StoreBadges className="hidden flex-wrap items-center gap-3 md:flex" />
            <p className="mt-3 hidden text-sm text-gray-500 md:block">iPhone / Android ・ {PRICE}（買い切り）・近日公開</p>
          </div>

          <div className="relative w-full max-w-[600px] md:w-[52%] md:max-w-[580px]">
            <div className="overflow-hidden rounded-[32px] border-[5px] border-cuppa-light bg-white shadow-[0_16px_50px_rgba(61,90,122,0.22)]">
              <Image
                src="/cuppa-app/hero.webp"
                alt="カップを持った女の子と男の子が、思いがけず出会って指をさし合うイラスト"
                width={960}
                height={960}
                priority
                className="block h-auto w-full"
                sizes="(max-width: 768px) 100vw, 580px"
              />
            </div>
            {/* 吹き出し: 同じ場面のイギリス英語とアメリカ英語 */}
            <div className="absolute -left-1 top-4 max-w-[62%] rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-[0_8px_24px_rgba(61,90,122,0.18)] md:-left-10 md:top-8 md:px-5 md:py-4">
              <p className="text-[11px] font-bold text-cuppa md:text-xs">🇬🇧 イギリスでは</p>
              <p className="text-base font-bold leading-snug text-gray-900 md:text-xl">Fancy seeing you here!</p>
            </div>
            <div className="absolute -right-1 bottom-6 max-w-[62%] rounded-2xl rounded-br-sm bg-white px-4 py-3 shadow-[0_8px_24px_rgba(61,90,122,0.18)] md:-right-8 md:bottom-10 md:px-5 md:py-4">
              <p className="text-[11px] font-bold text-gray-500 md:text-xs">🇺🇸 アメリカでは</p>
              <p className="text-base font-bold leading-snug text-gray-700 md:text-xl">Funny running into you here!</p>
            </div>
            <DecoImg name="cup" className="absolute -bottom-8 -left-6 w-20 -rotate-6 md:-bottom-10 md:-left-14 md:w-28" priority />
            <DecoImg name="cookies" className="absolute -right-4 -top-6 w-16 rotate-12 md:-right-10 md:-top-8 md:w-24" priority />
          </div>

          <div className="flex flex-col items-center md:hidden">
            <StoreBadges className="flex flex-wrap items-center justify-center gap-3" />
            <p className="mt-3 text-sm text-gray-500">iPhone / Android ・ {PRICE}（買い切り）・近日公開</p>
          </div>
        </div>
      </section>

      {/* ── About（LPAbout と同じ: 中央見出し、文章＋スマホ） ── */}
      <section className="flex w-full flex-col items-center gap-8 bg-white pb-[42px] pt-[42px] md:gap-10 md:pb-[60px] md:pt-[60px]">
        <DecoHeading left="teabag" right="flower">Cuppa Englishとは？</DecoHeading>
        <div className="flex w-full max-w-[800px] flex-col items-center gap-8 px-4 md:flex-row-reverse md:items-start md:gap-12 md:px-6 lg:px-0">
          <div className="flex flex-col gap-5 text-center md:gap-6 md:pt-4 md:text-left">
            <p className="text-[16px] leading-[32px] tracking-[0.64px] text-[#333] md:text-[18px]">
              Cuppa English は、<strong className="text-[#494f56]">イギリスならではの会話表現を、アメリカ英語との違いまで日本語で解説する</strong>
              表現集アプリです。
            </p>
            <p className="text-[16px] leading-[34px] tracking-[0.64px] text-[#333] md:text-[18px] md:leading-[38px]">
              英米どちらでも通じる職場の表現も収録。全表現に音声とイラストがつき、新しい表現は起動時に自動で届きます。ログイン不要で、{PRICE}の買い切りです。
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
        <DecoHeading left="cookie" right="star">Cuppa Englishの3つの特徴</DecoHeading>
        <div className="flex w-full max-w-[1000px] flex-col gap-[48px] px-4 md:gap-[72px] md:px-6 lg:px-0">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className={`flex flex-col items-center gap-6 md:flex-row md:gap-14 ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}
            >
              <div className="w-full max-w-[460px] shrink-0 md:w-[460px]">
                <Image
                  src={f.src}
                  alt={f.title}
                  width={f.w}
                  height={f.h}
                  className="h-auto w-full"
                  sizes="(max-width: 768px) 100vw, 460px"
                />
              </div>
              <div className="flex flex-1 flex-col items-center gap-4 text-[#333] md:items-start">
                <p className="w-full text-center text-[26px] font-bold leading-[38px] md:text-left md:text-[32px] md:leading-[46px]">{f.title}</p>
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
            <DecoHeading left="books" right="heart" className="mb-4">デッキとシーンで学べる</DecoHeading>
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
              src="/cuppa-app/kindle-cover.webp"
              alt="Kindle本の表紙「それ、イギリスでは何て言う？」"
              width={375}
              height={600}
              className="w-[160px] rounded-md shadow-[0_14px_36px_rgba(61,90,122,0.3)] md:w-[220px]"
            />
            <Image
              src="/cuppa-app/kindle-expression.webp"
              alt="Kindle本の中のページ。イラストと get a move on の表現"
              width={375}
              height={600}
              className="w-[130px] rounded-md shadow-[0_10px_28px_rgba(61,90,122,0.22)] md:w-[180px]"
            />
          </div>
          <div className="flex flex-col gap-4 text-center md:text-left">
            <p className="flex items-center justify-center gap-2 text-sm font-bold text-cuppa md:justify-start">
              <DecoImg name="book" className="w-9" />
              Kindle本も近日公開
            </p>
            <h2 className="text-[28px] font-bold leading-snug text-gray-900 md:text-[34px]">
              それ、イギリスでは
              <br />
              何て言う？
            </h2>
            <p className="text-[16px] leading-[30px] text-[#333] md:text-[18px]">
              イラストで比べるイギリス英語とアメリカ英語、会話フレーズ24のお試し版です。アプリと同じイラストで、1ページに1表現。音声はアプリで聞けます。
            </p>
            <p className="text-sm text-gray-500">Kindle版 {PRICE}・Kindle Unlimited 対応・アプリのあとに公開予定</p>
          </div>
        </div>
      </section>

      {/* ── CTA（LPCta と同じ: 濃い背景、スマホ＋ストアバッジ） ── */}
      <section className="flex w-full flex-col items-center overflow-hidden pt-[32px] md:pt-[60px]" style={GRID_BG_STRONG}>
        <div className="flex w-full max-w-[800px] flex-col items-center gap-8 px-5 md:flex-row md:items-end md:gap-12 md:px-6 lg:px-0">
          <div className="order-1 flex flex-col gap-3 text-center md:order-2 md:text-left">
            <p className="text-[34px] font-bold leading-none text-white md:text-[44px]">iOS / Android</p>
            <p className="text-[28px] font-bold leading-tight text-white md:text-[34px]">{PRICE}・買い切りで近日公開</p>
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
