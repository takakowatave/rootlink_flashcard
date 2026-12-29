import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'
import SegmentedToggle from '../app/components/SegmentedToggle'

const meta: Meta<typeof SegmentedToggle> = {
  title: 'Design System/SegmentedToggle',
  component: SegmentedToggle,
  parameters: { layout: 'centered' },
}
export default meta

type Story = StoryObj<typeof SegmentedToggle>

const OPTIONS = [
  { value: 'all', label: 'すべて' },
  { value: 'word', label: '単語' },
  { value: 'phrase', label: '熟語' },
]

function Interactive({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial)
  return <SegmentedToggle options={OPTIONS} value={value} onChange={setValue} ariaLabel="単語と熟語の切り替え" />
}

export const All: Story = { render: () => <Interactive initial="all" /> }
export const Phrase: Story = { render: () => <Interactive initial="phrase" /> }
