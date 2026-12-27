import Image from 'next/image'
import { FaInstagram } from 'react-icons/fa6'
import { HiPlay } from 'react-icons/hi'
import { buttonClassName } from '@/components/buttonStyles'
import { lpCopy } from '@/lib/lp-copy'
import type { DisplayLocale } from '@/types/DisplayLocale'

interface Props {
  locale: DisplayLocale
}

const INSTAGRAM_URL = 'https://www.instagram.com/rootlink.etymo/'

// Instagram 公式の埋め込みは投稿ごとに外部スクリプトと iframe を読み込むので使わない。
// 表紙画像 (public/lp/instagram/{word}.jpg、4:5) だけを並べて投稿へリンクする。
const POSTS = [
  { word: 'reject',      url: 'https://www.instagram.com/reel/DhU8qC3CBKO/' },
  { word: 'circumspect', url: 'https://www.instagram.com/reel/DhAWWdUIOrK/' },
  { word: 'magnanimous', url: 'https://www.instagram.com/reel/Dg9xaQRtsAO/' },
  { word: 'omnipotent',  url: 'https://www.instagram.com/reel/DhIEj3Uh03u/' },
] as const

export default function LPInstagram({ locale }: Props) {
  const copy = lpCopy[locale].instagram

  return (
    <section className="bg-primary-subtle px-4 py-[42px] md:px-6 md:py-[80px]">
      <div className="mx-auto max-w-[860px]">
        <div className="mb-8 text-center md:mb-10">
          <h2 className="mb-4 text-[32px] font-bold leading-tight text-primary md:text-[42px]">
            {copy.title}
          </h2>
          <p className="text-balance text-[15px] leading-relaxed text-gray-500">{copy.body}</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-white">
              <Image src="/favicon.svg" alt="" width={22} height={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#333]">rootlink.etymo</p>
              <p className="flex items-center gap-1 text-xs text-dim">
                <FaInstagram aria-hidden />
                Instagram
              </p>
            </div>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClassName({ size: 'sm', className: 'shrink-0' })}
            >
              {copy.follow}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-px border-t border-line bg-line md:grid-cols-4">
            {POSTS.map((post) => (
              <a
                key={post.word}
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-[4/5] overflow-hidden bg-white"
              >
                <Image
                  src={`/lp/instagram/${post.word}.jpg`}
                  alt={copy.postAlt(post.word)}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, 215px"
                />
                <span className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-1 text-xs font-bold text-primary-dark group-hover:underline">
                  <HiPlay className="size-4" aria-hidden />
                  {copy.watch}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
