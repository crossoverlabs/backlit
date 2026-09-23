import type { Meta, StoryObj } from '@storybook/react-vite'

import { Avatar, AvatarImage } from '../components/ui/avatar.tsx'
import { Thumbnail } from '../components/ui/thumbnail.tsx'

const meta = {
  title: 'UI/Thumbnail',
  component: Thumbnail,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Thumbnail>

export default meta
type Story = StoryObj<typeof meta>

const photo = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=160'

export const Default: Story = {
  args: { src: photo, alt: 'A watch' },
}

export const Sizes: Story = {
  args: { src: photo },
  render: () => (
    <div className="flex items-center gap-3">
      <Thumbnail src={photo} size="sm" />
      <Thumbnail src={photo} />
      <Thumbnail src={photo} size="lg" />
    </div>
  ),
}

/** An image that fails to load keeps the muted square in its place. */
export const Broken: Story = {
  args: { src: 'https://invalid.test/missing.png', alt: 'Missing' },
}

/** The thumbnail has the sizes of the avatar, so the two line up. */
export const BesideAnAvatar: Story = {
  args: { src: photo },
  render: () => (
    <div className="flex items-center gap-3">
      <Thumbnail src={photo} />
      <Avatar>
        <AvatarImage src={photo} />
      </Avatar>
    </div>
  ),
}
