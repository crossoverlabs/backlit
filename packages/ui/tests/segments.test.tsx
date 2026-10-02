/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { SegmentsNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A status row at the root scope, with no counts and no label overrides. */
const statusRow: SegmentsNode = {
  kind: 'segments',
  address: { kind: 'view', resource: 'issues', name: 'list' },
  keyword: 'f',
  definesResult: true,
  dependsOnResult: false,
  filter: {
    kind: 'select',
    name: 'status',
    label: 'Status',
    options: [
      { value: 'draft', label: 'Draft' },
      { value: 'scheduled', label: 'Scheduled' },
      { value: 'sent', label: 'Sent' },
    ],
  },
}

function renderNode(node: SegmentsNode, adapter = testSearchParams()) {
  const client: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={adapter}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )

  return adapter
}

/**
 * The current segment of the row, by its visible text. A segment reports that
 * it is the current one of the set with `aria-current`, not that it is pressed:
 * a toggle button is on or off, a segment is one of several ([[0168]]).
 */
function pressed(): string[] {
  return screen
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-current') === 'true')
    .map((button) => button.textContent)
}

describe('SegmentsBlock', () => {
  test('draws All first, then the options in declared order, with All pressed for no value', () => {
    renderNode(statusRow)

    const labels = screen.getAllByRole('button').map((button) => button.textContent)
    expect(labels).toEqual(['All', 'Draft', 'Scheduled', 'Sent'])
    expect(pressed()).toEqual(['All'])
  })

  test('presses the segment the URL holds under the keyword', () => {
    renderNode(statusRow, testSearchParams({ f: { status: 'scheduled' } }))

    expect(pressed()).toEqual(['Scheduled'])
  })

  test('writes the pressed value under the keyword, and removes it for All', () => {
    const adapter = renderNode(statusRow)

    fireEvent.click(screen.getByRole('button', { name: 'Draft' }))
    expect(adapter.read()).toEqual({ f: { status: 'draft' } })

    fireEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(adapter.read()).toEqual({})
  })

  test('writes into the zone sub-object when the node is a zone node', () => {
    const adapter = renderNode({ ...statusRow, zone: 'issues' })

    fireEvent.click(screen.getByRole('button', { name: 'Sent' }))
    expect(adapter.read()).toEqual({ f: { issues: { status: 'sent' } } })
  })

  test('draws the counts, sums them for All, and takes the labels the node gives', () => {
    renderNode({
      ...statusRow,
      counts: { draft: 90, scheduled: 10 },
      labels: { all: 'All issues', draft: 'Drafts' },
    })

    const labels = screen.getAllByRole('button').map((button) => button.textContent)
    expect(labels).toEqual(['All issues100', 'Drafts90', 'Scheduled10', 'Sent'])
  })

  test('takes the All count the node names over the sum', () => {
    renderNode({ ...statusRow, counts: { all: 250, draft: 90 } })

    expect(screen.getByRole('button', { name: 'All, 250' })).toBeInTheDocument()
  })

  test('draws a count of zero rather than no count at all', () => {
    renderNode({ ...statusRow, counts: { draft: 0, scheduled: 0, sent: 0 } })

    // A segment with no number reads as though the number were unknown. Zero
    // is an answer, so it is drawn.
    const labels = screen.getAllByRole('button').map((button) => button.textContent)
    expect(labels).toEqual(['All0', 'Draft0', 'Scheduled0', 'Sent0'])
  })

  test('colours a count by the tone the node gives it', () => {
    renderNode({
      ...statusRow,
      counts: { draft: 2, scheduled: 1, sent: 7 },
      tones: { draft: 'warning', sent: 'success' },
    })

    const badges = [...document.querySelectorAll('[data-slot="segment-count"]')]
    const variants = badges.map((badge) => badge.className.match(/cn-badge-variant-(\w+)/)?.[1])

    // The All count and an untoned one stay secondary, so a count reads the
    // way its value reads in the table below.
    expect(variants).toEqual(['secondary', 'warning', 'secondary', 'success'])
  })
})
