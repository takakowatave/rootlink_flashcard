import type { Meta, StoryObj } from '@storybook/react'
import AppDownloadCta from '../app/components/AppDownloadCta'

const meta: Meta<typeof AppDownloadCta> = {
  title: 'Design System/AppDownloadCta',
  component: AppDownloadCta,
  parameters: { layout: 'fullscreen' },
}
export default meta

type Story = StoryObj<typeof AppDownloadCta>

export const Word: Story = { args: { placement: 'word' } }
export const Blog: Story = { args: { placement: 'blog', className: 'mx-4 mt-10 overflow-hidden rounded-2xl' } }
