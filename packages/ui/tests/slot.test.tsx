import type { Blocks, ZoneNode } from '@usebacklit/protocol'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Slot, type BlockProps } from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { elementBySlot } from './helpers/slots.ts'

test('a note block uses the registered note component', async () => {
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Slot nodes={[{ kind: 'note', title: 'Totals' }]} />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()
})

test('a slot renders "First", "Second" and "Third" in their order', async () => {
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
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

test('a zone sets data-zone-id to "invoices.totals:42"', async () => {
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const totalsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.totals:42',
    address: { resource: 'invoices', zone: 'totals', args: ['42'] },
    slots: { content: [{ kind: 'note', title: 'Totals' }] },
  }
  await render(<Slot nodes={[totalsZone]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')))
    .toHaveAttribute('data-zone-id', 'invoices.totals:42')
})

test('a zone renders the blocks in its slot', async () => {
  const { Provider } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  const totalsZone: ZoneNode = {
    kind: 'zone',
    id: 'invoices.totals:42',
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
    components: {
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
    components: {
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
    components: { fallbackBlock: ({ node }: BlockProps) => <p>Unknown block: {node.kind}</p> },
  })
  const unregisteredChart = { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
  await render(<Slot nodes={[unregisteredChart]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: chart', { exact: true })).toBeVisible()
})

test.each([
  {
    fallback: 'no fallback block',
    components: { note: ({ node }: BlockProps<Blocks['note']>) => <h2>{node.title}</h2> },
  },
  {
    fallback: 'a fallback block',
    components: {
      note: ({ node }: BlockProps<Blocks['note']>) => <h2>{node.title}</h2>,
      fallbackBlock: ({ node }: BlockProps) => <p>Unknown block: {node.kind}</p>,
    },
  },
])(
  'a block of the kind "chart" with no component and $fallback reports a defect that names "chart"',
  async ({ components }) => {
    const { Provider, defects } = createBacklitTestProvider({ components })
    const unregisteredChart = { kind: 'chart', title: 'Revenue' } as unknown as Blocks['note']
    await render(<Slot nodes={[{ kind: 'note', title: 'Totals' }, unregisteredChart]} />, {
      wrapper: Provider,
    })
    await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

    await expect.poll(() => defects).toEqual([{ message: 'no component for block kind "chart".' }])
  }
)

test('a block named "constructor" uses the fallback and reports a missing component', async () => {
  const { Provider, defects } = createBacklitTestProvider({
    components: { fallbackBlock: ({ node }: BlockProps) => <p>Unknown block: {node.kind}</p> },
  })
  const constructorBlock = { kind: 'constructor', title: 'Revenue' } as unknown as Blocks['note']
  await render(<Slot nodes={[constructorBlock]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: constructor', { exact: true })).toBeVisible()
  await expect
    .poll(() => defects)
    .toEqual([{ message: 'no component for block kind "constructor".' }])
})

test('a registered block reports no defect', async () => {
  const { Provider, defects } = createBacklitTestProvider({
    components: { note: ({ node }) => <h2>{node.title}</h2> },
  })
  await render(<Slot nodes={[{ kind: 'note', title: 'Totals' }]} />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

  expect(defects).toEqual([])
})
