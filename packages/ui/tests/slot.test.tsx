import type { Blocks, ZoneNode } from '@usebacklit/protocol'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Slot, useCurrentZone, type BlockProps, type CurrentZone } from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { elementBySlot, elementsByZone } from './helpers/slots.ts'

test('a note block uses the registered note component', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Slot nodes={[{ kind: 'note', title: 'Totals' }]} />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()
})

test('a slot renders "First", "Second" and "Third" in their order', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(
    <Slot
      nodes={[
        { kind: 'note', title: 'First' },
        { kind: 'note', title: 'Second' },
        { kind: 'note', title: 'Third' },
      ]}
    />,
    { wrapper: Provider }
  )

  const headings = page.getByRole('heading')
  await expect.element(headings.nth(0)).toHaveTextContent('First')
  await expect.element(headings.nth(1)).toHaveTextContent('Second')
  await expect.element(headings.nth(2)).toHaveTextContent('Third')
})

test('a zone sets data-zone to "invoices.totals" and data-zone-id to its client instance id', async () => {
  const reportedZones: (CurrentZone | null)[] = []
  function ZoneReader({ node }: BlockProps<Blocks['note']>) {
    reportedZones.push(useCurrentZone())
    return <h2>{node.title}</h2>
  }
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ZoneReader },
  })
  const totalsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Totals' }] },
  }
  await render(<Slot nodes={[totalsZone]} />, { wrapper: Provider })

  const zoneElement = elementBySlot('zone')
  const zoneId = zoneElement.getAttribute('data-zone-id')
  const reportedZone = reportedZones.at(-1)
  await expect
    .element(page.elementLocator(zoneElement))
    .toHaveAttribute('data-zone', 'invoices.totals')
  expect(zoneId).toBeTruthy()
  expect(reportedZone).toEqual({
    id: zoneId,
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
  })
})

test('two identical zones in a slot get distinct data-zone-id values', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const totalsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Totals' }] },
  }
  await render(<Slot nodes={[totalsZone, totalsZone]} />, { wrapper: Provider })

  const mountedZones = elementsByZone('invoices.totals')
  expect(mountedZones).toHaveLength(2)
  const firstId = mountedZones[0]?.getAttribute('data-zone-id')
  const secondId = mountedZones[1]?.getAttribute('data-zone-id')
  expect(firstId).toBeTruthy()
  expect(secondId).toBeTruthy()
  expect(firstId).not.toBe(secondId)
})

test('useCurrentZone returns null outside any zone and the nearest enclosing zone inside nested zones', async () => {
  const seenZones = new Map<string, CurrentZone | null>()
  function ZoneReader({ node }: BlockProps<Blocks['note']>) {
    seenZones.set(node.title, useCurrentZone())
    return <h2>{node.title}</h2>
  }
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ZoneReader },
  })
  const outerZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
    slots: {
      content: [
        { kind: 'note', title: 'Outer' },
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'activity', args: ['42'] },
          slots: { content: [{ kind: 'note', title: 'Inner' }] },
        },
      ],
    },
  }
  await render(<Slot nodes={[{ kind: 'note', title: 'Outside' }, outerZone]} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByRole('heading', { name: 'Inner' })).toBeVisible()

  const outerZoneId = elementsByZone('invoices.payments')[0]?.getAttribute('data-zone-id')
  const innerZoneId = elementsByZone('invoices.activity')[0]?.getAttribute('data-zone-id')
  expect(outerZoneId).toBeTruthy()
  expect(innerZoneId).toBeTruthy()
  expect(outerZoneId).not.toBe(innerZoneId)
  expect(seenZones.get('Outside')).toBeNull()
  expect(seenZones.get('Outer')).toEqual({
    id: outerZoneId,
    address: { resource: 'invoices', zone: 'payments', args: ['42'] },
  })
  expect(seenZones.get('Inner')).toEqual({
    id: innerZoneId,
    address: { resource: 'invoices', zone: 'activity', args: ['42'] },
  })
})

test('a zone renders the blocks in its slot', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const totalsZone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Totals' }] },
  }
  await render(<Slot nodes={[totalsZone]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('a row block renders the note in its content slot', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: {
      note: ({ node }) => <h2>{node.title}</h2>,
      row: ({ node }) => (
        <div role="group" aria-label="Row" className="flex">
          <Slot nodes={node.slots.content} />
        </div>
      ),
    },
  })
  await render(
    <Slot nodes={[{ kind: 'row', slots: { content: [{ kind: 'note', title: 'Totals' }] } }]} />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByRole('group', { name: 'Row' }).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('an unregistered chart renders nothing without a block fallback', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: {
      row: ({ node }) => (
        <div role="group" aria-label="Row" className="flex">
          <Slot nodes={node.slots.content} />
        </div>
      ),
    },
  })
  const unregisteredChart = { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
  await render(<Slot nodes={[{ kind: 'row', slots: { content: [unregisteredChart] } }]} />, {
    wrapper: Provider,
  })

  await expect.element(page.getByRole('group', { name: 'Row' })).toBeEmptyDOMElement()
})

test('an unregistered chart passes its node to the fallback block', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { fallback: ({ node }: BlockProps) => <p>Unknown block: {node.kind}</p> },
  })
  const unregisteredChart = { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
  await render(<Slot nodes={[unregisteredChart]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: chart', { exact: true })).toBeVisible()
})

test.each([
  {
    fallback: 'no fallback block',
    blocks: { note: ({ node }: BlockProps<Blocks['note']>) => <h2>{node.title}</h2> },
  },
  {
    fallback: 'a fallback block',
    blocks: {
      note: ({ node }: BlockProps<Blocks['note']>) => <h2>{node.title}</h2>,
      fallback: ({ node }: BlockProps) => <p>Unknown block: {node.kind}</p>,
    },
  },
])(
  'a block of the kind "chart" with no component and $fallback reports a defect that names "chart"',
  async ({ blocks }) => {
    const { Provider, defects } = createBacklitTestProvider({ blocks })
    const unregisteredChart = { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
    await render(<Slot nodes={[{ kind: 'note', title: 'Totals' }, unregisteredChart]} />, {
      wrapper: Provider,
    })
    await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

    await expect.poll(() => defects).toEqual([{ message: 'no component for block kind "chart".' }])
  }
)

test.each(['constructor', 'booleanSummary', 'fallback'])(
  'a block named "%s" uses the fallback and reports a missing component',
  async (kind) => {
    const { Provider, defects } = createBacklitTestProvider({
      blocks: { fallback: ({ node }: BlockProps) => <p>Unknown block: {node.kind}</p> },
    })
    const reservedBlock = { kind, title: 'Revenue' } as unknown as Blocks['note']
    await render(<Slot nodes={[reservedBlock]} />, { wrapper: Provider })

    await expect.element(page.getByText(`Unknown block: ${kind}`, { exact: true })).toBeVisible()
    await expect
      .poll(() => defects)
      .toEqual([{ message: `no component for block kind "${kind}".` }])
  }
)

test('a registered block reports no defect', async () => {
  const { Provider, defects } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Slot nodes={[{ kind: 'note', title: 'Totals' }]} />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

  expect(defects).toEqual([])
})
