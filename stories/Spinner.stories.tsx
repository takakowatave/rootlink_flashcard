import type { Meta, StoryObj } from '@storybook/react'
import Spinner from '../app/components/Spinner'

const meta: Meta<typeof Spinner> = {
  title: 'Design System/Spinner',
  component: Spinner,
  parameters: { layout: 'padded' },
}
export default meta

type Story = StoryObj<typeof Spinner>

export const Default: Story = {}
