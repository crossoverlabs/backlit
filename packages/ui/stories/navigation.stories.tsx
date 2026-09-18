/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Meta, StoryObj } from '@storybook/react-vite'

import { Sidebar, SidebarContent, SidebarProvider } from '@backlit/shadcn-design-system'
import { BacklitNavigation } from '../src/elements/sidebar/navigation.tsx'
import { backlitDecorator, mockClient } from './story_support.tsx'

function NavSidebar() {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarContent>
          <BacklitNavigation />
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}

const meta: Meta<typeof BacklitNavigation> = {
  title: 'App/Navigation',
  component: BacklitNavigation,
  decorators: [backlitDecorator],
  parameters: {
    backlit: { path: '/users/list' },
  },
}

export default meta

type Story = StoryObj<typeof BacklitNavigation>

/** Items from the manifest; the entry matching the current path is active. */
export const Default: Story = {
  render: () => <NavSidebar />,
}

/** A group of the navigation has a label. The entries before it have none. */
export const Grouped: Story = {
  render: () => <NavSidebar />,
  parameters: {
    backlit: {
      client: mockClient({
        manifest: {
          preferences: { title: 'Backlit Admin' },
          areas: {
            main: {
              label: 'Main',
              resources: ['users', 'posts', 'sender', 'team'],
              navigation: [
                { label: 'Users', resource: 'users', view: 'list' },
                { label: 'Posts', resource: 'posts', view: 'list' },
                {
                  label: 'Settings',
                  items: [
                    { label: 'Sender', resource: 'sender', view: 'edit' },
                    { label: 'Team addresses', resource: 'team', view: 'edit' },
                  ],
                },
              ],
            },
          },
          extensions: [],
        },
      }),
    },
  },
}

/** The manifest is still loading, so the menu shows skeleton rows. */
export const Loading: Story = {
  render: () => <NavSidebar />,
  parameters: {
    backlit: { client: mockClient({ manifest: 'pending' }) },
  },
}
