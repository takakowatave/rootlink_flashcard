'use client'

import NewBadge from '@/components/NewBadge'

type Props = {
  label: string
  /** 見出しの横に NEW を出す */
  isNew?: boolean
}

export default function DeckLabelBadge({ label, isNew }: Props) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-3xl font-bold text-gray-950 tracking-tight">
      {label}
      {isNew && <NewBadge />}
    </h3>
  )
}
