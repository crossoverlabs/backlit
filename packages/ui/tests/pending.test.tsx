/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReactNode } from 'react'
import type { SuccessResponse, ViewNode, WidgetNode, ZoneNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { usePending } from '../src/context.ts'
import { BacklitProvider } from '../src/provider.tsx'
import { BacklitViewPage } from '../src/pages/view_page.tsx'
import { PendingBar } from '../src/elements/pending_bar.tsx'
import { PendingScope } from '../src/elements/pending_scope.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { elementFor, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** Shows the pending state that the nearest scope provides. */
function Probe({ name }: { name: string }): ReactNode {
  return <span data-testid={name}>{usePending() ? 'pending' : 'current'}</span>
}

/** Waits longer than the delay of a scope, in real time. */
async function afterTheDelay(): Promise<void> {
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 260)))
}

function widget(value: string): WidgetNode {
  return { kind: 'widget', title: 'Revenue', description: value }
}

function viewResponse(content: ViewNode['slots']['content']): SuccessResponse & { node: ViewNode } {
  return {
    kind: 'success',
    status: 200,
    node: { kind: 'view', resource: 'orders', name: 'overview', slots: { content } },
  }
}

function zoneNode(value: string): ZoneNode {
  return {
    kind: 'zone',
    id: 'orders_revenue',
    name: 'revenue',
    resource: 'orders',
    slots: { content: [widget(value)] },
  }
}

/** A promise that the test settles by hand, which holds a request open. */
function deferred<Value>() {
  let resolve!: (value: Value) => void
  const promise = new Promise<Value>((settle) => {
    resolve = settle
  })
  return { promise, resolve }
}

function renderPage(client: BacklitClientContract, adapter = testSearchParams()) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={adapter}
      >
        <BacklitViewPage resource="orders" view="overview" />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('PendingScope', () => {
  test('provides the pending state at once, and the bar shows it after its delay', async () => {
    const { container } = render(
      <PendingBar>
        <PendingScope pending>
          <Probe name="block" />
        </PendingScope>
      </PendingBar>
    )

    expect(screen.getByTestId('block')).toHaveTextContent('pending')
    expect(container.querySelector('[data-slot="pending-bar"]')).toBeNull()
    expect(elementFor(container, '[data-slot="pending-announcer"]')).toBeEmptyDOMElement()

    await afterTheDelay()

    expect(container.querySelectorAll('[data-slot="pending-bar"]')).toHaveLength(1)
    expect(elementFor(container, '[data-slot="pending-announcer"]')).toHaveTextContent('Loading')
  })

  test('shows no bar for a request that ends before the delay of the bar', async () => {
    const { container, rerender } = render(
      <PendingBar>
        <PendingScope pending>
          <Probe name="block" />
        </PendingScope>
      </PendingBar>
    )

    rerender(
      <PendingBar>
        <PendingScope pending={false}>
          <Probe name="block" />
        </PendingScope>
      </PendingBar>
    )
    await afterTheDelay()

    expect(screen.getByTestId('block')).toHaveTextContent('current')
    expect(container.querySelector('[data-slot="pending-bar"]')).toBeNull()
    expect(elementFor(container, '[data-slot="pending-announcer"]')).toBeEmptyDOMElement()
  })

  test('marks only the scope that is pending, and the app shows its bar', async () => {
    const { container } = render(
      <PendingBar>
        <PendingScope pending={false}>
          <Probe name="outside" />
          <PendingScope pending>
            <Probe name="inside" />
          </PendingScope>
        </PendingScope>
      </PendingBar>
    )

    await afterTheDelay()

    expect(screen.getByTestId('outside')).toHaveTextContent('current')
    expect(screen.getByTestId('inside')).toHaveTextContent('pending')
    expect(container.querySelectorAll('[data-slot="pending-bar"]')).toHaveLength(1)
  })

  test('marks each scope below a pending scope, with one bar', async () => {
    const { container } = render(
      <PendingBar>
        <PendingScope pending>
          <PendingScope pending={false}>
            <Probe name="first" />
          </PendingScope>
          <PendingScope pending>
            <Probe name="second" />
          </PendingScope>
        </PendingScope>
      </PendingBar>
    )

    await afterTheDelay()

    expect(screen.getByTestId('first')).toHaveTextContent('pending')
    expect(screen.getByTestId('second')).toHaveTextContent('pending')
    expect(container.querySelectorAll('[data-slot="pending-bar"]')).toHaveLength(1)
  })

  test('adds no element, and works with no bar above it', () => {
    const { container } = render(
      <PendingScope pending={false}>
        <Probe name="block" />
      </PendingScope>
    )

    expect(container.innerHTML).toBe('<span data-testid="block">current</span>')
  })
})

describe('Pending view page', () => {
  test('dims a data block while a new request of the same view runs', async () => {
    const next = deferred<SuccessResponse & { node: ViewNode }>()
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi
        .fn()
        .mockResolvedValueOnce(viewResponse([widget('This month')]))
        .mockReturnValueOnce(next.promise),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }
    const adapter = testSearchParams()
    const { container } = renderPage(client, adapter)

    await screen.findByText('This month')
    expect(elementFor(container, '[data-slot="widget"]')).toHaveAttribute('aria-busy', 'false')

    // A root value is a new request of the whole view. The old content stays.
    act(() => adapter.write({ period: 'week' }, undefined))
    await afterTheDelay()

    expect(screen.getByText('This month')).toBeInTheDocument()
    expect(elementFor(container, '[data-slot="widget"]')).toHaveAttribute('aria-busy', 'true')
    expect(container.querySelectorAll('[data-slot="pending-bar"]')).toHaveLength(1)

    await act(async () => {
      next.resolve(viewResponse([widget('This week')]))
      await next.promise
    })

    await screen.findByText('This week')
    expect(elementFor(container, '[data-slot="widget"]')).toHaveAttribute('aria-busy', 'false')
    expect(container.querySelector('[data-slot="pending-bar"]')).toBeNull()
  })

  test('dims the body and the footer of a table, and leaves its header sharp', async () => {
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi
        .fn()
        .mockResolvedValueOnce(
          viewResponse([
            {
              kind: 'table',
              fields: [{ kind: 'number', name: 'total', label: 'Total' }],
              data: [{ total: 1 }],
              footer: [{ label: 'Sum', values: { total: 1 } }],
            },
          ])
        )
        .mockReturnValueOnce(new Promise(() => {})),
      getZone: vi.fn(),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }
    const adapter = testSearchParams()
    const { container } = renderPage(client, adapter)

    await screen.findByText('Sum')
    act(() => adapter.write({ period: 'week' }, undefined))
    await afterTheDelay()

    const parts = ['thead', 'tbody', 'tfoot'].map((part) => elementFor(container, part))
    expect(parts.map((part) => [part.tagName, part.getAttribute('aria-busy')])).toEqual([
      ['THEAD', null],
      ['TBODY', 'true'],
      ['TFOOT', 'true'],
    ])
  })

  test('dims only the zone whose values change, and the page draws the bar', async () => {
    const next = deferred<SuccessResponse & { node: ZoneNode }>()
    const client: BacklitClientContract = {
      getManifest: vi.fn(),
      getView: vi
        .fn()
        .mockResolvedValue(viewResponse([widget('Outside the zone'), zoneNode('This month')])),
      getZone: vi.fn().mockReturnValueOnce(next.promise),
      runAction: vi.fn(),
      getLookup: vi.fn(),
    }
    const adapter = testSearchParams()
    const { container } = renderPage(client, adapter)

    await screen.findByText('This month')

    act(() => adapter.write({ f: { orders_revenue: { period: 'week' } } }, undefined))
    await afterTheDelay()

    const widgets = [...container.querySelectorAll('[data-slot="widget"]')]
    expect(widgets.map((block) => block.getAttribute('aria-busy'))).toEqual(['false', 'true'])
    expect(container.querySelectorAll('[data-slot="pending-bar"]')).toHaveLength(1)

    await act(async () => {
      next.resolve({ kind: 'success', status: 200, node: zoneNode('This week') })
      await next.promise
    })

    await waitFor(() =>
      expect(
        [...container.querySelectorAll('[data-slot="widget"]')].map((block) =>
          block.getAttribute('aria-busy')
        )
      ).toEqual(['false', 'false'])
    )
    expect(screen.getByText('This week')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="pending-bar"]')).toBeNull()
  })
})
