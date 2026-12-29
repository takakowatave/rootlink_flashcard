import type { Meta, StoryObj } from '@storybook/react'
import SaveButton from '../app/components/SaveButton'

const meta: Meta<typeof SaveButton> = {
  title: 'Design System/SaveButton',
  component: SaveButton,
  argTypes: { onSave: { action: 'save' } },
}
export default meta

type Story = StoryObj<typeof SaveButton>

export const Unsaved: Story = { args: { isSaved: false } }
export const Saved: Story = { args: { isSaved: true } }
