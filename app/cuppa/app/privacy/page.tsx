import type { Metadata } from 'next'

// Cuppa English「イギリス英語表現集」アプリ（iOS / Android）のプライバシーポリシー。
// ストア申請（Play Console / App Store Connect）に載せる URL。
// アプリの実装（cuppaenglish リポ）: ログインなし、進捗は端末内 (@capacitor/preferences)、
// RootLink の Supabase から表現データと音声を読み取りのみ。分析・広告 SDK なし。

const CONTACT = 'rootlink.japan@gmail.com'

export const metadata: Metadata = {
  title: 'プライバシーポリシー｜イギリス英語表現集（Cuppa English）',
  description: 'Cuppa English「イギリス英語表現集」アプリのプライバシーポリシーです。',
  alternates: { canonical: '/cuppa/app/privacy' },
}

type Section = { title: string; body: string[] }

const JA: Section[] = [
  {
    title: '1. 事業者情報',
    body: ['アプリ名：イギリス英語表現集（Cuppa English）', '運営者：RootLink', `お問い合わせ：${CONTACT}`],
  },
  {
    title: '2. 収集する情報',
    body: [
      '本アプリは、利用者の個人情報を収集しません。アカウント登録やログインはなく、氏名・メールアドレス・電話番号・位置情報・連絡先・写真・広告識別子などを取得しません。',
      '利用状況の分析ツールや広告配信のしくみ（SDK）も組み込んでいません。',
    ],
  },
  {
    title: '3. 端末に保存する情報',
    body: [
      'クイズの成績・学習の進み具合・設定・取得した表現データは、お使いの端末の中にだけ保存します（iOS は UserDefaults、Android は SharedPreferences）。これらの情報を運営者や第三者に送信することはありません。',
      'アプリを削除すると、端末に保存した情報も消えます。',
    ],
  },
  {
    title: '4. 通信について',
    body: [
      '本アプリは、新しい表現や音声を届けるため、起動時などに運営者のサーバー（Supabase を利用）から表現データと音声ファイルを読み込みます。通信は読み取りのみで、利用者に関する情報を送信することはありません。',
      '通信のしくみ上、接続元の IP アドレスなどがサーバー事業者のアクセスログに一時的に記録されることがありますが、運営者がこれを個人の特定や分析に使うことはありません。',
    ],
  },
  {
    title: '5. 購入について',
    body: [
      '本アプリの購入は App Store または Google Play の決済で行われます。支払い情報は Apple または Google が管理し、運営者がクレジットカード番号などを受け取ることはありません。',
    ],
  },
  {
    title: '6. 子どもの利用',
    body: ['本アプリは年齢を問わず利用できます。本アプリは子どもを含むどの利用者からも個人情報を収集しません。'],
  },
  {
    title: '7. ポリシーの変更',
    body: ['本ポリシーを変更する場合は、このページで改定内容をお知らせします。'],
  },
  {
    title: '8. お問い合わせ',
    body: [`本ポリシーに関するお問い合わせは ${CONTACT} までご連絡ください。`],
  },
]

const EN: Section[] = [
  {
    title: '1. About',
    body: ['App: British English Phrases (Cuppa English)', 'Operator: RootLink', `Contact: ${CONTACT}`],
  },
  {
    title: '2. Information we collect',
    body: [
      'The app does not collect any personal information. There is no account or sign-in, and we do not collect your name, email address, phone number, location, contacts, photos or advertising identifiers.',
      'The app contains no analytics or advertising SDKs.',
    ],
  },
  {
    title: '3. Data stored on your device',
    body: [
      'Quiz results, learning progress, settings and downloaded phrase data are stored only on your device (UserDefaults on iOS, SharedPreferences on Android). They are never sent to us or to any third party.',
      'Deleting the app also deletes this data.',
    ],
  },
  {
    title: '4. Network access',
    body: [
      'To deliver new phrases and audio, the app downloads phrase data and audio files from our server (hosted on Supabase). These requests are read-only and send no information about you.',
      'As with any internet connection, your IP address may be recorded temporarily in the hosting provider’s access logs. We do not use it to identify or analyse users.',
    ],
  },
  {
    title: '5. Purchases',
    body: [
      'The app is purchased through the App Store or Google Play. Payment details are handled by Apple or Google, and we never receive your card number.',
    ],
  },
  {
    title: '6. Children',
    body: ['The app can be used by people of any age. It does not collect personal information from anyone, including children.'],
  },
  {
    title: '7. Changes',
    body: ['If we change this policy, we will post the updated version on this page.'],
  },
  {
    title: '8. Contact',
    body: [`For questions about this policy, contact ${CONTACT}.`],
  },
]

function Sections({ sections }: { sections: Section[] }) {
  return (
    <div className="flex flex-col gap-6">
      {sections.map((s) => (
        <section key={s.title} className="flex flex-col gap-2">
          <h2 className="text-base font-bold text-gray-950">{s.title}</h2>
          {s.body.map((p) => (
            <p key={p} className="text-sm leading-relaxed text-gray-700">
              {p}
            </p>
          ))}
        </section>
      ))}
    </div>
  )
}

export default function CuppaAppPrivacyPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-10 px-4 py-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-gray-950">プライバシーポリシー</h1>
        <p className="text-sm text-gray-500">イギリス英語表現集（Cuppa English）アプリ</p>
        <p className="text-sm text-gray-500">制定日：2026年12月8日</p>
      </div>
      <Sections sections={JA} />
      <hr className="border-gray-200" />
      <div className="flex flex-col gap-2" lang="en">
        <h2 className="text-2xl font-bold text-gray-950">Privacy Policy</h2>
        <p className="text-sm text-gray-500">British English Phrases (Cuppa English) app · Effective December 8, 2026</p>
      </div>
      <div lang="en">
        <Sections sections={EN} />
      </div>
    </main>
  )
}
