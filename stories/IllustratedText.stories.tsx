import type { Meta, StoryObj } from '@storybook/react'
import IllustratedText from '../app/components/IllustratedText'

const meta: Meta<typeof IllustratedText> = {
  title: 'Components/IllustratedText',
  component: IllustratedText,
  decorators: [(Story) => <div className="max-w-[374px] bg-primary-subtle p-2"><Story /></div>],
}
export default meta

export const Default: StoryObj<typeof IllustratedText> = {
  args: {
    illustrationSrc: '/phrase-images/09c88785-772a-4f63-b4ff-b10b7879438f.jpg',
    alt: '表現のイラスト',
    children: '座っている人に「詰めて」と頼むくだけた言い方。ベンチやソファ、電車の座席などで使う。',
  },
}
