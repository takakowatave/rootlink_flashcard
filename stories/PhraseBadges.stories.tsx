import type { Meta, StoryObj } from '@storybook/react'
import PhraseBadges from '../app/components/PhraseBadges'

const meta: Meta<typeof PhraseBadges> = {
  title: 'Design System/PhraseBadges',
  component: PhraseBadges,
}
export default meta
type Story = StoryObj<typeof PhraseBadges>

export const British: Story = { args: { type: 'idiom', locale: 'en-GB', register: 'informal', displayLocale: 'ja' } }
export const BritishWord: Story = { args: { type: 'word', locale: 'en-GB', displayLocale: 'ja' } }
export const Common: Story = { args: { type: 'idiom', locale: null, register: 'neutral', displayLocale: 'ja' } }
