// 見出し（小さな灰色の文字）＋本文の補足欄。
// 熟語ページの「使う場面」「アメリカではどう言う？」や、単語ページの意味ごとの「補足」で共通。
// Cuppa English アプリの解説欄と同じ、囲みや色を付けない見た目。
type Props = {
  title: string
  children: React.ReactNode
  /** 上の余白。並べるときは 'md'、意味の直後に置くときは 'sm' */
  spacing?: 'sm' | 'md'
}

export default function DetailSection({ title, children, spacing = 'md' }: Props) {
  return (
    <section className={spacing === 'sm' ? 'mt-3' : 'mt-5'}>
      <h2 className="mb-1 text-xs font-semibold text-muted">{title}</h2>
      {children}
    </section>
  )
}
