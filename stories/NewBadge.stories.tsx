import type { Meta, StoryObj } from '@storybook/react'
import NewBadge from '../app/components/NewBadge'

const meta: Meta<typeof NewBadge> = {
  title: 'Design System/NewBadge',
  component: NewBadge,
  parameters: { layout: 'padded' },
}
export default meta

type Story = StoryObj<typeof NewBadge>

export const Default: Story = {}
