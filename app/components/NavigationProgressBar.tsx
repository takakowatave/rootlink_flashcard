import Spinner from '@/components/Spinner'

/**
 * 画面を切り替えている間の表示。上端の緑の線と、長引いたとき (0.4秒〜) だけ中央に出る丸。
 * 出し入れは NavigationProgress が受け持つ。
 */
export default function NavigationProgressBar({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="pointer-events-none fixed inset-x-0 top-0 z-[120]">
      <div className="absolute inset-x-0 top-[env(safe-area-inset-top)] h-[3px] overflow-hidden bg-primary-light">
        <div className="h-full origin-left animate-nav-progress bg-primary" />
      </div>
      <div className="absolute left-1/2 top-[45vh] -translate-x-1/2 animate-nav-spinner rounded-full border border-line bg-white p-3 shadow-md">
        <Spinner />
      </div>
    </div>
  )
}
