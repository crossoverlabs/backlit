import type { Blocks, EmbedNode } from '@usebacklit/protocol'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  builtinBlocks,
  Slot,
  useCurrentZone,
  type BlockProps,
  type CurrentZone,
} from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { elementBySlot, elementsBySlot, elementsByZone } from './helpers/slots.ts'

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

test('a zone sets data-zone to "invoices.totals" and data-zone-id to its embed id', async () => {
  const reportedZones: (CurrentZone | null)[] = []
  function ZoneReader({ node }: BlockProps<Blocks['note']>) {
    reportedZones.push(useCurrentZone())
    return <h2>{node.title}</h2>
  }
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ZoneReader },
  })
  const totalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  await render(<Slot nodes={[totalsEmbed]} />, { wrapper: Provider })

  const zoneElement = elementBySlot('zone')
  const reportedZone = reportedZones.at(-1)
  await expect
    .element(page.elementLocator(zoneElement))
    .toHaveAttribute('data-zone', 'invoices.totals')
  await expect.element(page.elementLocator(zoneElement)).toHaveAttribute('data-zone-id', 'totals')
  expect(reportedZone).toEqual({
    id: 'totals',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
  })
})

test('two embeds of the same zone with distinct ids in a slot get distinct data-zone-id values', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const firstTotalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-left',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const secondTotalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-right',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  await render(<Slot nodes={[firstTotalsEmbed, secondTotalsEmbed]} />, { wrapper: Provider })

  const mountedZones = elementsByZone('invoices.totals')
  expect(mountedZones).toHaveLength(2)
  const firstId = mountedZones[0]?.getAttribute('data-zone-id')
  const secondId = mountedZones[1]?.getAttribute('data-zone-id')
  expect(firstId).toBeTruthy()
  expect(secondId).toBeTruthy()
  expect(firstId).not.toBe(secondId)
})

test('reordering two embeds in a slot keeps each mounted zone element and data-zone-id with its embed id', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const leftEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-left',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Left totals' }] },
    },
  }
  const rightEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-right',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Right totals' }] },
    },
  }
  const { rerender } = await render(<Slot nodes={[leftEmbed, rightEmbed]} />, { wrapper: Provider })
  const zonesBefore = elementsByZone('invoices.totals')
  expect(zonesBefore).toHaveLength(2)
  const [leftElementBefore, rightElementBefore] = zonesBefore
  const leftZoneIdBefore = leftElementBefore?.getAttribute('data-zone-id')
  const rightZoneIdBefore = rightElementBefore?.getAttribute('data-zone-id')
  expect(leftZoneIdBefore).toBeTruthy()
  expect(rightZoneIdBefore).toBeTruthy()
  expect(leftZoneIdBefore).not.toBe(rightZoneIdBefore)

  await rerender(<Slot nodes={[rightEmbed, leftEmbed]} />)

  const zonesAfter = elementsByZone('invoices.totals')
  expect(zonesAfter).toHaveLength(2)
  const [firstElementAfter, secondElementAfter] = zonesAfter
  expect(firstElementAfter).toBe(rightElementBefore)
  expect(secondElementAfter).toBe(leftElementBefore)
  expect(firstElementAfter?.getAttribute('data-zone-id')).toBe(rightZoneIdBefore)
  expect(secondElementAfter?.getAttribute('data-zone-id')).toBe(leftZoneIdBefore)
})

test('changing an embed id in a slot mounts a new zone element with a new data-zone-id', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const initialEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-a',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const replacementEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-b',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const { rerender } = await render(<Slot nodes={[initialEmbed]} />, { wrapper: Provider })
  const zoneElementBefore = elementBySlot('zone')
  const zoneIdBefore = zoneElementBefore.getAttribute('data-zone-id')
  expect(zoneIdBefore).toBeTruthy()

  await rerender(<Slot nodes={[replacementEmbed]} />)

  const zoneElementAfter = elementBySlot('zone')
  const zoneIdAfter = zoneElementAfter.getAttribute('data-zone-id')
  expect(zoneElementAfter).not.toBe(zoneElementBefore)
  expect(zoneIdAfter).toBeTruthy()
  expect(zoneIdAfter).not.toBe(zoneIdBefore)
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
  const outerEmbed: EmbedNode = {
    kind: 'embed',
    id: 'payments',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['42'] },
      slots: {
        content: [
          { kind: 'note', title: 'Outer' },
          {
            kind: 'embed',
            id: 'activity',
            zone: {
              kind: 'zone',
              address: { resource: 'invoices', zone: 'activity', args: ['42'] },
              slots: { content: [{ kind: 'note', title: 'Inner' }] },
            },
          },
        ],
      },
    },
  }
  await render(<Slot nodes={[{ kind: 'note', title: 'Outside' }, outerEmbed]} />, {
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
  const totalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  await render(<Slot nodes={[totalsEmbed]} />, { wrapper: Provider })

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

test('an embed block reports no defect when rendered with the default block registry', async () => {
  const { Provider, defects } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const totalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  await render(<Slot nodes={[totalsEmbed]} />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

  expect(defects).toEqual([])
})

test('BacklitProvider lets an app override the built-in embed block through blocks', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: {
      embed: ({ node }) => (
        <section aria-label={`Custom embed ${node.id}`}>
          Custom embed: {node.zone.address.resource}.{node.zone.address.zone}
        </section>
      ),
    },
  })
  const totalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-left',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'callout', title: 'Paid' }] },
    },
  }

  await render(<Slot nodes={[totalsEmbed]} />, { wrapper: Provider })

  await expect
    .element(page.getByText('Custom embed: invoices.totals', { exact: true }))
    .toBeVisible()
  // beacon-allow ui-design-tests: a zone has no ARIA role by default, so `data-slot` verifies the built-in Zone did not render
  expect(elementsBySlot('zone')).toEqual([])
})

test('an app overriding embed can delegate to builtinBlocks.embed', async () => {
  const BuiltinEmbed = builtinBlocks.embed
  function WrappedEmbed(props: BlockProps<EmbedNode>) {
    return (
      <section aria-label={`Embed ${props.node.id}`}>
        <BuiltinEmbed {...props} />
      </section>
    )
  }
  const { Provider } = createBacklitTestProvider({
    blocks: {
      note: ({ node }) => <h2>{node.title}</h2>,
      embed: WrappedEmbed,
    },
  })
  const totalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-left',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }

  await render(<Slot nodes={[totalsEmbed]} />, { wrapper: Provider })

  await expect
    .element(
      page
        .getByRole('region', { name: 'Embed totals-left' })
        .getByRole('heading', { name: 'Totals' })
    )
    .toBeVisible()
  await expect
    .element(page.elementLocator(elementBySlot('zone')))
    .toHaveAttribute('data-zone', 'invoices.totals')
})

test('changing node.id on builtinBlocks.embed mounts a new zone element with a new data-zone-id', async () => {
  const BuiltinEmbed = builtinBlocks.embed
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const initialEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-a',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const replacementEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-b',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const { rerender } = await render(<BuiltinEmbed node={initialEmbed} />, { wrapper: Provider })
  const zoneElementBefore = elementBySlot('zone')
  const zoneIdBefore = zoneElementBefore.getAttribute('data-zone-id')
  expect(zoneIdBefore).toBeTruthy()

  await rerender(<BuiltinEmbed node={replacementEmbed} />)

  const zoneElementAfter = elementBySlot('zone')
  const zoneIdAfter = zoneElementAfter.getAttribute('data-zone-id')
  expect(zoneElementAfter).not.toBe(zoneElementBefore)
  expect(zoneIdAfter).toBeTruthy()
  expect(zoneIdAfter).not.toBe(zoneIdBefore)
})

test('inserting a block before an embed in a slot keeps the mounted zone element and data-zone-id', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const totalsEmbed: EmbedNode = {
    kind: 'embed',
    id: 'totals-left',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const { rerender } = await render(<Slot nodes={[totalsEmbed]} />, { wrapper: Provider })
  const zoneElementBefore = elementBySlot('zone')
  const zoneIdBefore = zoneElementBefore.getAttribute('data-zone-id')
  expect(zoneIdBefore).toBeTruthy()

  await rerender(<Slot nodes={[{ kind: 'note', title: 'Banner' }, totalsEmbed]} />)

  await expect.element(page.getByRole('heading', { name: 'Banner' })).toBeVisible()
  const zoneElementAfter = elementBySlot('zone')
  expect(zoneElementAfter).toBe(zoneElementBefore)
  expect(zoneElementAfter.getAttribute('data-zone-id')).toBe(zoneIdBefore)
})

test('reordering two non-embed blocks with string ids in a slot keeps each mounted element with its id', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const firstNote: Blocks['note'] = { kind: 'note', id: 'note-first', title: 'Alpha' }
  const secondNote: Blocks['note'] = { kind: 'note', id: 'note-second', title: 'Beta' }
  const { rerender } = await render(<Slot nodes={[firstNote, secondNote]} />, { wrapper: Provider })
  const alphaHeadingBefore = page.getByRole('heading', { name: 'Alpha' }).element()
  const betaHeadingBefore = page.getByRole('heading', { name: 'Beta' }).element()

  await rerender(<Slot nodes={[secondNote, firstNote]} />)

  const headingsAfter = page.getByRole('heading')
  await expect.element(headingsAfter.nth(0)).toHaveTextContent('Beta')
  await expect.element(headingsAfter.nth(1)).toHaveTextContent('Alpha')
  expect(headingsAfter.nth(0).element()).toBe(betaHeadingBefore)
  expect(headingsAfter.nth(1).element()).toBe(alphaHeadingBefore)
})

test('reordering an embed with id "0" past a keyless block at index 0 keeps the embed zone mounted and both blocks visible', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const zeroIdEmbed: EmbedNode = {
    kind: 'embed',
    id: '0',
    zone: {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [{ kind: 'note', title: 'Totals' }] },
    },
  }
  const keylessNote: Blocks['note'] = { kind: 'note', title: 'Summary' }
  const { rerender } = await render(<Slot nodes={[keylessNote, zeroIdEmbed]} />, {
    wrapper: Provider,
  })
  const zoneElementBefore = elementBySlot('zone')
  const zoneIdBefore = zoneElementBefore.getAttribute('data-zone-id')
  expect(zoneIdBefore).toBeTruthy()

  await rerender(<Slot nodes={[zeroIdEmbed, keylessNote]} />)

  await expect.element(page.getByRole('heading', { name: 'Summary' })).toBeVisible()
  const zoneElementAfter = elementBySlot('zone')
  expect(zoneElementAfter).toBe(zoneElementBefore)
  expect(zoneElementAfter.getAttribute('data-zone-id')).toBe(zoneIdBefore)
})

test('a block with an empty string id falls back to index keying and remounts when its index changes', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const emptyIdNote: Blocks['note'] = { kind: 'note', id: '', title: 'Alpha' }
  const keyedNote: Blocks['note'] = { kind: 'note', id: 'note-second', title: 'Beta' }
  const { rerender } = await render(<Slot nodes={[emptyIdNote, keyedNote]} />, {
    wrapper: Provider,
  })
  const alphaHeadingBefore = page.getByRole('heading', { name: 'Alpha' }).element()
  const betaHeadingBefore = page.getByRole('heading', { name: 'Beta' }).element()

  await rerender(<Slot nodes={[keyedNote, emptyIdNote]} />)

  const headingsAfter = page.getByRole('heading')
  await expect.element(headingsAfter.nth(0)).toHaveTextContent('Beta')
  await expect.element(headingsAfter.nth(1)).toHaveTextContent('Alpha')
  expect(headingsAfter.nth(0).element()).toBe(betaHeadingBefore)
  expect(headingsAfter.nth(1).element()).not.toBe(alphaHeadingBefore)
})

test('a block with a non-string id falls back to index keying and remounts when its index changes', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const numericIdNote = { kind: 'note', id: 1, title: 'Alpha' } as unknown as Blocks['note']
  const keyedNote: Blocks['note'] = { kind: 'note', id: 'note-second', title: 'Beta' }
  const { rerender } = await render(<Slot nodes={[numericIdNote, keyedNote]} />, {
    wrapper: Provider,
  })
  const alphaHeadingBefore = page.getByRole('heading', { name: 'Alpha' }).element()
  const betaHeadingBefore = page.getByRole('heading', { name: 'Beta' }).element()

  await rerender(<Slot nodes={[keyedNote, numericIdNote]} />)

  const headingsAfter = page.getByRole('heading')
  await expect.element(headingsAfter.nth(0)).toHaveTextContent('Beta')
  await expect.element(headingsAfter.nth(1)).toHaveTextContent('Alpha')
  expect(headingsAfter.nth(0).element()).toBe(betaHeadingBefore)
  expect(headingsAfter.nth(1).element()).not.toBe(alphaHeadingBefore)
})
