import type { Meta, StoryObj } from '@storybook/react'
import AppDownloadCta from '../app/components/AppDownloadCta'

const meta: Meta<typeof AppDownloadCta> = {
  title: 'Design System/AppDownloadCta',
  component: AppDownloadCta,
  parameters: { layout: 'padded' },
}
export default meta

type Story = StoryObj<typeof AppDownloadCta>

export const Word: Story = { args: { placement: 'word' } }
export const BritishPhrase: Story = { args: { placement: 'phrase_british' } }
