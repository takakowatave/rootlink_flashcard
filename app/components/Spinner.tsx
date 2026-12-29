/** 読み込み中のくるくる回る丸 */
export default function Spinner({ className = 'size-7' }: { className?: string }) {
  return <div className={`animate-spin rounded-full border-[3px] border-primary-light border-t-primary ${className}`} />
}
