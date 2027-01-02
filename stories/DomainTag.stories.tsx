import type { Meta, StoryObj } from '@storybook/react'
import DomainTag from '../app/components/DomainTag'

const meta: Meta<typeof DomainTag> = {
  title: 'Design System/DomainTag',
  component: DomainTag,
  parameters: { layout: 'centered' },
  decorators: [
    (Story) => (
      <p className="text-base font-medium text-black">
        解約・解約率
        <Story />
      </p>
    ),
  ],
}
export default meta

type Story = StoryObj<typeof DomainTag>

export const Computing: Story = { name: 'IT', args: { domain: 'computing', displayLocale: 'ja' } }
export const Business: Story = { name: 'ビジネス', args: { domain: 'business', displayLocale: 'ja' } }
export const Medicine: Story = { name: '医療', args: { domain: 'medicine', displayLocale: 'ja' } }
