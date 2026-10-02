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
import { render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { useViewAddress } from '../src/context.ts'
import { BacklitProvider } from '../src/provider.tsx'
import { BacklitViewPage } from '../src/pages/view_page.tsx'
import { ViewAddressScope } from '../src/elements/view_address_scope.tsx'
import type { BacklitClientContract, ViewAddress } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/**
 * A host block that shows the address it reads. It takes the place of the
 * widget block, and it uses the title of the widget as its test ID.
 */
function AddressWidget({ node }: { node: WidgetNode }): ReactNode {
  return <span data-testid={node.title}>{JSON.stringify(useViewAddress() ?? null)}</span>
}

/** Shows the address that the nearest scope provides. */
function Probe({ name }: { name: string }): ReactNode {
  return <span data-testid={name}>{JSON.stringify(useViewAddress() ?? null)}</span>
}

function addressOf(testId: string): unknown {
  return JSON.parse(screen.getByTestId(testId).textContent)
}

function viewResponse(
  args: string[] | undefined,
  content: ViewNode['slots']['content']
): SuccessResponse & { node: ViewNode } {
  return {
    kind: 'success',
    status: 200,
    node: {
      kind: 'view',
      resource: 'orders',
      name: 'show',
      ...(args !== undefined && { args }),
      slots: { content },
    },
  }
}

function renderPage(client: BacklitClientContract, args?: string[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
        blocks={{ widget: AddressWidget }}
      >
        <BacklitViewPage resource="orders" view="show" {...(args !== undefined && { args })} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

function clientFor(response: SuccessResponse & { node: ViewNode }): BacklitClientContract {
  return {
    getManifest: vi.fn(),
    getView: vi.fn().mockResolvedValue(response),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
}

describe('useViewAddress', () => {
  test('returns undefined outside a view', () => {
    render(<Probe name="outside" />)

    expect(addressOf('outside')).toBeNull()
  })

  test('gives a host block the address of its view page', async () => {
    renderPage(clientFor(viewResponse(['42'], [{ kind: 'widget', title: 'in-view' }])), ['42'])

    await screen.findByTestId('in-view')
    expect(addressOf('in-view')).toEqual({ resource: 'orders', view: 'show', args: ['42'] })
  })

  test('gives an empty args list for a view without params', async () => {
    renderPage(clientFor(viewResponse(undefined, [{ kind: 'widget', title: 'in-view' }])))

    await screen.findByTestId('in-view')
    expect(addressOf('in-view')).toEqual({ resource: 'orders', view: 'show', args: [] })
  })

  test('adds the ID of the zone for a block inside a zone', async () => {
    // The zone belongs to another resource. The address stays the view's,
    // and the zone adds its ID ([[0208]]).
    const zone: ZoneNode = {
      kind: 'zone',
      id: 'totals_summary_42',
      name: 'summary',
      resource: 'totals',
      args: ['42'],
      slots: { content: [{ kind: 'widget', title: 'in-zone' }] },
    }
    renderPage(clientFor(viewResponse(['42'], [{ kind: 'widget', title: 'in-view' }, zone])), [
      '42',
    ])

    await screen.findByTestId('in-zone')
    expect(addressOf('in-view')).toEqual({ resource: 'orders', view: 'show', args: ['42'] })
    expect(addressOf('in-zone')).toEqual({
      resource: 'orders',
      view: 'show',
      args: ['42'],
      zone: 'totals_summary_42',
    })
  })
})

describe('ViewAddressScope', () => {
  test('applies the nearest scope, and adds no element', () => {
    const { container } = render(
      <ViewAddressScope resource="orders" view="list">
        <Probe name="page" />
        <ViewAddressScope resource="orders" view="edit" args={['42']}>
          <Probe name="drawer" />
        </ViewAddressScope>
      </ViewAddressScope>
    )

    expect(addressOf('page')).toEqual({ resource: 'orders', view: 'list', args: [] })
    expect(addressOf('drawer')).toEqual({ resource: 'orders', view: 'edit', args: ['42'] })
    expect(container.children).toHaveLength(2)
  })

  test('keeps the identity of the value while the address stays the same', () => {
    const seen: (ViewAddress | undefined)[] = []
    function Recorder(): ReactNode {
      seen.push(useViewAddress())
      return null
    }

    // The caller makes a new `args` list for each render.
    const { rerender } = render(
      <ViewAddressScope resource="orders" view="show" args={['42']}>
        <Recorder />
      </ViewAddressScope>
    )
    rerender(
      <ViewAddressScope resource="orders" view="show" args={['42']}>
        <Recorder />
      </ViewAddressScope>
    )
    rerender(
      <ViewAddressScope resource="orders" view="show" args={['43']}>
        <Recorder />
      </ViewAddressScope>
    )

    expect(seen).toHaveLength(3)
    expect(seen[1]).toBe(seen[0])
    expect(seen[2]).not.toBe(seen[0])
    expect(seen[2]).toEqual({ resource: 'orders', view: 'show', args: ['43'] })
  })
})
