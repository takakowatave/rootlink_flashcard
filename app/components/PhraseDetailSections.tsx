import Link from 'next/link'
import SenseExample from '@/components/SenseExample'
import DetailSection from '@/components/DetailSection'
import { phraseExtraExampleAudio } from '@/lib/exampleAudio'

// 熟語ページの「詳しい解説」部分。データがある欄だけ出す（無い欄は見出しごと出さない）。
// 順番: 追加の例文 → 使う場面 → 失礼にならない？ → 似た表現との違い → 起源 → アメリカでは → 似た意味の表現
// 中身は日本語だけなので、日本語表示のときだけ使う。

export type PhraseExtraExample = { en: string; ja: string; ja_highlight?: string[] | null }
export type PhraseSimilar = { phrase: string; note_ja: string }
export type RelatedPhraseLink = { phrase: string; href: string }

type Props = {
  phraseCardId: string
  phrase: string
  // 和訳ハイライトの推定に使う（ja_highlight が無い例文用）
  meaningJa?: string | null
  extraExamples?: PhraseExtraExample[] | null
  sceneJa?: string | null
  usageNoteJa?: string | null
  similar?: PhraseSimilar[] | null
  // 似た表現のうちページがあるもののリンク先（表現名 → href）
  similarHrefs?: Record<string, string> | null
  originJa?: string | null
  usEquivalent?: string | null
  usExampleEn?: string | null
  usExampleJa?: string | null
  usNoteJa?: string | null
  related?: RelatedPhraseLink[] | null
  // 関連表現の見出し（「似た意味の表現」）
  relatedTitle?: string | null
}


export default function PhraseDetailSections({
  phraseCardId,
  phrase,
  meaningJa,
  extraExamples,
  sceneJa,
  usageNoteJa,
  similar,
  similarHrefs,
  originJa,
  usEquivalent,
  usExampleEn,
  usExampleJa,
  usNoteJa,
  related,
  relatedTitle,
}: Props) {
  // index は DB の並びのまま持つ（サーバーがその番目の文を読み上げる）
  const examples = (extraExamples ?? []).map((ex, index) => ({ ex, index })).filter(({ ex }) => ex?.en)
  const similars = (similar ?? []).filter((s) => s && s.phrase)
  const hasUs = !!(usEquivalent || usExampleEn || usNoteJa)
  const links = related ?? []

  return (
    <div>
      {examples.length > 0 && (
        <div className="flex flex-col gap-1">
          {examples.map(({ ex, index }) => (
            <SenseExample
              key={index}
              example={ex.en}
              translation={ex.ja}
              displayLocale="ja"
              audio={phraseExtraExampleAudio(phraseCardId, index)}
              phrase={phrase}
              meaning={meaningJa ?? undefined}
            />
          ))}
        </div>
      )}

      {sceneJa && (
        <DetailSection title="使う場面">
          <p className="text-sm leading-relaxed text-gray-800">{sceneJa}</p>
        </DetailSection>
      )}

      {usageNoteJa && (
        <DetailSection title="失礼にならない？ 誰に使う？">
          <p className="text-sm leading-relaxed text-gray-800">{usageNoteJa}</p>
        </DetailSection>
      )}

      {similars.length > 0 && (
        <DetailSection title="似た表現との違い">
          <dl className="text-sm">
            {similars.map((s) => (
              <div key={s.phrase} className="flex gap-3 border-t border-line py-2">
                <dt className="w-2/5 shrink-0 font-semibold text-primary">
                  {similarHrefs?.[s.phrase] ? (
                    <Link href={similarHrefs[s.phrase]} className="hover:underline">{s.phrase}</Link>
                  ) : (
                    s.phrase
                  )}
                </dt>
                <dd className="leading-relaxed text-gray-800">{s.note_ja}</dd>
              </div>
            ))}
          </dl>
        </DetailSection>
      )}

      {originJa && (
        <DetailSection title="起源・由来">
          <p className="text-sm leading-relaxed text-gray-800">{originJa}</p>
        </DetailSection>
      )}

      {hasUs && (
        <DetailSection title="アメリカではどう言う？">
          <div className="rounded bg-primary-subtle px-3 py-2.5 text-sm text-gray-800">
            {usEquivalent && <p className="text-base font-semibold text-primary-dark">{usEquivalent}</p>}
            {usExampleEn && <p className="mt-1 leading-relaxed">{usExampleEn}</p>}
            {usExampleJa && <p className="leading-relaxed text-gray-500">{usExampleJa}</p>}
            {usNoteJa && <p className="mt-2 leading-relaxed">{usNoteJa}</p>}
          </div>
        </DetailSection>
      )}

      {links.length > 0 && (
        <DetailSection title={relatedTitle ?? '関連表現'}>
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
        </DetailSection>
      )}
    </div>
  )
}
