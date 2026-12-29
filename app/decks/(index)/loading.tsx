import DeckScrollStripSkeleton from '@/components/DeckScrollStripSkeleton'
import { Skeleton, SkeletonGroup } from '@/components/Skeleton'

// (index) に入れて一覧だけに効かせる。app/decks 直下に置くと /decks/[id] にも効き、
// 存在しないデッキが 404 ではなく 200 で返ってしまう。
export default function Loading() {
  return (
    <div className="bg-surface min-h-screen">
      <SkeletonGroup className="mx-auto flex w-full max-w-[860px] flex-col gap-8 px-4 pb-6 pt-20">
        <Skeleton className="h-7 w-32" />
        <DeckScrollStripSkeleton />
        <DeckScrollStripSkeleton />
        <DeckScrollStripSkeleton />
      </SkeletonGroup>
    </div>
  )
}
