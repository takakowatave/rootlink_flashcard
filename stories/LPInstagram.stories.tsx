import type { Meta, StoryObj } from '@storybook/react'
import LPInstagram from '../app/components/LPInstagram'

const meta: Meta<typeof LPInstagram> = {
  title: 'LP/LPInstagram',
  component: LPInstagram,
  parameters: { layout: 'fullscreen' },
}
export default meta

type Story = StoryObj<typeof LPInstagram>

export const Japanese: Story = { args: { locale: 'ja' } }
