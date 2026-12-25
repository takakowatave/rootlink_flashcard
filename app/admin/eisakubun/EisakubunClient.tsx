'use client'

import { useRouter } from 'next/navigation'
import SpeakingDrill, { type SpeakingCard } from '@/components/SpeakingDrill'

export default function EisakubunClient({ cards }: { cards: SpeakingCard[] }) {
  const router = useRouter()
  return <SpeakingDrill cards={cards} onQuit={() => router.push('/')} />
}
