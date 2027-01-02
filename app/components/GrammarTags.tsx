'use client'

import Badge from '@/components/Badge'

// sense ごとの文法タグ表示担当
// grammatical note の日英切り替えとタグ見た目をこのコンポーネントに閉じ込める

type DisplayLocale = 'en' | 'ja'

type Props = {
  tags: string[]
  displayLocale: DisplayLocale
}

// Oxford の grammatical note を日本語表示に寄せる
const GRAMMAR_TAG_LABELS_JA: Record<string, string> = {
  'no object': '自動詞',
  'with object': '他動詞',
  'with adverbial': '副詞句を伴う',
  'with complement': '補語を伴う',
  'with infinitive': '不定詞を伴う',
  'with clause': '節を伴う',
  'mass noun': '不可算名詞',
  'count noun': '可算名詞',
  'usually with modifier': '通常は修飾語を伴う',
  'usually as adjective': '通常は形容詞として用いる',
  'usually as adverb': '通常は副詞として用いる',
  'usually as noun': '通常は名詞として用いる',
  'usually as verb': '通常は動詞として用いる',
  'attributive': '限定用法',
  'predicative': '叙述用法',
  'postpositive': '後位修飾',
  'in singular': '単数形で',
  'in plural': '複数形で',
  'with negative': '否定形で',
  'in combination': '複合語として',
  // 位相ラベル（Oxford registerCodes）
  'informal': '口語',
  'slang': 'スラング',
  'vulgar_slang': '卑俗なスラング',
  'vulgar slang': '卑俗なスラング',
  'derogatory': '軽蔑的',
  'offensive': '侮蔑的',
  'dated': '古風',
  'archaic': '古語',
  'formal': '改まった表現',
}

// 分野ラベル（dictionary_cache の senses[].domains）。分野を増やすときはここに足す
export const DOMAIN_LABELS: Record<string, { ja: string; en: string }> = {
  computing: { ja: 'IT', en: 'IT' },
  business: { ja: 'ビジネス', en: 'Business' },
  medicine: { ja: '医療', en: 'Medicine' },
  law: { ja: '法律', en: 'Law' },
  finance: { ja: '金融', en: 'Finance' },
}

// 位相ラベル（口語・軽蔑的など）のコード。補足がある意味では、補足の囲みの見出しとして使う
export const REGISTER_TAGS = new Set([
  'informal', 'slang', 'vulgar_slang', 'vulgar slang', 'derogatory', 'offensive', 'dated', 'archaic', 'formal',
])

export function isRegisterTag(tag: string): boolean {
  return REGISTER_TAGS.has(tag.trim().toLowerCase())
}

// tag の表記ゆれを吸収
function normalizeGrammarTag(tag: string): string {
  return tag.trim().toLowerCase()
}

// locale に応じて表示文言を決定
export function getDisplayedGrammarTag(
  tag: string,
  displayLocale: DisplayLocale
): string {
  const domain = DOMAIN_LABELS[normalizeGrammarTag(tag)]
  if (domain) return domain[displayLocale]

  if (displayLocale === 'en') {
    return tag.replace(/_/g, ' ')
  }

  const normalizedTag = normalizeGrammarTag(tag)
  return GRAMMAR_TAG_LABELS_JA[normalizedTag] ?? tag
}

export default function GrammarTags({ tags, displayLocale }: Props) {
  // 重複と空文字を落とす
  const normalizedTags = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))]

  if (normalizedTags.length === 0) {
    return null
  }

  return (
    <>
      {normalizedTags.map((tag) => (
        <Badge key={tag}>{getDisplayedGrammarTag(tag, displayLocale)}</Badge>
      ))}
    </>
  )
}