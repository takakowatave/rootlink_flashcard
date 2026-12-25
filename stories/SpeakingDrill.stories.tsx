import type { Meta, StoryObj } from '@storybook/react'
import SpeakingDrill, { type SpeakingCard } from '../app/components/SpeakingDrill'

const cards: SpeakingCard[] = [
  { id: '1', phrase: 'look after', meaningJa: '世話をする', exampleEn: "Could you look after my cat while I'm away?", exampleJa: '留守の間、猫の面倒を見てもらえる？', exampleJaHighlight: ['面倒を見て'] },
  { id: '2', phrase: 'drift apart', meaningJa: '（特に大きな理由もなく）徐々に疎遠になる', exampleEn: "We didn't have a big fight, we just drifted apart.", exampleJa: '大喧嘩をしたわけではなく、ただ自然に疎遠になっていきました。', exampleJaHighlight: ['疎遠になっていきました'] },
  { id: '3', phrase: 'give something a go', meaningJa: '試しにやってみる、挑戦してみる', exampleEn: 'If I wanted that job, I might give it a go.', exampleJa: 'その仕事が欲しければ、挑戦してみるかもしれません。' },
  { id: '4', phrase: 'sort something out', meaningJa: '(問題を)片付ける、解決する', exampleEn: 'Did you sort out the problem with your neighbour?', exampleJa: '隣人との問題は片付きましたか？', exampleJaHighlight: ['片付きました'] },
]

const meta: Meta<typeof SpeakingDrill> = {
  title: 'Quiz/SpeakingDrill',
  component: SpeakingDrill,
  parameters: { layout: 'fullscreen' },
  args: { cards, onQuit: () => {} },
}
export default meta

type Story = StoryObj<typeof SpeakingDrill>

export const Default: Story = {}
export const Empty: Story = { args: { cards: [] } }
