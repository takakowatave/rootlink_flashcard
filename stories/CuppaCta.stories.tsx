import type { Meta, StoryObj } from '@storybook/react'
import CuppaCta from '../app/components/CuppaCta'

const meta: Meta<typeof CuppaCta> = {
  title: 'Design System/CuppaCta',
  component: CuppaCta,
  parameters: { layout: 'fullscreen' },
}
export default meta

type Story = StoryObj<typeof CuppaCta>

export const Default: Story = { args: { placement: 'phrase_british' } }
