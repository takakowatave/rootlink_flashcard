import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Cuppa English「イギリス英語表現集」アプリ（iOS / Android）の LP。
// SEO 記事（/cuppa・ブログ）から内部リンクで集めるため RootLink 内に置く。
// 配色はアプリと同じ水色（tailwind の cuppa.*）。画像は public/cuppa-app/。
// 出典となる作品名は出さない（ユーザー方針）。

// ストア公開前なので空。公開後に URL を入れるとボタンがリンクになる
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

const US_UK_PAIRS: { uk: string; us: string; ja: string }[] = [
  { uk: 'knackered', us: 'beat / wiped out', ja: 'くたくたに疲れた' },
  { uk: 'get a move on', us: 'hurry up', ja: '急いで' },
  { uk: 'on holiday', us: 'on vacation', ja: '休暇中で' },
  { uk: 'take the mickey', us: 'make fun of someone', ja: 'からかう' },
  { uk: 'queue up', us: 'line up', ja: '列に並ぶ' },
]

const ILLUSTRATIONS: { src: string; phrase: string }[] = [
  { src: '/cuppa-app/ill-01.webp', phrase: 'fancy seeing you here' },
  { src: '/cuppa-app/ill-16.webp', phrase: 'on holiday' },
  { src: '/cuppa-app/ill-07.webp', phrase: 'get a move on' },
  { src: '/cuppa-app/ill-12.webp', phrase: 'all right then' },
  { src: '/cuppa-app/ill-09.webp', phrase: "don't you dare" },
  { src: '/cuppa-app/ill-11.webp', phrase: "get one's money's worth" },
]

const SMALL_FEATURES: { title: string; body: string }[] = [
  { title: '全表現に音声', body: '見出しも例文も、イギリス英語の発音で聞けます。' },
  { title: '表現が自動で増える', body: '新しい表現は起動時に自動で届きます。追加料金はかかりません。' },
  { title: 'ログイン不要', body: '登録なしですぐ使えます。進み具合は端末に保存します。' },
  { title: '買い切り', body: `${PRICE}で全部使えます。広告もサブスクもありません。` },
]

const FAQ: { q: string; a: string }[] = [
  { q: 'どの端末で使えますか？', a: 'iPhone と Android に対応しています。' },
  { q: '無料で試せますか？', a: '無料版はありません。表現の例はこのページとブログで見られます。' },
  {
    q: 'どのくらいのレベル向けですか？',
    a: '学校英語をひととおり終えて、教科書に出てこない「生きた言い方」を覚えたい人向けです。解説はすべて日本語です。',
  },
  {
    q: '機種変更で記録は引き継げますか？',
    a: 'ログインがないため、学習の記録は端末ごとの保存です。表現そのものは新しい端末でもすべて使えます。',
  },
]

function StoreButtons() {
  const stores = [
    { label: 'App Store', sub: 'iPhone', href: APP_STORE_URL },
    { label: 'Google Play', sub: 'Android', href: GOOGLE_PLAY_URL },
  ]
  return (
    <div className="flex flex-wrap gap-3">
      {stores.map((s) => {
        const inner = (
          <span className="flex flex-col leading-tight">
            <span className="text-[11px] opacity-80">{s.href ? s.sub : `${s.sub}・近日公開`}</span>
            <span className="text-base font-bold">{s.label}</span>
          </span>
        )
        return s.href ? (
          <a
            key={s.label}
            href={s.href}
            className="flex min-w-[150px] items-center rounded-xl bg-gray-950 px-5 py-2.5 text-white hover:bg-gray-800"
          >
            {inner}
          </a>
        ) : (
          <span
            key={s.label}
            aria-disabled="true"
            className="flex min-w-[150px] items-center rounded-xl bg-gray-950/80 px-5 py-2.5 text-white"
          >
            {inner}
          </span>
        )
      })}
    </div>
  )
}

function PhoneShot({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
  return (
    <div className="mx-auto w-[220px] shrink-0 overflow-hidden rounded-[28px] border-[6px] border-white bg-white shadow-[0_12px_40px_rgba(61,90,122,0.25)] sm:w-[250px]">
      <Image src={src} alt={alt} width={600} height={1298} priority={priority} className="h-auto w-full" />
    </div>
  )
}

function Feature({
  eyebrow,
  title,
  children,
  shot,
  reverse = false,
}: {
  eyebrow: string
  title: string
  children: ReactNode
  shot: ReactNode
  reverse?: boolean
}) {
  return (
    <section
      className={`flex flex-col items-center gap-8 md:flex-row md:gap-12 ${reverse ? 'md:flex-row-reverse' : ''}`}
    >
      <div className="flex flex-1 flex-col gap-3">
        <p className="text-sm font-bold text-cuppa">{eyebrow}</p>
        <h2 className="text-2xl font-bold leading-snug text-gray-950">{title}</h2>
        <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-gray-700">{children}</div>
      </div>
      {shot}
    </section>
  )
}

export default function CuppaAppLandingPage() {
  return (
    <main className="bg-cuppa-surface">
      {/* ヒーロー */}
      <section className="bg-gradient-to-b from-cuppa-light to-cuppa-surface">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-10 px-5 pb-12 pt-12 md:flex-row md:pt-16">
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex items-center gap-3">
              <Image src="/cuppa-app/icon.png" alt="Cuppa English アイコン" width={56} height={56} className="rounded-2xl shadow-sm" />
              <div className="flex flex-col">
                <span className="text-lg font-bold text-gray-950">Cuppa English</span>
                <span className="text-sm text-cuppa-dark">イギリス英語表現集</span>
              </div>
            </div>
            <h1 className="text-3xl font-bold leading-tight text-gray-950 md:text-4xl">
              イギリス英語を、
              <br />
              アメリカ英語との違いから。
            </h1>
            <p className="text-[15px] leading-relaxed text-gray-700">
              イギリスならではの会話表現を、🇺🇸アメリカ英語での言い方と並べて日本語で解説。
              場面が浮かぶイラストと音声つきで、英作文クイズで使える表現にしていきます。
            </p>
            <StoreButtons />
            <p className="text-sm text-gray-500">iPhone / Android ・ {PRICE}（買い切り）・ログイン不要</p>
          </div>
          <PhoneShot src="/cuppa-app/screen-home.webp" alt="Cuppa English のホーム画面" priority />
        </div>
      </section>

      <div className="mx-auto flex max-w-5xl flex-col gap-20 px-5 py-14">
        {/* 売り1: 米英の違い */}
        <Feature
          eyebrow="アメリカではどう言う？"
          title="全表現に、アメリカ英語での言い方つき"
          shot={<PhoneShot src="/cuppa-app/screen-detail.webp" alt="表現の詳細画面。アメリカ英語での言い方が下にある" />}
        >
          <p>
            「イギリスではこう言うけど、アメリカならこう」。違いを日本語で説明しているので、どちらの英語を聞いても迷いません。
          </p>
          <ul className="flex flex-col divide-y divide-cuppa-light overflow-hidden rounded-2xl border border-cuppa-light bg-white">
            {US_UK_PAIRS.map((p) => (
              <li key={p.uk} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 text-sm">
                <span className="font-bold text-gray-950">🇬🇧 {p.uk}</span>
                <span className="text-xs text-gray-400">{p.ja}</span>
                <span className="text-right text-gray-600">🇺🇸 {p.us}</span>
              </li>
            ))}
          </ul>
        </Feature>

        {/* 売り2: イラスト */}
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold text-cuppa">イラストつき</p>
            <h2 className="text-2xl font-bold leading-snug text-gray-950">使う場面が、ひと目で浮かぶ</h2>
            <p className="text-[15px] leading-relaxed text-gray-700">
              表現ごとに、使う場面を描いたイラストがついています。言葉と場面をセットで覚えるから、実際の会話で思い出せます。
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ILLUSTRATIONS.map((il) => (
              <li key={il.src} className="overflow-hidden rounded-2xl border border-cuppa-light bg-white">
                <Image src={il.src} alt={`${il.phrase} のイラスト`} width={480} height={480} className="h-auto w-full" />
                <p className="px-3 py-2 text-xs font-bold leading-snug text-gray-900">{il.phrase}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 売り3: 英米共通の職場表現 */}
        <section className="flex flex-col gap-3 rounded-3xl bg-white p-6 md:p-10">
          <p className="text-sm font-bold text-cuppa">イギリス英語だけじゃない</p>
          <h2 className="text-2xl font-bold leading-snug text-gray-950">英米どちらでも通じる、職場の表現も</h2>
          <p className="text-[15px] leading-relaxed text-gray-700">
            🇬🇧イギリスならではの言い方に加えて、会議やメール、同僚との雑談でそのまま使える英米共通の表現を「職場で使える英語表現」デッキにまとめました。イギリス英語の味わいと、どこでも通じる実用表現を一つのアプリで学べます。
          </p>
        </section>

        {/* 売り4: 英作文クイズ */}
        <Feature
          eyebrow="英作文クイズ"
          title="和訳を見て、英語で言えるかを試す"
          reverse
          shot={<PhoneShot src="/cuppa-app/screen-quiz.webp" alt="英作文クイズの画面。和訳を見て空欄の英語を答える" />}
        >
          <p>
            熟語だけを見て意味を当てるのではなく、和訳を見て英文の空欄を自分で言う形式です。頭文字のヒントはオン・オフを切り替えられます。
          </p>
          <p>覚えた・まだを記録して、苦手な表現だけをくり返し出題できます。</p>
        </Feature>

        {/* 小さな売り */}
        <section className="grid gap-3 sm:grid-cols-2">
          {SMALL_FEATURES.map((f) => (
            <div key={f.title} className="flex flex-col gap-1 rounded-2xl border border-cuppa-light bg-white p-5">
              <h3 className="text-base font-bold text-gray-950">{f.title}</h3>
              <p className="text-sm leading-relaxed text-gray-600">{f.body}</p>
            </div>
          ))}
        </section>

        {/* 料金 + CTA */}
        <section className="flex flex-col items-center gap-4 rounded-3xl bg-cuppa-light px-6 py-10 text-center">
          <Image src="/cuppa-app/icon.png" alt="" width={64} height={64} className="rounded-2xl" />
          <h2 className="text-2xl font-bold text-gray-950">{PRICE}・買い切り</h2>
          <p className="text-[15px] text-gray-700">一度買えば、追加された表現もずっと使えます。</p>
          <StoreButtons />
        </section>

        {/* FAQ */}
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold text-gray-950">よくある質問</h2>
          <dl className="flex flex-col divide-y divide-cuppa-light overflow-hidden rounded-2xl border border-cuppa-light bg-white">
            {FAQ.map((f) => (
              <div key={f.q} className="flex flex-col gap-1 px-5 py-4">
                <dt className="font-bold text-gray-950">{f.q}</dt>
                <dd className="text-sm leading-relaxed text-gray-600">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-cuppa-dark">
          <Link href="/cuppa" className="hover:underline">
            イギリス英語の表現ブログ
          </Link>
          <Link href="/cuppa/app/privacy" className="hover:underline">
            アプリのプライバシーポリシー
          </Link>
        </nav>
      </div>
    </main>
  )
}
