import DeckScrollStrip from '@/components/DeckScrollStrip'
import DeckRequestForm from '@/components/DeckRequestForm'
import PageHeader from '@/components/PageHeader'
import { DECKS_PAGE_LABEL_ORDER, toShortName, getDeckImage, sortDecksByDifficulty, deckCardTitle, isNewDeck } from '@/lib/deckDisplay'
import { detectServerLocale } from '@/lib/serverLocale'
import { messages } from '@/lib/i18n/messages'

type Deck = {
  id: string
  slug: string | null
  name: string
  label: string
  word_count: number
  is_premium: boolean
  created_at: string
}

// 一覧は誰が見ても同じなので、開くたびに DB へ行かず 60 秒は使い回す (getDeck と同じ)
async function fetchOfficialDecks(): Promise<Deck[]> {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/decks` +
      '?select=id,slug,name,label,word_count,is_premium,created_at&is_official=eq.true&order=label.asc,name.asc&limit=100',
    { headers: { apikey: key, Authorization: `Bearer ${key}` }, next: { revalidate: 60 } },
  )
  return res.ok ? ((await res.json()) as Deck[]) : []
}

// 章単位の課金へ移行したため、デッキカードでは premium 判定を出さない (常に全デッキを開ける)
export default async function DecksPage() {
  const locale = detectServerLocale()
  const t = messages[locale].decksIndex
  const c = messages[locale].common
  const decks = await fetchOfficialDecks()

  return (
    <div className="bg-surface min-h-screen">
      <PageHeader
        items={[
          { label: c.home, href: '/' },
          { label: t.breadcrumbTitle },
        ]}
      />
      <div className="flex justify-center w-full">
        <div className="w-full max-w-[860px] px-4 py-6 flex flex-col gap-8">

          <h1 className="text-xl font-bold text-gray-950">{t.title}</h1>

          {DECKS_PAGE_LABEL_ORDER.map(label => {
            const group = sortDecksByDifficulty(decks.filter(d => d.label === label))
            if (group.length === 0) return null
            // 全部新しいなら見出しに 1 つだけ。一部だけ新しいときはそのカードに出す
            const allNew = group.every(d => isNewDeck(d.created_at))
            return (
              <DeckScrollStrip
                key={label}
                label={label}
                labelIsNew={allNew}
                items={group.map(deck => {
                  const shortName = toShortName(deck.name, deck.label)
                  return {
                    key: deck.id,
                    ...deckCardTitle(deck.name, deck.label),
                    imageSrc: getDeckImage(deck.label, shortName),
                    wordCount: deck.word_count,
                    isNew: !allNew && isNewDeck(deck.created_at),
                    href: `/decks/${deck.slug ?? deck.id}`,
                  }
                })}
              />
            )
          })}

          <DeckRequestForm />
        </div>
      </div>
    </div>
  )
}
