import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'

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

const US_UK_PAIRS: { uk: string; us: string; ja: string }[] = [
  { uk: 'knackered', us: 'beat / wiped out', ja: 'くたくたに疲れた' },
  { uk: 'get a move on', us: 'hurry up', ja: '急いで' },
  { uk: 'on holiday', us: 'on vacation', ja: '休暇中で' },
  { uk: 'take the mickey', us: 'make fun of someone', ja: 'からかう' },
]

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
      {/* ── Hero（LPHero と同じ: 中央の大見出し＋デモ） ── */}
      <section className="flex flex-col items-center px-6 pb-16 pt-14" style={GRID_BG_LIGHT}>
        <div className="mb-6 flex items-center gap-2">
          <Image src="/cuppa-app/icon.png" alt="" width={40} height={40} className="rounded-xl shadow-sm" priority />
          <span className="text-base font-bold text-gray-800">Cuppa English</span>
          <span className="text-sm text-cuppa-dark">イギリス英語表現集</span>
        </div>
        <h1 className="mb-8 text-center text-[34px] font-bold leading-tight tracking-tight text-gray-800 md:text-6xl">
          イギリス英語を、
          <br />
          <span className="text-cuppa">アメリカ英語との違い</span>から。
        </h1>
        <ul className="w-full max-w-[600px] overflow-hidden rounded-3xl border border-cuppa-light bg-white shadow-[0_8px_30px_rgba(61,90,122,0.12)]">
          {US_UK_PAIRS.map((p) => (
            <li
              key={p.uk}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-cuppa-light px-5 py-4 last:border-b-0 md:px-8"
            >
              <span className="text-lg font-bold text-gray-900 md:text-2xl">🇬🇧 {p.uk}</span>
              <span className="text-xs text-gray-400 md:text-sm">{p.ja}</span>
              <span className="text-right text-base text-gray-600 md:text-xl">🇺🇸 {p.us}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── About（LPAbout と同じ: 中央見出し、文章＋スマホ） ── */}
      <section className="flex w-full flex-col items-center gap-8 bg-white pb-[42px] pt-[42px] md:gap-10 md:pb-[60px] md:pt-[60px]">
        <h2 className="text-[32px] font-bold text-cuppa md:text-[42px]">Cuppa Englishとは？</h2>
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
        <h2 className="text-center text-[32px] font-bold text-cuppa md:text-[42px]">Cuppa Englishの3つの特徴</h2>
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
            <h2 className="mb-4 text-4xl font-bold leading-tight text-cuppa">デッキとシーンで学べる</h2>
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
