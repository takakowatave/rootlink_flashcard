'use client'

import Image from 'next/image'
import Link from 'next/link'
import { openExternalLink } from '@/lib/openExternal'
import LanguageToggle from '@/components/LanguageToggle'
import { lpCopy } from '@/lib/lp-copy'
import type { DisplayLocale } from '@/types/DisplayLocale'

interface Props {
  locale: DisplayLocale
  onLocaleChange: (locale: DisplayLocale) => void
}

const CONTACT_URL = 'https://tally.so/r/ODJoEY'

export default function LPFooter({ locale, onLocaleChange }: Props) {
  const copy = lpCopy[locale].footer

  return (
    <footer className="w-full bg-[#202020] py-10">
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-6 px-4 md:px-6">
        <Image
          src="/lp/logo-white.svg"
          alt="RootLink"
          width={120}
          height={28}
          className="h-7 w-auto"
        />

        <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] text-[#8899aa]">
          <Link href="/privacy" className="transition-colors hover:text-white">
            {copy.privacy}
          </Link>
          <Link href="/terms" className="transition-colors hover:text-white">
            {copy.terms}
          </Link>
          <button
            type="button"
            onClick={() => openExternalLink(CONTACT_URL)}
            className="transition-colors hover:text-white"
          >
            {copy.contact}
          </button>
        </div>

        <div>
          <LanguageToggle value={locale} onChange={onLocaleChange} />
        </div>

        <p className="text-[12px] text-[#556070]">
          {copy.copyright}
        </p>
      </div>
    </footer>
  )
}
