import type { Meta, StoryObj } from '@storybook/react'
import AudioButton from '../app/components/AudioButton'
import ExampleAudioButton from '../app/components/ExampleAudioButton'
import { phraseExampleAudio } from '../app/lib/exampleAudio'

const meta: Meta<typeof AudioButton> = {
  title: 'Design System/AudioButton',
  component: AudioButton,
  args: { label: '音声を再生', onPlay: () => {} },
}
export default meta

type Story = StoryObj<typeof AudioButton>

export const Example: Story = { name: '例文の横' }
export const Headword: Story = { name: '見出しの横', args: { size: 'lg' } }
export const Loading: Story = { name: '音声の用意中', args: { loading: true } }
export const Unavailable: Story = { name: '音声なし', args: { unavailable: true } }
export const WithSource: Story = {
  name: '例文用（音声の取り込みつき）',
  render: () => <ExampleAudioButton audio={phraseExampleAudio('sample-1')} />,
}
