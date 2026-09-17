/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import type { Manifest, ViewNode } from '@backlit/contract'

import { renderApp } from './harness.tsx'
import { BacklitShell } from '../src/elements/shell.tsx'
import type { BacklitClientContract } from '../src/types.ts'

const manifest: Manifest = {
  preferences: { title: 'Backlit Commerce' },
  areas: {
    main: {
      resources: ['orders'],
      navigation: [
        { label: 'Orders', resource: 'orders', view: 'list', icon: 'orders' },
        // The same resource with no icon on the entry, to prove the header takes
        // the icon from the entry rather than from the resource.
        { label: 'Order detail', resource: 'orders', view: 'detail' },
      ],
    },
  },
  extensions: [],
}

function viewNode(node: Partial<ViewNode> = {}): ViewNode {
  return { kind: 'view', resource: 'users', name: 'list', slots: { content: [] }, ...node }
}

function clientFor(view: ViewNode | null): BacklitClientContract {
  return {
    getManifest: vi.fn().mockResolvedValue(manifest),
    getView: vi
      .fn()
      .mockResolvedValue(view === null ? null : { kind: 'success', status: 200, node: view }),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
}

/** Stands in for an icon an application registers. */
function testIcon({ className }: { className?: string | undefined }) {
  return <svg data-testid="test-icon" className={className} />
}

function renderShell(view: ViewNode | null, at = 'list') {
  return renderApp({
    root: () => (
      <BacklitShell resource="orders" view={at}>
        content
      </BacklitShell>
    ),
    client: clientFor(view),
    // The entry names `orders`, which is an icon of this application rather
    // than one the packages draw for themselves.
    icons: { orders: testIcon },
  })
}

describe('BacklitPageHeader', () => {
  test('names the page from the view it is showing', async () => {
    renderShell(viewNode({ title: 'Orders', description: 'Every order placed.' }))

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Orders')
    )
    expect(screen.getByText('Every order placed.')).toBeInTheDocument()
  })

  test('draws nothing at all for a view naming neither', async () => {
    renderShell(viewNode())

    await waitFor(() => expect(screen.getByText('content')).toBeInTheDocument())
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  test('draws nothing while the view is still on its way', () => {
    renderShell(viewNode({ title: 'Orders' }))

    // Nothing has resolved yet, so there is no bar to push the page down.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  test('marks the page with the icon its menu entry names', async () => {
    const { container } = renderShell(viewNode({ title: 'Orders' }))

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument())
    // A direct child, to name the entry's icon and not the sidebar trigger's.
    expect(container.querySelector('header > svg')).toBeInTheDocument()
  })

  test('draws no icon when the entry pointing at the view names none', async () => {
    const { container } = renderShell(viewNode({ name: 'detail', title: 'Order #1007' }), 'detail')

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument())
    expect(container.querySelector('header > svg')).toBeNull()
  })

  test('draws nothing for a view that does not exist', async () => {
    renderShell(null)

    await waitFor(() => expect(screen.getByText('content')).toBeInTheDocument())
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })
})
