/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Manifest } from '@backlit/contract'
import { screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNavigation } from '../src/elements/sidebar/navigation.tsx'
import { SidebarProvider } from '@backlit/shadcn-design-system'
import type { BacklitClientContract } from '../src/types.ts'
import { renderApp } from './harness.tsx'

function renderNav(client: BacklitClientContract, path = '/') {
  return renderApp({
    root: () => (
      <SidebarProvider>
        <BacklitNavigation />
      </SidebarProvider>
    ),
    path,
    client,
  })
}

describe('BacklitNavigation', () => {
  test('renders a link per navigation item, addressed by identity', async () => {
    const manifest = {
      preferences: {},
      areas: {
        main: {
          label: 'Main',
          resources: ['users', 'posts'],
          navigation: [
            { label: 'Users', resource: 'users', view: 'list' },
            { label: 'Posts', resource: 'posts', view: 'list' },
          ],
        },
      },
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn().mockResolvedValue(manifest),
      getView: vi.fn(),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderNav(client)

    await waitFor(() => expect(screen.getByRole('link', { name: 'Users' })).toBeInTheDocument())
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/users/list')
    expect(screen.getByRole('link', { name: 'Posts' })).toHaveAttribute('href', '/posts/list')
  })

  test('draws a group with its label, and the entries outside a group with no label', async () => {
    const manifest: Manifest = {
      preferences: {},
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
                { label: 'Team', resource: 'team', view: 'edit' },
              ],
            },
          ],
        },
      },
      extensions: [],
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn().mockResolvedValue(manifest),
      getView: vi.fn(),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    const { container } = renderNav(client)

    await waitFor(() => expect(screen.getByRole('link', { name: 'Team' })).toBeInTheDocument())
    const groups = [...container.querySelectorAll('[data-slot="sidebar-group"]')].map((group) => ({
      label: group.querySelector('[data-slot="sidebar-group-label"]')?.textContent,
      links: [...group.querySelectorAll('a')].map((link) => link.getAttribute('href')),
    }))
    expect(groups).toEqual([
      { label: undefined, links: ['/users/list', '/posts/list'] },
      { label: 'Settings', links: ['/sender/edit', '/team/edit'] },
    ])
  })

  test('shows skeleton rows while the manifest loads', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(() => new Promise<Manifest>(() => {})),
      getView: vi.fn(),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    const { container } = renderNav(client)

    await waitFor(() =>
      expect(container.querySelector('[data-slot="sidebar-menu-skeleton"]')).toBeTruthy()
    )
  })
})
