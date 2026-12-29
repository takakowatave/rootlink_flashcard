import type { Meta, StoryObj } from '@storybook/react'
import PhraseCardWithAudio from '../app/components/PhraseCardWithAudio'

const meta: Meta<typeof PhraseCardWithAudio> = {
  title: 'Cards/PhraseCardWithAudio',
  component: PhraseCardWithAudio,
  argTypes: { onSave: { action: 'save' } },
}
export default meta

export const Default: StoryObj<typeof PhraseCardWithAudio> = {
  args: {
    card: {
      id: 'phrase-1', phrase: 'look after sb', meaning_ja: '（人の）世話をする', meaning_en: null,
      example_en: 'She looks after her grandmother.', example_ja: '彼女は祖母の世話をしている。',
      type: 'phrasal_verb', register: null, locale: null, senses: null,
    },
    isSaved: false,
  },
}
