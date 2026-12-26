import { notFound } from 'next/navigation'
import OwnedDeck from '../../OwnedDeck'

export const metadata = { title: 'RootLink', robots: { index: false, follow: false } }

export default function OwnedDeckChapterPage({ params }: { params: { id: string; chapter: string } }) {
  const chapter = Number(params.chapter)
  if (!Number.isInteger(chapter) || chapter < 1) notFound()
  return <OwnedDeck slug={params.id} chapter={chapter} />
}
