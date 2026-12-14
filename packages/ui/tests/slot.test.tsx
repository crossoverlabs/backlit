import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Slot } from '../src/main.ts'
import {
  chartBlock,
  KindFallback,
  NoteBlock,
  noteBlock,
  providerWithBlocks,
  RowBlock,
  rowBlock,
  totalsZone,
} from './helpers/blocks.tsx'
import { elementBySlot } from './helpers/slots.ts'

test('a note block renders through the note component of the registry', async () => {
  const { Provider } = providerWithBlocks({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('Totals')]} />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()
})

test('a slot renders "First", "Second" and "Third" in their order', async () => {
  const { Provider } = providerWithBlocks({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('First'), noteBlock('Second'), noteBlock('Third')]} />, {
    wrapper: Provider,
  })

  const headings = page.getByRole('heading')
  await expect.element(headings.nth(0)).toHaveTextContent('First')
  await expect.element(headings.nth(1)).toHaveTextContent('Second')
  await expect.element(headings.nth(2)).toHaveTextContent('Third')
})

test('a zone carries its ID "invoices.totals:42"', async () => {
  const { Provider } = providerWithBlocks({ note: NoteBlock })
  await render(<Slot nodes={[totalsZone([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')))
    .toHaveAttribute('data-zone-id', 'invoices.totals:42')
})

test('a zone renders the blocks of its slot inside it', async () => {
  const { Provider } = providerWithBlocks({ note: NoteBlock })
  await render(<Slot nodes={[totalsZone([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('the two notes of a zone in a flex row lay out side by side in the row', async () => {
  const { Provider } = providerWithBlocks({ note: NoteBlock, row: RowBlock })
  await render(
    <Slot
      nodes={[
        rowBlock([noteBlock('Paid'), totalsZone([noteBlock('Subtotal'), noteBlock('Total')])]),
      ]}
    />,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('heading', { name: 'Total', exact: true })).toBeVisible()

  const paid = page.getByRole('heading', { name: 'Paid' }).element().getBoundingClientRect()
  const subtotal = page.getByRole('heading', { name: 'Subtotal' }).element().getBoundingClientRect()
  const total = page
    .getByRole('heading', { name: 'Total', exact: true })
    .element()
    .getBoundingClientRect()

  expect([subtotal.top, total.top]).toEqual([paid.top, paid.top])
  expect(subtotal.left).toBeGreaterThanOrEqual(paid.right)
  expect(total.left).toBeGreaterThanOrEqual(subtotal.right)
})

test('a row block renders the note in its content slot', async () => {
  const { Provider } = providerWithBlocks({ note: NoteBlock, row: RowBlock })
  await render(<Slot nodes={[rowBlock([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.getByRole('group', { name: 'Row' }).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('a block of the kind "chart" with no component and no fallback block renders nothing', async () => {
  const { Provider } = providerWithBlocks({ row: RowBlock })
  await render(<Slot nodes={[rowBlock([chartBlock()])]} />, { wrapper: Provider })

  await expect.element(page.getByRole('group', { name: 'Row' })).toBeEmptyDOMElement()
})

test('a block of the kind "chart" with no component renders the fallback block with its node', async () => {
  const { Provider } = providerWithBlocks({ fallbackBlock: KindFallback })
  await render(<Slot nodes={[chartBlock()]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: chart', { exact: true })).toBeVisible()
})

test.each([
  { fallback: 'no fallback block', blocks: { note: NoteBlock } },
  { fallback: 'a fallback block', blocks: { note: NoteBlock, fallbackBlock: KindFallback } },
])(
  'a block of the kind "chart" with no component and $fallback reports a defect that names "chart"',
  async ({ blocks }) => {
    const { Provider, defects } = providerWithBlocks(blocks)
    await render(<Slot nodes={[noteBlock('Totals'), chartBlock()]} />, { wrapper: Provider })
    await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

    await expect.poll(() => defects).toEqual([{ message: 'no component for block kind "chart".' }])
  }
)

test('a registered block reports no defect', async () => {
  const { Provider, defects } = providerWithBlocks({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('Totals')]} />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

  expect(defects).toEqual([])
})
