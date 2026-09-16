import type { Meta, StoryObj } from '@storybook/react-vite'
import { WarningIcon, XCircleIcon } from '@phosphor-icons/react'

import { Banner, BannerTitle } from '../components/ui/banner.tsx'

const meta = {
  title: 'UI/Banner',
  component: Banner,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['destructive', 'warning'],
    },
  },
  args: {
    variant: 'destructive',
  },
} satisfies Meta<typeof Banner>

export default meta
type Story = StoryObj<typeof meta>

/**
 * A server that cannot be reached. The query layer reports this condition and
 * clears it when a later request answers.
 */
export const Default: Story = {
  render: (args) => (
    <Banner {...args}>
      <BannerTitle>The server cannot be reached.</BannerTitle>
    </Banner>
  ),
}

/**
 * A lost connection. The browser reports it, so the condition ends by itself
 * when the connection returns.
 */
export const Warning: Story = {
  args: {
    variant: 'warning',
  },
  render: (args) => (
    <Banner {...args}>
      <BannerTitle>No internet connection.</BannerTitle>
    </Banner>
  ),
}

/**
 * An icon before the words. The strip keeps the text in the colour of the
 * page and marks the meaning with the icon, the same way `Alert` does.
 */
export const WithIcon: Story = {
  render: () => (
    <div className="flex flex-col">
      <Banner variant="destructive">
        <XCircleIcon />
        <BannerTitle>The server cannot be reached.</BannerTitle>
      </Banner>
      <Banner variant="warning">
        <WarningIcon />
        <BannerTitle>No internet connection.</BannerTitle>
      </Banner>
    </div>
  ),
}

/**
 * More than one condition at a time. The store holds one entry for each key,
 * and a key belongs to the source that reported it, so a built-in source and
 * a host can both report the same tone and draw two strips of one colour.
 * With no condition, nothing is drawn.
 */
export const Stacked: Story = {
  render: () => (
    <div className="flex flex-col">
      <Banner variant="destructive">
        <XCircleIcon />
        <BannerTitle>The server cannot be reached.</BannerTitle>
      </Banner>
      <Banner variant="destructive">
        <XCircleIcon />
        <BannerTitle>The export service does not answer.</BannerTitle>
      </Banner>
    </div>
  ),
}

/**
 * The strip sits at the top of the shell and runs edge to edge. It takes the
 * width of the page, and the page begins under it.
 */
export const InTheShell: Story = {
  render: (args) => (
    <div className="min-h-64 bg-background">
      <Banner {...args}>
        <XCircleIcon />
        <BannerTitle>The server cannot be reached.</BannerTitle>
      </Banner>
      <div className="p-6">
        <h2 className="text-lg font-medium">Orders</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The page keeps its own layout. The strip does not sit inside it.
        </p>
      </div>
    </div>
  ),
}
