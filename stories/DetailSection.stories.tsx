import type { Meta, StoryObj } from '@storybook/react'
import DetailSection from '../app/components/DetailSection'

const meta: Meta<typeof DetailSection> = {
  title: 'Design System/DetailSection',
  component: DetailSection,
}
export default meta
type Story = StoryObj<typeof DetailSection>

export const SenseNote: Story = {
  args: {
    title: '補足',
    spacing: 'sm',
    children: (
      <p className="text-sm leading-relaxed text-gray-800">
        enough をくだけて書いた形。Nuff said.（言うまでもない）の形でよく使う。
      </p>
    ),
  },
}

export const Scene: Story = {
  args: {
    title: '使う場面',
    children: <p className="text-sm leading-relaxed text-gray-800">親しい人との会話。</p>,
  },
}
