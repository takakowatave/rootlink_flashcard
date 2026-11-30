export default function Loading() {
  return (
    <div className="mx-auto flex max-w-[1024px] flex-col items-start gap-8 px-4 py-2 sm:py-8 lg:flex-row">
      <main className="w-full min-w-0 lg:max-w-[672px]">
        <nav className="my-2 text-base">
          <span className="text-muted">← Blog</span>
        </nav>
        <div className="animate-pulse space-y-4" aria-label="読み込み中">
          <div className="h-8 w-3/4 rounded-md bg-gray-200" />
          <div className="h-4 w-40 rounded-md bg-gray-200" />
          <div className="mt-4 aspect-[16/9] w-full rounded-2xl bg-gray-200" />
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full rounded-md bg-gray-200" />
            <div className="h-4 w-11/12 rounded-md bg-gray-200" />
            <div className="h-4 w-10/12 rounded-md bg-gray-200" />
            <div className="h-4 w-full rounded-md bg-gray-200" />
            <div className="h-4 w-9/12 rounded-md bg-gray-200" />
          </div>
        </div>
      </main>
    </div>
  )
}
