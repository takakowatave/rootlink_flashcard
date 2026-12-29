import type { Meta, StoryObj } from '@storybook/react'
import NavigationProgressBar from '../app/components/NavigationProgressBar'

const meta: Meta<typeof NavigationProgressBar> = {
  title: 'Design System/NavigationProgressBar',
  component: NavigationProgressBar,
  parameters: { layout: 'fullscreen' },
  args: { label: '読み込み中...' },
}
export default meta

type Story = StoryObj<typeof NavigationProgressBar>

export const Default: Story = {}
