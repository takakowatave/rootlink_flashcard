import Badge from '@/components/Badge'
import { TYPE_LABEL, REGISTER_LABEL, LOCALE_LABEL, pickLabel } from '@/lib/phraseLabels'
import type { DisplayLocale } from '@/types/DisplayLocale'

type Props = {
  type?: string | null
  locale?: string | null
  register?: string | null
  displayLocale: DisplayLocale
}

/** 表現の種類・イギリス英語・カジュアルなどのラベルの並び。一覧・熟語ページ・クイズで共通 */
export default function PhraseBadges({ type, locale, register, displayLocale }: Props) {
  const labels = [
    pickLabel(TYPE_LABEL, type, displayLocale),
    pickLabel(LOCALE_LABEL, locale, displayLocale),
    register !== 'neutral' ? pickLabel(REGISTER_LABEL, register, displayLocale) : null,
  ].filter((l): l is string => !!l)
  if (labels.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2">
      {labels.map((label) => <Badge key={label}>{label}</Badge>)}
    </div>
  )
}
