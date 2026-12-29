/** 読み込み中に出すグレーの板。形と大きさは className で決める。 */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`rounded-md bg-gray-200 ${className}`} />
}

/** Skeleton をまとめる枠。点滅と読み上げの文言はここに集約する。各画面の loading.tsx で使う。 */
export function SkeletonGroup({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label="読み込み中" className={`animate-pulse ${className}`}>
      {children}
    </div>
  )
}
