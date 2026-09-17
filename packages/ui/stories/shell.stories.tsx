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

import {
  Badge,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from '@backlit/shadcn-design-system'
import { BacklitShell } from '../src/elements/shell.tsx'
import { BacklitBrand } from '../src/elements/sidebar/brand.tsx'
import { BacklitNavigation } from '../src/elements/sidebar/navigation.tsx'
import { backlitDecorator } from './story_support.tsx'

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

/**
 * The shell Backlit ships: the frame, the sidebar, the brand from the app's
 * preferences and the area's menu, all from the manifest. An application passes
 * which view is on screen and its own page content, and writes no layout.
 */
export const Default: Story = {
  render: () => (
    <BacklitShell resource="users" view="list">
      <Outlet />
    </BacklitShell>
  ),
}

/**
 * The address names no resource — a landing page. The sidebar still draws,
 * because the area falls back to the primary one, which is what a shell should
 * show when it has nothing better to go on.
 */
export const NoAddress: Story = {
  parameters: { backlit: { path: '/' } },
  render: () => (
    <BacklitShell>
      <Outlet />
    </BacklitShell>
  ),
}

/**
 * The other path that stays open: an application that wants its own chrome
 * builds it from the same parts. The brand and the navigation are exported
 * separately, so a custom frame is assembly rather than a fork — it is just no
 * longer the path the package is designed around.
 */
export const HostComposed: Story = {
  render: () => (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <BacklitBrand />
        </SidebarHeader>
        <SidebarContent>
          <BacklitNavigation active={{ resource: 'users', view: 'list' }} />
        </SidebarContent>
        <SidebarFooter>
          <Badge variant="secondary">v0.0.0</Badge>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  ),
}
