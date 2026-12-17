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
import { createFieldTestProvider } from './helpers/fields.tsx'
import { elementBySlot } from './helpers/slots.ts'

test('a note block uses the registered note component', async () => {
  const { Provider } = createFieldTestProvider({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('Totals')]} />, { wrapper: Provider })

  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()
})

test('a slot renders "First", "Second" and "Third" in their order', async () => {
  const { Provider } = createFieldTestProvider({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('First'), noteBlock('Second'), noteBlock('Third')]} />, {
    wrapper: Provider,
  })

  const headings = page.getByRole('heading')
  await expect.element(headings.nth(0)).toHaveTextContent('First')
  await expect.element(headings.nth(1)).toHaveTextContent('Second')
  await expect.element(headings.nth(2)).toHaveTextContent('Third')
})

test('a zone sets data-zone-id to "invoices.totals:42"', async () => {
  const { Provider } = createFieldTestProvider({ note: NoteBlock })
  await render(<Slot nodes={[totalsZone([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')))
    .toHaveAttribute('data-zone-id', 'invoices.totals:42')
})

test('a zone renders the blocks in its slot', async () => {
  const { Provider } = createFieldTestProvider({ note: NoteBlock })
  await render(<Slot nodes={[totalsZone([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.elementLocator(elementBySlot('zone')).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('a row block renders the note in its content slot', async () => {
  const { Provider } = createFieldTestProvider({ note: NoteBlock, row: RowBlock })
  await render(<Slot nodes={[rowBlock([noteBlock('Totals')])]} />, { wrapper: Provider })

  await expect
    .element(page.getByRole('group', { name: 'Row' }).getByRole('heading', { name: 'Totals' }))
    .toBeVisible()
})

test('an unregistered chart renders nothing without a block fallback', async () => {
  const { Provider } = createFieldTestProvider({ row: RowBlock })
  await render(<Slot nodes={[rowBlock([chartBlock()])]} />, { wrapper: Provider })

  await expect.element(page.getByRole('group', { name: 'Row' })).toBeEmptyDOMElement()
})

test('an unregistered chart passes its node to the fallback block', async () => {
  const { Provider } = createFieldTestProvider({ fallbackBlock: KindFallback })
  await render(<Slot nodes={[chartBlock()]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: chart', { exact: true })).toBeVisible()
})

test.each([
  { fallback: 'no fallback block', components: { note: NoteBlock } },
  { fallback: 'a fallback block', components: { note: NoteBlock, fallbackBlock: KindFallback } },
])(
  'a block of the kind "chart" with no component and $fallback reports a defect that names "chart"',
  async ({ components }) => {
    const { Provider, defects } = createFieldTestProvider(components)
    await render(<Slot nodes={[noteBlock('Totals'), chartBlock()]} />, { wrapper: Provider })
    await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

    await expect.poll(() => defects).toEqual([{ message: 'no component for block kind "chart".' }])
  }
)

test('a block named "constructor" uses the fallback and reports a missing component', async () => {
  const { Provider, defects } = createFieldTestProvider({ fallbackBlock: KindFallback })
  await render(<Slot nodes={[constructorBlock()]} />, { wrapper: Provider })

  await expect.element(page.getByText('Unknown block: constructor', { exact: true })).toBeVisible()
  await expect
    .poll(() => defects)
    .toEqual([{ message: 'no component for block kind "constructor".' }])
})

test('a registered block reports no defect', async () => {
  const { Provider, defects } = createFieldTestProvider({ note: NoteBlock })
  await render(<Slot nodes={[noteBlock('Totals')]} />, { wrapper: Provider })
  await expect.element(page.getByRole('heading', { name: 'Totals' })).toBeVisible()

  expect(defects).toEqual([])
})
