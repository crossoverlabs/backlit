import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Slot } from '../src/main.ts'
import {
  chartBlock,
  constructorBlock,
  KindFallback,
  NoteBlock,
  noteBlock,
  RowBlock,
  rowBlock,
  totalsZone,
} from './helpers/blocks.tsx'
import { providerWith } from './helpers/fields.tsx'
import { elementBySlot } from './helpers/slots.ts'

test('a note block renders through the note component of the registry', async () => {
  const { Provider } = providerWith({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('Totals')]} />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()
})

test('a slot renders "First", "Second" and "Third" in their order', async () => {
  const { Provider } = providerWith({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('First'), noteBlock('Second'), noteBlock('Third')]} />, {
    wrapper: Provider,
  })

  const headings = page.getByRole('heading')
  await expect.element(headings.nth(0)).toHaveTextContent('First')
  await expect.element(headings.nth(1)).toHaveTextContent('Second')
  await expect.element(headings.nth(2)).toHaveTextContent('Third')
})

test('a zone carries its ID "invoices.totals:42"', async () => {
  const { Provider } = providerWith({ note: NoteBlock })
  await render(<Slot nodes={[totalsZone([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')))
    .toHaveAttribute('data-zone-id', 'invoices.totals:42')
})

test('a zone renders the blocks of its slot inside it', async () => {
  const { Provider } = providerWith({ note: NoteBlock })
  await render(<Slot nodes={[totalsZone([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('a row block renders the note in its content slot', async () => {
  const { Provider } = providerWith({ note: NoteBlock, row: RowBlock })
  await render(<Slot nodes={[rowBlock([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.getByRole('group', { name: 'Row' }).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('a block of the kind "chart" with no component and no fallback block renders nothing', async () => {
  const { Provider } = providerWith({ row: RowBlock })
  await render(<Slot nodes={[rowBlock([chartBlock()])]} />, { wrapper: Provider })

  await expect.element(page.getByRole('group', { name: 'Row' })).toBeEmptyDOMElement()
})

test('a block of the kind "chart" with no component renders the fallback block with its node', async () => {
  const { Provider } = providerWith({ fallbackBlock: KindFallback })
  await render(<Slot nodes={[chartBlock()]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: chart', { exact: true })).toBeVisible()
})

test.each([
  { fallback: 'no fallback block', components: { note: NoteBlock } },
  { fallback: 'a fallback block', components: { note: NoteBlock, fallbackBlock: KindFallback } },
])(
  'a block of the kind "chart" with no component and $fallback reports a defect that names "chart"',
  async ({ components }) => {
    const { Provider, defects } = providerWith(components)
    await render(<Slot nodes={[noteBlock('Totals'), chartBlock()]} />, { wrapper: Provider })
    await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

    await expect.poll(() => defects).toEqual([{ message: 'no component for block kind "chart".' }])
  }
)

test('a block of the kind "constructor" renders the fallback block, and reports that no component draws it', async () => {
  const { Provider, defects } = providerWith({ fallbackBlock: KindFallback })
  await render(<Slot nodes={[constructorBlock()]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: constructor', { exact: true })).toBeVisible()
  await expect
    .poll(() => defects)
    .toEqual([{ message: 'no component for block kind "constructor".' }])
})

test('a registered block reports no defect', async () => {
  const { Provider, defects } = providerWith({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('Totals')]} />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

  expect(defects).toEqual([])
})
