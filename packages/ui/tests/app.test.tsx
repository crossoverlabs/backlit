/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewNode } from '@backlit/contract'
import { Outlet, RouterProvider } from '@tanstack/react-router'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitApp } from '../src/app.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import {
  createTestRouter,
  renderApp,
  testLink,
  testNavigate,
  testSearchParams,
} from './harness.tsx'

describe('BacklitViewPage routing', () => {
  test("renders the addressed view's content", async () => {
    const node: ViewNode = {
      kind: 'view',
      resource: 'users',
      name: 'list',
      slots: {
        content: [
          {
            kind: 'table',
            fields: [{ kind: 'text', name: 'name', label: 'Name' }],
            data: [{ name: 'Ada' }],
          },
        ],
      },
    }
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn().mockResolvedValue({ kind: 'success', status: 200, node }),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderApp({ root: () => <Outlet />, path: '/users/list', client })

    await waitFor(() => expect(screen.getByText('Ada')).toBeInTheDocument())
    expect(client.getView).toHaveBeenCalledWith('users', 'list', undefined, {})
  })

  test('renders a not-found for a missing view', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi.fn().mockResolvedValue({ kind: 'error', status: 404, code: 'E_VIEW_NOT_FOUND' }),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderApp({ root: () => <Outlet />, path: '/users/missing', client })

    await waitFor(() => expect(screen.getByText(/does not exist/i)).toBeInTheDocument())
  })

  test('fails the request when a success response carries no view node', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      // The protocol says a view request answers with a view node ([[0100]]),
      // so this response breaks it.
      getView: vi.fn().mockResolvedValue({ kind: 'success', status: 200 }),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }

    renderApp({ root: () => <Outlet />, path: '/users/list', client })

    await waitFor(() =>
      expect(screen.getByText('This view could not be loaded')).toBeInTheDocument()
    )
  })
})

describe('BacklitApp composition', () => {
  test('wraps the host router with the app environment', async () => {
    const router = createTestRouter(
      () => (
        <>
          <div>shell chrome</div>
          <Outlet />
        </>
      ),
      '/'
    )

    render(
      <BacklitApp
        baseUrl="/api"
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <RouterProvider router={router} />
      </BacklitApp>
    )

    await waitFor(() => expect(screen.getByText('shell chrome')).toBeInTheDocument())
  })
})
