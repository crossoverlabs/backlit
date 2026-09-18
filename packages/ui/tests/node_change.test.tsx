/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReactNode } from 'react'
import type { Block, TabsNode, ZoneNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { useZoneRefresh } from '../src/hooks.ts'
import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/*
 * A block instance is kept when a new response puts a block of the same kind
 * at its position ([[0187]]). These tests hand one instance a new node and
 * check that its state follows the node while the person's work stays.
 */

function callout(text: string): Block {
  return { kind: 'callout', text }
}

function tabsNode(names: string[], initial?: string): TabsNode {
  return {
    kind: 'tabs',
    ...(initial !== undefined && { initial }),
    slots: {
      tabs: names.map((name) => ({
        name,
        title: name,
        slots: { content: [callout(`Content of ${name}`)] },
      })),
    },
  }
}

function zoneNode(name: string, text: string): ZoneNode {
  return {
    kind: 'zone',
    name,
    resource: 'orders',
    view: 'overview',
    slots: { content: [callout(text)] },
  }
}

function renderNode(node: Block | ZoneNode, client: Partial<BacklitClientContract> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const fullClient: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
    ...client,
  }

  function Harness({ current }: { current: Block | ZoneNode }): ReactNode {
    const refresh = useZoneRefresh()
    return (
      <>
        <button type="button" onClick={() => void refresh('orders', 'overview', 'revenue')}>
          refresh
        </button>
        <BacklitNode node={current} />
      </>
    )
  }

  const tree = (current: Block | ZoneNode) => (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={fullClient}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <Harness current={current} />
      </BacklitProvider>
    </QueryClientProvider>
  )
  const { rerender } = render(tree(node))

  return { client: fullClient, replace: (next: Block | ZoneNode) => rerender(tree(next)) }
}

describe('TabsBlock | a new node', () => {
  test('keeps the tab the person chose when the new tab set has it', () => {
    const { replace } = renderNode(tabsNode(['overview', 'links', 'recipients']))
    fireEvent.click(screen.getByRole('tab', { name: 'recipients' }))
    expect(screen.getByText('Content of recipients')).toBeInTheDocument()

    replace(tabsNode(['overview', 'recipients'], 'overview'))

    expect(screen.getByText('Content of recipients')).toBeInTheDocument()
    expect(screen.queryByText('Content of overview')).not.toBeInTheDocument()
  })

  test('takes the initial tab of the new node when the chosen tab is gone', () => {
    const { replace } = renderNode(tabsNode(['overview', 'links', 'recipients']))
    fireEvent.click(screen.getByRole('tab', { name: 'recipients' }))

    replace(tabsNode(['overview', 'links'], 'links'))

    expect(screen.getByText('Content of links')).toBeInTheDocument()
    expect(screen.queryByText('Content of recipients')).not.toBeInTheDocument()
  })
})

describe('ZoneBlock | a new node', () => {
  test('draws a different zone at its position from the node, with no request', async () => {
    const { client, replace } = renderNode(zoneNode('summary', 'The summary'))
    await screen.findByText('The summary')

    replace(zoneNode('table', 'The table'))

    expect(screen.getByText('The table')).toBeInTheDocument()
    expect(screen.queryByText('The summary')).not.toBeInTheDocument()
    expect(client.getZone).not.toHaveBeenCalled()
  })

  test('does not overwrite a newer refresh with the node it already wrote', async () => {
    const node = zoneNode('revenue', 'From the view')
    const { client, replace } = renderNode(node, {
      getZone: vi.fn().mockResolvedValue({
        kind: 'success',
        status: 200,
        node: zoneNode('revenue', 'Refreshed'),
      }),
    })
    await screen.findByText('From the view')

    fireEvent.click(screen.getByRole('button', { name: 'refresh' }))
    await waitFor(() => expect(screen.getByText('Refreshed')).toBeInTheDocument())

    // A render for another reason hands the instance the same node object.
    replace(node)

    expect(screen.getByText('Refreshed')).toBeInTheDocument()
    expect(client.getZone).toHaveBeenCalledOnce()
  })
})
