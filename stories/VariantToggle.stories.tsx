import type { Meta, StoryObj } from '@storybook/react'
import { useState } from 'react'
import VariantToggle from '../app/components/VariantToggle'
import type { EnglishVariant } from '../app/types/EnglishVariant'

const meta: Meta<typeof VariantToggle> = {
  title: 'Design System/VariantToggle',
  component: VariantToggle,
  parameters: { layout: 'centered' },
}
export default meta

type Story = StoryObj<typeof VariantToggle>

function Interactive({ initial, labels, size }: { initial: EnglishVariant; labels?: Record<EnglishVariant, string>; size?: 'sm' | 'md' }) {
  const [variant, setVariant] = useState<EnglishVariant>(initial)
  return <VariantToggle value={variant} onChange={setVariant} labels={labels} size={size} />
}

export const Uk: Story = { render: () => <Interactive initial="uk" /> }
export const Us: Story = { render: () => <Interactive initial="us" /> }
export const Small: Story = { render: () => <Interactive initial="uk" size="sm" /> }
export const Settings: Story = {
  render: () => <Interactive initial="uk" labels={{ uk: 'イギリス', us: 'アメリカ' }} />,
}
