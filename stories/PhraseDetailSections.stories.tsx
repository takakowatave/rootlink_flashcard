import type { Meta, StoryObj } from '@storybook/react'
import PhraseDetailSections from '../app/components/PhraseDetailSections'

const meta: Meta<typeof PhraseDetailSections> = {
  title: 'Design System/PhraseDetailSections',
  component: PhraseDetailSections,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div className="max-w-md rounded-xl border border-line bg-white p-4">
        <Story />
      </div>
    ),
  ],
}
export default meta

type Story = StoryObj<typeof PhraseDetailSections>

export const British_Full: Story = {
  name: 'イギリス英語・全部の欄あり',
  args: {
    phraseCardId: 'sample-1',
    phrase: 'wind someone up',
    meaningJa: '（人を）からかう、かつぐ',
    extraExamples: [
      { en: "Don't worry, he's just winding you up.", ja: '気にしないで、彼はからかってるだけだから。', ja_highlight: ['からかってる'] },
      { en: 'Stop winding your sister up and finish your dinner.', ja: '妹をからかうのはやめて、夕飯を食べちゃいなさい。', ja_highlight: ['からかう'] },
    ],
    sceneJa: '友だちや家族との冗談。',
    usageNoteJa: '親しい相手との冗談で使うくだけた言い方。悪口ではないが、仕事の場や目上の人には向かない。',
    similar: [
      { phrase: "pull someone's leg", note_ja: '冗談で人をかつぐ。英米どちらでも使える' },
      { phrase: 'tease', note_ja: '「からかう」のふつうの言い方。いじわるな感じも含む' },
    ],
    similarHrefs: { "pull someone's leg": "/word/pull_someone's_leg" },
    originJa: 'ぜんまい仕掛けのおもちゃや時計のねじを巻くことから。',
    usEquivalent: "pull someone's leg / mess with someone",
    usExampleEn: "You're pulling my leg, you didn't really win the lottery!",
    usExampleJa: 'からかってるんでしょ、宝くじに当たったなんて嘘だよね！',
    usNoteJa: 'アメリカでは pull someone\'s leg や mess with someone が普通。',
    related: [
      { phrase: 'take the mickey', href: '/word/take_the_mickey' },
      { phrase: 'be having a laugh', href: '/word/be_having_a_laugh' },
    ],
    relatedTitle: '似た意味の表現',
  },
}

export const General_SceneOnly: Story = {
  name: '英米共通・書き足し前（使う場面だけ。似た意味の表現は手で選ぶまで出さない）',
  args: {
    phraseCardId: 'sample-1',
    phrase: 'office romance',
    meaningJa: '社内恋愛',
    sceneJa: '職場の人間関係の話。',
  },
}
