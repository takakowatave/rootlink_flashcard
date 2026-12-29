import { Skeleton } from '@/components/Skeleton'
import { DECK_CARD_WIDTH_CLASS } from '@/components/deckCardWidth'

/** DeckScrollStrip を読み込んでいる間の形 */
export default function DeckScrollStripSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-5 w-20" />
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className={`h-[180px] shrink-0 rounded-2xl ${DECK_CARD_WIDTH_CLASS}`} />
        ))}
      </div>
    </div>
  )
}
