import Link from 'next/link'
import SenseExample from '@/components/SenseExample'

// 熟語ページの「詳しい解説」部分。データがある欄だけ出す（無い欄は見出しごと出さない）。
// 順番: 追加の例文 → 使う場面 → 失礼にならない？ → 似た表現との違い → 起源 → アメリカでは → 関連表現
// 中身は日本語だけなので、日本語表示のときだけ使う。

export type PhraseExtraExample = { en: string; ja: string; ja_highlight?: string[] | null }
export type PhraseSimilar = { phrase: string; note_ja: string }
export type RelatedPhraseLink = { phrase: string; href: string }

type Props = {
  phrase: string
  // 和訳ハイライトの推定に使う（ja_highlight が無い例文用）
  meaningJa?: string | null
  extraExamples?: PhraseExtraExample[] | null
  sceneJa?: string | null
  usageNoteJa?: string | null
  similar?: PhraseSimilar[] | null
  originJa?: string | null
  usEquivalent?: string | null
  usExampleEn?: string | null
  usExampleJa?: string | null
  usNoteJa?: string | null
  related?: RelatedPhraseLink[] | null
  // 関連表現の見出し（「同じ場面で使う表現」など、選び方に合わせる）
  relatedTitle?: string | null
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h2 className="mb-1 text-xs font-semibold text-muted">{title}</h2>
      {children}
    </section>
  )
}

export default function PhraseDetailSections({
  phrase,
  meaningJa,
  extraExamples,
  sceneJa,
  usageNoteJa,
  similar,
  originJa,
  usEquivalent,
  usExampleEn,
  usExampleJa,
  usNoteJa,
  related,
  relatedTitle,
}: Props) {
  const examples = (extraExamples ?? []).filter((e) => e && e.en)
  const similars = (similar ?? []).filter((s) => s && s.phrase)
  const hasUs = !!(usEquivalent || usExampleEn || usNoteJa)
  const links = related ?? []

  return (
    <div>
      {examples.length > 0 && (
        <div className="flex flex-col gap-1">
          {examples.map((ex, i) => (
            <SenseExample
              key={i}
              example={ex.en}
              translation={ex.ja}
              displayLocale="ja"
              phrase={phrase}
              meaning={meaningJa ?? undefined}
              translationHighlight={ex.ja_highlight ?? null}
            />
          ))}
        </div>
      )}

      {sceneJa && (
        <Section title="使う場面">
          <p className="text-sm leading-relaxed text-gray-800">{sceneJa}</p>
        </Section>
      )}

      {usageNoteJa && (
        <Section title="失礼にならない？ 誰に使う？">
          <p className="text-sm leading-relaxed text-gray-800">{usageNoteJa}</p>
        </Section>
      )}

      {similars.length > 0 && (
        <Section title="似た表現との違い">
          <dl className="text-sm">
            {similars.map((s) => (
              <div key={s.phrase} className="flex gap-3 border-t border-line py-2">
                <dt className="w-2/5 shrink-0 font-semibold text-primary">{s.phrase}</dt>
                <dd className="leading-relaxed text-gray-800">{s.note_ja}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {originJa && (
        <Section title="起源・由来">
          <p className="text-sm leading-relaxed text-gray-800">{originJa}</p>
        </Section>
      )}

      {hasUs && (
        <Section title="アメリカではどう言う？">
          <div className="rounded bg-primary-subtle px-3 py-2.5 text-sm text-gray-800">
            {usEquivalent && <p className="text-base font-semibold text-primary-dark">{usEquivalent}</p>}
            {usExampleEn && <p className="mt-1 leading-relaxed">{usExampleEn}</p>}
            {usExampleJa && <p className="leading-relaxed text-gray-500">{usExampleJa}</p>}
            {usNoteJa && <p className="mt-2 leading-relaxed">{usNoteJa}</p>}
          </div>
        </Section>
      )}

      {links.length > 0 && (
        <Section title={relatedTitle ?? '関連表現'}>
          <div className="flex flex-wrap gap-2">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg border border-line px-2.5 py-1 text-sm text-primary hover:bg-primary-subtle"
              >
                {l.phrase}
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}
