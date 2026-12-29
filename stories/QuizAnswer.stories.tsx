import type { Meta, StoryObj } from '@storybook/react'
import Badge from '../app/components/Badge'
import PhraseNotes from '../app/components/PhraseNotes'
import QuizAnswer from '../app/components/QuizAnswer'
import { phraseExampleAudio } from '../app/lib/exampleAudio'

// 単語・熟語・瞬間英作文で共通の答えのカード
const meta: Meta<typeof QuizAnswer> = {
  title: 'Quiz/QuizAnswer',
  component: QuizAnswer,
}
export default meta

type Story = StoryObj<typeof QuizAnswer>

export const Word: Story = {
  name: '単語・熟語クイズ (見出しは上にある)',
  args: {
    meaning: '（乱暴に）押しやる、突き飛ばす',
    example: 'She shoved him aside and marched into the room.',
    exampleJa: '彼女は彼を押しのけて部屋に入っていった。',
    exampleAudio: phraseExampleAudio('sample-1'),
  },
}

export const WithIllustration: Story = {
  name: '熟語クイズ (絵あり)',
  args: {
    meaning: 'おじけづく、土壇場で尻込みする',
    example: 'He got cold feet the day before the job interview.',
    exampleJa: '彼は面接の前日に怖じ気づいた。',
    exampleAudio: phraseExampleAudio('sample-1'),
    illustration: { src: '/phrase-images/3a1e7fd6-e919-47a7-9899-89c7ed47ea8f.jpg', alt: 'get cold feet のイラスト' },
  },
}

export const Speaking: Story = {
  name: '瞬間英作文 (見出しと保存ボタンつき)',
  args: {
    badge: <Badge>覚えるべき表現</Badge>,
    title: 'switch from A to B',
    onSave: () => {},
    meaning: 'AからBに移る',
    example: 'She switched from tea to coffee.',
    exampleJa: '彼女は紅茶からコーヒーに変えた。',
    exampleAudio: phraseExampleAudio('sample-1'),
    children: (
      <div className="mt-2">
        <PhraseNotes explanation="from のあとに元の場所、to のあとに今の場所を置きます。" displayLocale="ja" />
      </div>
    ),
  },
}

export const Saved: Story = { name: '保存済み', args: { ...Speaking.args, isSaved: true } }
