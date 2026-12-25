import OwnedDeck from './OwnedDeck'

export const metadata = { title: 'RootLink', robots: { index: false, follow: false } }

export default function OwnedDeckPage({ params }: { params: { id: string } }) {
  return <OwnedDeck slug={params.id} />
}
