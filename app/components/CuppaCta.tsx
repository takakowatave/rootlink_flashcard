import Image from 'next/image'
import StoreBadges, { type CtaPlacement } from '@/components/StoreBadges'
import { CUPPA_RELEASED } from '@/lib/storeLinks'

const GRID_BG_STRONG = {
  backgroundImage: `
    linear-gradient(rgba(20,40,70,0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(20,40,70,0.12) 1px, transparent 1px),
    linear-gradient(89deg, #3d5a7a 0%, #55739a 40%, #8099b5 100%)
  `,
  backgroundSize: '32px 32px, 32px 32px, 100% 100%',
}

// Cuppa English アプリのダウンロード案内。/cuppa/app の LP と、公開後のイギリス英語の熟語ページで使う。
export default function CuppaCta({ placement }: { placement: CtaPlacement }) {
  return (
    <section className="flex w-full flex-col items-center overflow-hidden pt-[32px] md:pt-[60px]" style={GRID_BG_STRONG}>
      <div className="flex w-full max-w-[800px] flex-col items-center gap-8 px-5 md:flex-row md:items-end md:gap-12 md:px-6 lg:px-0">
        <div className="order-1 flex flex-col gap-3 text-center md:order-2 md:text-left">
          <p className="text-[34px] font-bold leading-none text-white md:text-[44px]">
            {CUPPA_RELEASED ? 'Cuppa English' : 'アプリは近日公開'}
          </p>
          <p className="text-[20px] font-bold leading-tight text-white md:text-[26px]">iPhone / Android・800円の買い切り</p>
          <StoreBadges app="cuppa" placement={placement} className="hidden flex-wrap items-center gap-4 pb-[80px] md:flex" />
        </div>
        <div className="order-2 h-[300px] w-[240px] overflow-hidden md:order-1 md:h-[360px] md:w-[270px]">
          <div className="w-full shrink-0 overflow-hidden rounded-[28px] rounded-b-none border-[6px] border-white bg-white shadow-[0_12px_40px_rgba(61,90,122,0.25)]">
            <Image
              src="/cuppa-app/screen-home.webp"
              alt="Cuppa English のホーム画面"
              width={600}
              height={1298}
              className="block h-auto w-full"
            />
          </div>
        </div>
      </div>
      <StoreBadges app="cuppa" placement={placement} className="flex w-full items-center justify-center gap-2 px-4 pb-8 pt-6 md:hidden" />
    </section>
  )
}
