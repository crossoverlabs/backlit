import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../components/ui/button.tsx'
import { Spinner } from '../components/ui/spinner.tsx'

const meta = {
  title: 'UI/Spinner',
  component: Spinner,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Spinner>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => <Spinner className="size-6 text-muted-foreground" />,
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-muted-foreground">
      <Spinner className="size-4" />
      <Spinner className="size-5" />
      <Spinner className="size-6" />
      <Spinner className="size-8" />
    </div>
  ),
}

export const Weights: Story = {
  render: () => (
    <div className="flex items-center gap-4 text-muted-foreground">
      <Spinner className="size-6" weight="thin" />
      <Spinner className="size-6" weight="light" />
      <Spinner className="size-6" weight="regular" />
      <Spinner className="size-6" weight="bold" />
    </div>
  ),
}

/**
 * The spinner is decorative. The element that changes state announces the
 * change, so a page-level indicator puts the message in a live region and
 * keeps the icon hidden.
 */
export const WithMessage: Story = {
  render: () => (
    <div aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner className="size-4" />
      Loading your records
    </div>
  ),
}

/**
 * The spinner sets no size class, so a parent that sizes its icons sizes the
 * spinner too. Each button below gives the spinner its own size.
 */
export const InButton: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button size="xs">
        <Spinner data-icon="inline-start" />
        Saving
      </Button>
      <Button size="sm">
        <Spinner data-icon="inline-start" />
        Saving
      </Button>
      <Button>
        <Spinner data-icon="inline-start" />
        Saving
      </Button>
      <Button size="lg">
        <Spinner data-icon="inline-start" />
        Saving
      </Button>
    </div>
  ),
}

export const OnSurfaces: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Button>
        <Spinner data-icon="inline-start" />
        Default
      </Button>
      <Button variant="outline">
        <Spinner data-icon="inline-start" />
        Outline
      </Button>
      <Button variant="destructive">
        <Spinner data-icon="inline-start" />
        Destructive
      </Button>
      <Button variant="ghost">
        <Spinner data-icon="inline-start" />
        Ghost
      </Button>
    </div>
  ),
}
