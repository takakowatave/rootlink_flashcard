import type { Meta, StoryObj } from '@storybook/react'
import { Skeleton, SkeletonGroup } from '../app/components/Skeleton'
import DeckScrollStripSkeleton from '../app/components/DeckScrollStripSkeleton'

const meta: Meta<typeof SkeletonGroup> = {
  title: 'Design System/Skeleton',
  component: SkeletonGroup,
  parameters: { layout: 'padded' },
}
export default meta

type Story = StoryObj<typeof SkeletonGroup>

export const Text: Story = {
  args: {
    className: 'space-y-3',
    children: (
      <>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-10/12" />
      </>
    ),
  },
}

export const DeckStrip: Story = { args: { children: <DeckScrollStripSkeleton /> } }
