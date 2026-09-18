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
