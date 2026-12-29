import { Skeleton, SkeletonGroup } from '@/components/Skeleton'

export default function Loading() {
  return (
    <div className="mx-auto flex max-w-[1024px] flex-col items-start gap-8 px-4 py-2 sm:py-8 lg:flex-row">
      <main className="w-full min-w-0 lg:max-w-[672px]">
        <nav className="my-2 text-base">
          <span className="text-muted">← Blog</span>
        </nav>
        <SkeletonGroup className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 aspect-[16/9] w-full rounded-2xl" />
          <div className="space-y-3 pt-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-10/12" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-9/12" />
          </div>
        </SkeletonGroup>
      </main>
    </div>
  )
}
