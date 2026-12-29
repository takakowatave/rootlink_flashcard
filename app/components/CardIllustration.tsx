type Props = {
  src: string
  alt: string
  className?: string
}

/**
 * 単語・熟語カードに出すイラスト。4:3 の枠で見せる。
 * 枠の高さは画像が届く前から決まるので、読み込み中に下の文字が動かない。
 */
export default function CardIllustration({ src, alt, className = '' }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      decoding="async"
      className={`w-full aspect-[4/3] object-cover rounded-lg bg-surface ${className}`}
    />
  )
}
