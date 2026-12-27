import type { EnglishVariant } from '@/types/EnglishVariant'

// 綴りや発音記号がどちらの英語かを示す小さな枠つきラベル
export default function VariantTag({ variant }: { variant: EnglishVariant }) {
  return (
    <span className="rounded-md border border-current px-1.5 py-px text-xs leading-tight">
      {variant.toUpperCase()}
    </span>
  )
}
