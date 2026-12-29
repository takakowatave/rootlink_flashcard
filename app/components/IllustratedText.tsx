import type { ReactNode } from 'react'
import CardIllustration from '@/components/CardIllustration'

type Props = {
  illustrationSrc?: string
  /** 絵の代替テキスト */
  alt: string
  children?: ReactNode
}

/**
 * 語源や解説の枠、熟語カード、クイズの答えの中身。文章の右上に小さな絵を置き、長い文は絵の下へ回り込む。
 * 絵の大きさはここだけで決める。絵が無ければ文章だけになる。
 */
export default function IllustratedText({ illustrationSrc, alt, children }: Props) {
  return (
    <div className="flow-root">
      {illustrationSrc && (
        <div className="float-right ml-3 w-36">
          <CardIllustration src={illustrationSrc} alt={alt} />
        </div>
      )}
      {children}
    </div>
  )
}
