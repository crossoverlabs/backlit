/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Meta, StoryObj } from '@storybook/react-vite'
import { Outlet } from '@tanstack/react-router'

import { SidebarInset, SidebarProvider } from '@backlit/design-system'
import { backlitDecorator, mockClient } from './story_support.tsx'

function ViewFrame() {
  return (
    <SidebarProvider>
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}

const meta: Meta = {
  title: 'App/View',
  decorators: [backlitDecorator],
  parameters: {
    layout: 'fullscreen',
  },
}

export default meta

type Story = StoryObj

/** The view resolved: its content blocks render — here, a table. */
export const Loaded: Story = {
  render: () => <ViewFrame />,
  parameters: { backlit: { path: '/users/list' } },
}

/** Cold load: a generic spinner, since the view's shape is unknown until it arrives. */
export const Loading: Story = {
  render: () => <ViewFrame />,
  parameters: { backlit: { path: '/users/list', client: mockClient({ view: 'pending' }) } },
}

/** The address resolves to no view — a not-found empty state. */
export const NotFound: Story = {
  render: () => <ViewFrame />,
  parameters: { backlit: { path: '/users/missing', client: mockClient({ view: null }) } },
}

/** The request failed — an error alert, distinct from a missing view. */
export const Errored: Story = {
  name: 'Error',
  render: () => <ViewFrame />,
  parameters: { backlit: { path: '/users/broken', client: mockClient({ view: 'error' }) } },
}
