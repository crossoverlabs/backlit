/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TabsNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** An issue report: three tabs, each with one callout. */
function tabsNode(extra: Partial<TabsNode> = {}): TabsNode {
  return {
    kind: 'tabs',
    slots: {
      tabs: [
        {
          name: 'overview',
          title: 'Overview',
          icon: 'insights',
          slots: { content: [{ kind: 'callout', text: 'The funnel.' }] },
        },
        {
          name: 'links',
          title: 'Links',
          count: 1204,
          slots: { content: [{ kind: 'callout', text: 'The top links.' }] },
        },
        {
          name: 'recipients',
          title: 'Recipients',
          count: 3,
          countTone: 'danger',
          countVariant: 'badge',
          slots: { content: [{ kind: 'callout', text: 'The bounced.' }] },
        },
      ],
    },
    ...extra,
  }
}

function renderNode(node: TabsNode) {
  const client: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        locale="en-US"
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('TabsBlock', () => {
  test('draws every tab header and only the first content', () => {
    renderNode(tabsNode())

    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(screen.getByText('The funnel.')).toBeInTheDocument()
    expect(screen.queryByText('The top links.')).not.toBeInTheDocument()
    expect(screen.queryByText('The bounced.')).not.toBeInTheDocument()
  })

  test('opens the initial tab when the node names one', () => {
    renderNode(tabsNode({ initial: 'links' }))

    expect(screen.getByText('The top links.')).toBeInTheDocument()
    expect(screen.queryByText('The funnel.')).not.toBeInTheDocument()
  })

  test('switches the content when a tab is clicked', () => {
    renderNode(tabsNode())

    fireEvent.click(screen.getByRole('tab', { name: /Recipients/ }))

    expect(screen.getByText('The bounced.')).toBeInTheDocument()
    expect(screen.queryByText('The funnel.')).not.toBeInTheDocument()
  })

  test('draws the icon, and the count as text or as a badge in its tone', () => {
    renderNode(tabsNode())

    expect(screen.getByRole('tab', { name: /Overview/ }).querySelector('svg')).not.toBeNull()

    const links = screen
      .getByRole('tab', { name: /Links/ })
      .querySelector('[data-slot="tab-count"]')!
    expect(links).toHaveTextContent('1,204')
    expect(links).toHaveClass('text-muted-foreground')

    const recipients = screen
      .getByRole('tab', { name: /Recipients/ })
      .querySelector('[data-slot="tab-count"]')!
    expect(recipients).toHaveTextContent('3')
    expect(recipients).toHaveAttribute('data-slot', 'tab-count')
    expect(recipients).toHaveClass('text-destructive-foreground')
  })
})
