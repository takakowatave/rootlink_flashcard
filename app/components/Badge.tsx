import type { ReactNode } from 'react'

type BadgeProps = {
  children: ReactNode
  /** sm: 通常 (text-xs) / md: 埋め込みカードなど一回り大きく (text-sm) */
  size?: 'sm' | 'md'
  /** pill: 丸（品詞など） / square: 角丸2px・彩度なし（他動詞・口語など、意味ごとの補足） */
  shape?: 'pill' | 'square'
  /** 余白・shrink など配置用のクラスのみ。見た目のクラスは渡さない */
  className?: string
}

/**
 * 品詞・フレーズ種別・ロケール・レジスターなどのラベル表示用バッジ。
 * 単語カード・フレーズカード・クイズで共通の見た目をここに集約する。
 */
export default function Badge({ children, size = 'sm', shape = 'pill', className }: BadgeProps) {
  const textSize = size === 'md' ? 'text-sm' : 'text-xs'
  const look =
    shape === 'square'
      ? 'rounded-sm border-neutral-300 px-1.5 py-0.5 text-neutral-500'
      : 'rounded-full border-muted px-2 py-1 text-muted'
  return (
    <span
      className={`inline-flex items-center border ${look} ${textSize} font-medium${className ? ` ${className}` : ''}`}
    >
      {children}
    </span>
  )
}
