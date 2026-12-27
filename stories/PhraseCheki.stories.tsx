import type { Meta, StoryObj } from '@storybook/react'
import PhraseCheki from '../app/components/blog/PhraseCheki'

const meta: Meta<typeof PhraseCheki> = {
  title: 'Blog/PhraseCheki',
  component: PhraseCheki,
  parameters: { layout: 'padded' },
}
export default meta

type Story = StoryObj<typeof PhraseCheki>

export const Default: Story = {
  args: {
    src: '/phrase-images/e1c8ef01-2220-4c72-8bea-6b183c97c916.jpg',
    phrase: 'get a move on',
    meaningJa: '急いで',
  },
}

// 2枚目は逆向きに傾く
export const SecondInArticle: Story = {
  args: { ...Default.args, index: 1 },
}
