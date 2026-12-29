import type { Meta, StoryObj } from '@storybook/react'
import CardIllustration from '../app/components/CardIllustration'

const meta: Meta<typeof CardIllustration> = {
  title: 'Components/CardIllustration',
  component: CardIllustration,
  decorators: [(Story) => <div className="max-w-[390px]"><Story /></div>],
}
export default meta

export const Default: StoryObj<typeof CardIllustration> = {
  args: {
    src: '/phrase-images/09c88785-772a-4f63-b4ff-b10b7879438f.jpg',
    alt: '表現のイラスト',
  },
}
