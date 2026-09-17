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

import { SidebarInset, SidebarProvider } from '@backlit/shadcn-design-system'
import { backlitDecorator, dashboardView, mockClient, sectionedView } from './story_support.tsx'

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

/**
 * A page of more than one thing: the view's header, then two sections each
 * naming its own band. The page stacks its content in document order and the
 * sections do the same with theirs.
 */
export const Sectioned: Story = {
  render: () => <ViewFrame />,
  parameters: {
    backlit: { path: '/users/overview', client: mockClient({ view: sectionedView }) },
  },
}

/**
 * The whole slice end to end: a section naming a band, a group tiling three
 * stats inside it, and a table under them.
 */
export const Dashboard: Story = {
  render: () => <ViewFrame />,
  parameters: {
    backlit: { path: '/store/overview', client: mockClient({ view: dashboardView }) },
  },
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
