import type { DisplayLocale } from '@/types/DisplayLocale'

// 分野（dictionary_cache の senses[].domains）。分野を増やすときはここに足す
const DOMAIN_LABELS: Record<string, Record<DisplayLocale, string>> = {
  computing: { ja: 'IT', en: 'IT' },
  business: { ja: 'ビジネス', en: 'Business' },
  medicine: { ja: '医療', en: 'Medicine' },
  law: { ja: '法律', en: 'Law' },
  finance: { ja: '金融', en: 'Finance' },
}

type Props = {
  domain: string
  displayLocale: DisplayLocale
}

/**
 * その意味が使われる分野（IT・医療など）。意味の文字のすぐ右に置く。
 * 品詞や可算などの文法ラベル（Badge）とは別の種類の情報なので、形も置き場所も分ける。色は彩度なし
 */
export default function DomainTag({ domain, displayLocale }: Props) {
  const label = DOMAIN_LABELS[domain]?.[displayLocale]
  if (!label) return null
  return (
    <span className="ml-2 inline-block whitespace-nowrap rounded bg-neutral-100 px-1.5 py-0.5 align-middle text-xs font-medium leading-tight text-neutral-600">
      {label}
    </span>
  )
}
