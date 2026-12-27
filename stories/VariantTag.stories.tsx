import type { Meta, StoryObj } from '@storybook/react'
import VariantTag from '../app/components/VariantTag'

const meta: Meta<typeof VariantTag> = {
  title: 'Design System/VariantTag',
  component: VariantTag,
  parameters: { layout: 'centered' },
}
export default meta

type Story = StoryObj<typeof VariantTag>

export const Uk: Story = { args: { variant: 'uk' } }
export const Us: Story = { args: { variant: 'us' } }
