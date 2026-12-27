import { displayPhrase } from '@/lib/phraseDisplay'

// 記事中の表現イラスト。Cuppa English の LP と同じ白枠のチェキ風で、下に表現を添える。
// 意味は直後の PhraseCard に出るので、ここには書かない。
type Props = {
  src: string
  phrase: string
  meaningJa?: string | null
  /** 何枚目か。左右交互に少し傾ける */
  index?: number
}

export default function PhraseCheki({ src, phrase, meaningJa, index = 0 }: Props) {
  const label = displayPhrase(phrase)
  return (
    <figure
      className={`not-prose mx-auto my-8 w-[260px] bg-white p-3 pb-4 shadow-[0_8px_20px_rgba(61,90,122,0.22)] sm:w-[320px] ${index % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={meaningJa ? `${label}（${meaningJa}）のイラスト` : `${label} のイラスト`}
        width={720}
        height={720}
        loading="lazy"
        decoding="async"
        className="block h-auto w-full"
      />
      <figcaption className="mt-3 text-center text-base font-semibold leading-tight text-gray-800">{label}</figcaption>
    </figure>
  )
}
