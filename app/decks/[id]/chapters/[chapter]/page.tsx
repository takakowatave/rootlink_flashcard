import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import DeckClient from '../../DeckClient'
import { getDeck, getChapterEntriesSSR, UUID_RE, type DeckRow } from '../../deckSsr'
import { chapterCount } from '@/lib/chapters'

// 誰が見ても同じ画面なので、一度作ったら使い回す (ISR)。学習の記録や保存状態は DeckClient が端末で読む。
// generateStaticParams が無いと revalidate を書いても毎回作り直しになる。
export const revalidate = 60
export async function generateStaticParams(): Promise<Array<{ id: string; chapter: string }>> {
  return []
}

function canonicalPath(deck: DeckRow, chapter: number): string {
  return `/decks/${deck.slug ?? deck.id}/chapters/${chapter}`
}

function parseChapter(v: string): number | null {
  const n = Number(v)
  if (!Number.isInteger(n) || n < 1) return null
  return n
}

export async function generateMetadata({ params }: { params: { id: string; chapter: string } }): Promise<Metadata> {
  const deck = await getDeck(params.id)
  const chapter = parseChapter(params.chapter)
  if (!deck || chapter == null) return { title: 'RootLink' }
  const label = `Chapter ${String(chapter).padStart(2, '0')}`
  const title = `${deck.name} ${label}｜RootLink`
  return {
    title,
    alternates: { canonical: canonicalPath(deck, chapter) },
    robots: deck.is_official ? undefined : { index: false, follow: true },
  }
}

export default async function ChapterPage({ params }: { params: { id: string; chapter: string } }) {
  const deck = await getDeck(params.id)
  const chapter = parseChapter(params.chapter)
  if (!deck || chapter == null) notFound()

  if (UUID_RE.test(params.id) && deck.slug) {
    permanentRedirect(canonicalPath(deck, chapter))
  }

  const { chapterEntries, totalWords } = await getChapterEntriesSSR(deck.id, chapter, deck.label)
  const total = chapterCount(totalWords, deck.label)
  if (chapter > total) notFound()

  return (
    <DeckClient
      deck={{
        id: deck.id,
        slug: deck.slug,
        name: deck.name,
        label: deck.label,
        description: deck.description,
        is_premium: deck.is_premium,
      }}
      initialEntries={chapterEntries}
      totalWordsHint={totalWords}
      chapter={chapter}
    />
  )
}
