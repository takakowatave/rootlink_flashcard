type Props = {
  /** 余白・位置など配置用のクラスのみ。見た目のクラスは渡さない */
  className?: string
}

/** 追加したばかりの教材につける「NEW」。出すかどうかは lib/deckDisplay の isNewDeck で決める */
export default function NewBadge({ className }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-primary px-2 py-1 text-xs font-bold leading-none text-white${className ? ` ${className}` : ''}`}
    >
      NEW
    </span>
  )
}
