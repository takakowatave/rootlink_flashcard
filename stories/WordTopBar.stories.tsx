import type { Meta, StoryObj } from '@storybook/react'
import WordTopBar from '../app/components/WordTopBar'

const meta: Meta<typeof WordTopBar> = {
  title: 'Design System/WordTopBar',
  component: WordTopBar,
  parameters: { layout: 'fullscreen', viewport: { defaultViewport: 'mobile1' }, nextjs: { appDirectory: true } },
}
export default meta

type Story = StoryObj<typeof WordTopBar>

// 単語ページ（共有ボタンあり）
export const Word: Story = {
  args: { query: 'nuff', displayLocale: 'ja', onShare: () => {} },
}

// 熟語ページ（共有ボタンなし）
export const Phrase: Story = {
  args: { query: 'by the book', displayLocale: 'ja' },
}
