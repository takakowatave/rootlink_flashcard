import type { Metadata } from 'next'

// Cuppa English アプリ（iOS / Android）のプライバシーポリシー。ストア掲載に公開URLが必要なため置く。
export const metadata: Metadata = {
  title: 'Cuppa English プライバシーポリシー',
  alternates: { canonical: '/cuppa/privacy' },
}

const CONTACT = 'rootlink.japan@gmail.com'

export default function CuppaPrivacyPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12 text-gray-800">
      <h1 className="text-2xl font-bold text-gray-950">Cuppa English プライバシーポリシー</h1>
      <p className="text-sm text-gray-500">制定日: 2026年12月8日</p>
      <p>「Cuppa English」（以下「本アプリ」）は、利用者の個人情報を収集しません。</p>
      <ol className="flex list-decimal flex-col gap-4 pl-5">
        <li>収集する情報: 本アプリにはアカウント登録がなく、氏名・メールアドレス・位置情報などを収集しません。広告や利用状況の解析ツールも使っていません。</li>
        <li>端末に保存する情報: クイズの正誤、設定、取得した表現データは、お使いの端末の中だけに保存します。当方には送信されず、アプリを削除すると消えます。</li>
        <li>通信: 新しい表現と音声を取得するため、起動時に当方のデータサーバー（Supabase）へ接続します。このとき利用者を特定する情報は送信しません。通信の仕組み上、IP アドレスなどはサーバーの運営事業者が一時的に受け取ります。</li>
        <li>購入: 購入は Google Play または App Store が処理します。当方が支払い情報を受け取ることはありません。</li>
        <li>本ポリシーの変更: 変更する場合は、このページでお知らせします。</li>
        <li>
          お問い合わせ:{' '}
          <a href={`mailto:${CONTACT}`} className="text-primary underline">{CONTACT}</a>
        </li>
      </ol>
      <p>運営者: RootLink</p>
    </main>
  )
}
