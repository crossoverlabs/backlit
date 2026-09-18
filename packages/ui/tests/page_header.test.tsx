/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import type { Manifest, ViewNode } from '@backlit/contract'

import { renderApp } from './harness.tsx'
import { BacklitShell } from '../src/elements/shell.tsx'
import type { BacklitClientContract } from '../src/types.ts'

const manifest: Manifest = {
  preferences: { title: 'Backlit Commerce' },
  areas: {
    main: {
      label: 'Main',
      resources: ['orders'],
      navigation: [
        { label: 'Orders', resource: 'orders', view: 'list', icon: 'orders' },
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

  test('puts no icon beside the title, even when the menu entry names one', async () => {
    const { container } = renderShell(viewNode({ title: 'Orders' }))

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument())
    // The navigation already marks the page and sits beside this bar, so the
    // same picture twice says nothing. A direct child would be that icon; the
    // sidebar trigger's own is nested inside its button.
    expect(container.querySelector('header > svg')).toBeNull()
  })

  test('draws nothing for a view that does not exist', async () => {
    renderShell(null)

    await waitFor(() => expect(screen.getByText('content')).toBeInTheDocument())
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  test('names the page with the record when the view sent one ([[0184]])', async () => {
    renderShell(
      viewNode({
        name: 'detail',
        title: 'Order detail',
        breadcrumb: {
          ancestors: [{ kind: 'visit', resource: 'orders', view: 'list', text: 'Orders' }],
          record: {
            fields: [{ kind: 'text', name: 'number', label: 'Number' }],
            data: { number: 'INV-1042' },
          },
        },
      }),
      'detail'
    )

    await waitFor(() => expect(screen.getByLabelText('breadcrumb')).toBeInTheDocument())

    // The sidebar names the same view, so the queries are scoped to the trail.
    const trail = within(screen.getByLabelText('breadcrumb'))

    // The ancestor leads back to its view, and the record names the page. The
    // title is not drawn, because the record is the last crumb.
    expect(trail.getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/orders/list')
    expect(trail.getByText('INV-1042')).toBeInTheDocument()
    expect(trail.queryByText('Order detail')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  test('names the page with the title when the breadcrumb sent no record', async () => {
    renderShell(
      viewNode({
        title: 'Members',
        breadcrumb: {
          ancestors: [{ kind: 'visit', resource: 'orders', view: 'list', text: 'Settings' }],
        },
      })
    )

    await waitFor(() => expect(screen.getByLabelText('breadcrumb')).toBeInTheDocument())

    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument()
    // The page is never left unnamed: the title becomes the last crumb.
    expect(screen.getByText('Members')).toHaveAttribute('aria-current', 'page')
  })

  test('leaves the description off when the view sent a breadcrumb', async () => {
    renderShell(
      viewNode({
        title: 'Newsletters',
        description: 'View your newsletters by status.',
        breadcrumb: {
          ancestors: [{ kind: 'visit', resource: 'orders', view: 'list', text: 'Orders' }],
        },
      })
    )

    await waitFor(() => expect(screen.getByLabelText('breadcrumb')).toBeInTheDocument())

    // The trail is what the line is for. A sentence running on after it would
    // leave the crumbs no room.
    expect(screen.queryByText('View your newsletters by status.')).not.toBeInTheDocument()
  })

  test('keeps the plain title for a view that sent no breadcrumb', async () => {
    renderShell(viewNode({ title: 'Orders' }))

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Orders')
    )
    expect(screen.queryByLabelText('breadcrumb')).not.toBeInTheDocument()
  })

  test('takes each crumb icon from the crumb and not from the menu entry', async () => {
    const { container } = renderShell(
      viewNode({
        title: 'Orders',
        breadcrumb: {
          ancestors: [
            { kind: 'visit', resource: 'orders', view: 'list', text: 'Orders', icon: 'orders' },
          ],
        },
      })
    )

    await waitFor(() => expect(screen.getByLabelText('breadcrumb')).toBeInTheDocument())

    // One icon, inside the crumb. The entry's icon is not drawn as well, so the
    // same picture never appears twice on one line.
    expect(within(screen.getByLabelText('breadcrumb')).getByTestId('test-icon')).toBeInTheDocument()
    expect(container.querySelector('header > svg')).toBeNull()
  })
})
