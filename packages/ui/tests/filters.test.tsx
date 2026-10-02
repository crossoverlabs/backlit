/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Filter, FiltersNode, PanelNode, SectionNode, TableNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, BlockNode } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** The identity half every bar carries: the filter kind's keyword and flags. */
const identity = { keyword: 'f', definesResult: true, dependsOnResult: false }

/** A bar declaring every built-in kind, addressed to the root namespace. */
const everyKind: FiltersNode = {
  kind: 'filters',
  address: { kind: 'view', resource: 'orders', name: 'list' },
  ...identity,
  filters: [
    {
      kind: 'select',
      name: 'status',
      label: 'Status',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'archived', label: 'Archived' },
      ],
    },
    { kind: 'text', name: 'search', label: 'Search' },
    { kind: 'toggle', name: 'paid', label: 'Paid' },
    { kind: 'date-range', name: 'created', label: 'Created' },
    { kind: 'number-range', name: 'price', label: 'Price', min: 0, max: 1000, step: 10 },
    { kind: 'period', name: 'bucket', label: 'Bucket', units: ['week', 'month'] },
  ],
}

/** The select of `everyKind`, for a bar that declares it on its own. */
const statusFilter: Filter = {
  kind: 'select',
  name: 'status',
  label: 'Status',
  options: [
    { value: 'active', label: 'Active' },
    { value: 'archived', label: 'Archived' },
  ],
}

/** A bar declaring one filter, which draws inline rather than collapsing. */
const oneFilter: FiltersNode = {
  kind: 'filters',
  address: { kind: 'view', resource: 'orders', name: 'list' },
  ...identity,
  filters: [{ kind: 'text', name: 'search', label: 'Search' }],
}

/** The inline bar again, owned by a zone rather than the root. */
const oneZoneFilter: FiltersNode = { ...oneFilter, zone: 'queue' }

/**
 * A paged table in the same zone: its rendered control is what registers the
 * dependent state a filter write resets ([[0126]]).
 */
const pagedQueueTable: TableNode = {
  kind: 'table',
  fields: [],
  data: [],
  pagination: {
    address: { kind: 'view', resource: 'orders', name: 'list' },
    zone: 'queue',
    keyword: 'p',
    definesResult: false,
    dependsOnResult: true,
    param: 'page',
    perPage: 5,
  },
}

/** A bar with one many-cardinality select, which draws inline as a combobox. */
const manySelect: FiltersNode = {
  kind: 'filters',
  address: { kind: 'view', resource: 'orders', name: 'list' },
  ...identity,
  filters: [
    {
      kind: 'select',
      name: 'status',
      label: 'Status',
      cardinality: 'many',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'archived', label: 'Archived' },
      ],
    },
  ],
}

function renderNode(node: BlockNode | BlockNode[], adapter = testSearchParams()) {
  const client: BacklitClientContract = {
    getManifest: vi.fn(),
    getView: vi.fn(),
    getZone: vi.fn(),
    runAction: vi.fn(),
    getLookup: vi.fn(),
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const nodes = Array.isArray(node) ? node : [node]

  render(
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={adapter}
      >
        {nodes.map((entry, index) => (
          // The nodes of one render never move, and a block carries no id.
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <BacklitNode key={index} node={entry} />
        ))}
      </BacklitProvider>
    </QueryClientProvider>
  )

  return adapter
}

describe('FiltersBlock | one filter, inline', () => {
  test('names each control by its label rather than standing one above it', () => {
    renderNode(oneFilter)

    // The bar draws one line, so the label is the control's placeholder and its
    // accessible name. Nothing repeats it as visible text.
    const input = screen.getByLabelText('Search')
    expect(input).toHaveAttribute('placeholder', 'Search')
    expect(screen.queryByText('Search')).toBeNull()
  })

  test('names a lone select by its label rather than resting on "All"', () => {
    renderNode({ ...oneFilter, filters: [statusFilter] })

    // "All" says what the control holds and never what it filters, so a select
    // with no label above it would say nothing about the field.
    expect(screen.getByLabelText('Status')).toBeInTheDocument()
    expect(screen.queryByText('All')).toBeNull()
  })

  test('shows the URL value and writes the typed one on Enter', () => {
    const adapter = renderNode(oneFilter, testSearchParams({ f: { search: 'boots' } }))
    const input = screen.getByRole('textbox')

    expect((input as HTMLInputElement).value).toBe('boots')

    fireEvent.change(input, { target: { value: 'chairs' } })
    expect(adapter.read()).toEqual({ f: { search: 'boots' } })

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(adapter.read()).toEqual({ f: { search: 'chairs' } })
  })

  test('removes the keyword group when the text is cleared and committed', () => {
    const adapter = renderNode(oneFilter, testSearchParams({ f: { search: 'boots' } }))
    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: '' } })
    fireEvent.blur(input)

    expect(adapter.read()).toEqual({})
  })

  test('writes into the zone sub-object when the bar is a zone bar', () => {
    const adapter = renderNode(oneZoneFilter)
    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: 'boots' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(adapter.read()).toEqual({ f: { queue: { search: 'boots' } } })
  })

  test("a zone filter write removes that zone's dependent state", () => {
    // The paged table in the zone is what registers the dependent control;
    // the bar learns who to reset from the registry, never from a kind name.
    const adapter = renderNode(
      [oneZoneFilter, pagedQueueTable],
      testSearchParams({ p: { page: '3', queue: { page: '5' } }, s: { queue: { by: 'name' } } })
    )
    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: 'boots' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    // The zone's page resets, the view-scope page and the sort stay
    // ([[0126]]).
    expect(adapter.read()).toEqual({
      f: { queue: { search: 'boots' } },
      p: { page: '3' },
      s: { queue: { by: 'name' } },
    })
  })

  test('keeps what it does not own: view fields, other keywords, unknown keys', () => {
    const adapter = renderNode(
      oneZoneFilter,
      testSearchParams({ f: { status: 'active' }, utm_source: 'mail', p: { page: '2' } })
    )
    const input = screen.getByRole('textbox')

    fireEvent.change(input, { target: { value: 'boots' } })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(adapter.read()).toEqual({
      f: { status: 'active', queue: { search: 'boots' } },
      utm_source: 'mail',
      p: { page: '2' },
    })
  })
})

describe('FiltersBlock | many-cardinality select', () => {
  test('shows the URL set as chips', () => {
    renderNode(manySelect, testSearchParams({ f: { status: ['active', 'archived'] } }))

    expect(screen.getByText('Active')).toBeTruthy()
    expect(screen.getByText('Archived')).toBeTruthy()
  })

  test('writes the full set on a pick, and removes the key with the last chip', async () => {
    const adapter = renderNode(manySelect, testSearchParams({ f: { status: ['active'] } }))

    // The open key is what opens the popup; a bare click opens nothing in
    // jsdom.
    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'Archived' }))
    expect(adapter.read()).toEqual({ f: { status: ['active', 'archived'] } })

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'Archived' }))
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('option', { name: 'Active' }))
    expect(adapter.read()).toEqual({})
  })
})

describe('FiltersBlock | several filters, popup', () => {
  test('counts the filters the URL holds values for', () => {
    renderNode(everyKind, testSearchParams({ f: { status: 'active', search: 'boots' } }))

    expect(screen.getByRole('button', { name: /filters \(2\)/i })).toBeTruthy()
  })

  test('opens pre-filled with the active filters', async () => {
    renderNode(everyKind, testSearchParams({ f: { status: 'active' } }))

    fireEvent.click(screen.getByRole('button', { name: /filters/i }))

    expect(await screen.findByText('Status')).toBeTruthy()
    expect(screen.queryByText('No filters applied.')).toBeNull()
  })

  test('opens empty when the URL holds nothing, offering every filter', async () => {
    renderNode(everyKind)

    fireEvent.click(screen.getByRole('button', { name: /filters/i }))
    expect(await screen.findByText('No filters applied.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /add filter/i }))

    for (const label of ['Status', 'Search', 'Paid', 'Created', 'Bucket']) {
      expect(await screen.findByRole('menuitem', { name: label })).toBeTruthy()
    }
  })

  test('writes nothing until Apply, then writes the draft whole', async () => {
    const adapter = renderNode(everyKind)

    fireEvent.click(screen.getByRole('button', { name: /filters/i }))
    fireEvent.click(await screen.findByRole('button', { name: /add filter/i }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Search' }))

    const input = await screen.findByRole('textbox')
    fireEvent.change(input, { target: { value: 'boots' } })
    expect(adapter.read()).toEqual({})

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(adapter.read()).toEqual({ f: { search: 'boots' } })
  })

  test('a toggle position becomes a written value', async () => {
    const adapter = renderNode(everyKind)

    fireEvent.click(screen.getByRole('button', { name: /filters/i }))
    fireEvent.click(await screen.findByRole('button', { name: /add filter/i }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Paid' }))

    fireEvent.click(await screen.findByRole('tab', { name: 'Yes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(adapter.read()).toEqual({ f: { paid: 'true' } })
  })

  test('writes a number range from its inputs, an end at a bound left open', async () => {
    const adapter = renderNode(everyKind)

    fireEvent.click(screen.getByRole('button', { name: /filters/i }))
    fireEvent.click(await screen.findByRole('button', { name: /add filter/i }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Price' }))

    // The thumbs stay hidden until Base UI has measured the track, which
    // jsdom never does, so the query includes hidden elements.
    expect(await screen.findAllByRole('slider', { hidden: true })).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Price from'), { target: { value: '100' } })
    fireEvent.change(screen.getByLabelText('Price to'), { target: { value: '5000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(adapter.read()).toEqual({ f: { price: '100..' } })
  })

  test('removing an active filter and applying clears its key', async () => {
    const adapter = renderNode(everyKind, testSearchParams({ f: { search: 'boots' } }))

    fireEvent.click(screen.getByRole('button', { name: /filters/i }))
    fireEvent.click(await screen.findByRole('button', { name: 'Remove Search' }))
    expect(await screen.findByText('No filters applied.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(adapter.read()).toEqual({})
  })
})

describe('Panel and section filters slot', () => {
  test('a panel draws the bar it carries', () => {
    const node: PanelNode = {
      kind: 'panel',
      title: 'Orders',
      slots: { content: [], filters: everyKind },
    }

    renderNode(node)

    expect(screen.getByText('Orders')).toBeTruthy()
    expect(screen.getByRole('button', { name: /filters/i })).toBeTruthy()
  })

  test('a section draws the bar it carries', () => {
    const node: SectionNode = {
      kind: 'section',
      title: 'Last 30 days',
      slots: { content: [], filters: oneFilter },
    }

    renderNode(node)

    expect(screen.getByText('Last 30 days')).toBeTruthy()
    // One filter draws on one line, so its label names the control rather than
    // taking a row of its own.
    expect(screen.getByLabelText('Search')).toBeTruthy()
  })

  test('a panel without a bar draws none', () => {
    const node: PanelNode = { kind: 'panel', slots: { content: [] } }

    renderNode(node)

    expect(screen.queryByRole('button', { name: /filters/i })).toBeNull()
  })
})
