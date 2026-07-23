/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Outlet } from '@tanstack/react-router'

import {
  Badge,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from '@backlit/design-system'
import { BacklitNavigation } from '../src/elements/navigation.tsx'
import { backlitDecorator } from './story_support.tsx'

/**
 * The whole app shell a host composes: a coss sidebar with Backlit's navigation,
 * and the content area holding the router outlet. Everything is coss;
 * `<BacklitNavigation/>` and the `<Outlet/>` are the only anchors — the shell is
 * the host's root route ([[0044]]).
 */
function Shell({ inject }: { inject?: ReactNode }) {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>Backlit Admin</SidebarHeader>
        <SidebarContent>
          <BacklitNavigation />
          {inject}
        </SidebarContent>
        <SidebarFooter>
          <Badge variant="secondary">v0.0.0</Badge>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}

const meta: Meta = {
  title: 'App/Shell',
  decorators: [backlitDecorator],
  parameters: {
    layout: 'fullscreen',
    backlit: { path: '/users/list' },
  },
}

export default meta

type Story = StoryObj

export const Default: Story = {
  render: () => <Shell />,
}

/**
 * The composition seam: a custom coss element injected between the navigation
 * and the footer, arranged by JSX order — no slot API.
 */
export const WithInjection: Story = {
  render: () => <Shell inject={<Badge>Pro plan</Badge>} />,
}
