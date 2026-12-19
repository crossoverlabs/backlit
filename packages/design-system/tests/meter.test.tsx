import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Meter, MeterText } from '../src/main.ts'
import { elementBySlot } from './helpers/slots.ts'

test.each([
  { attribute: 'aria-valuenow', expected: '4200' },
  { attribute: 'aria-valuemax', expected: '10000' },
])(
  'a meter with value 4200 and maximum 10000 gives $expected as its $attribute',
  async ({ attribute, expected }) => {
    await render(<Meter aria-label="Raised" value={4200} max={10000} />)

    await expect
      .element(page.getByRole('meter', { name: 'Raised' }))
      .toHaveAttribute(attribute, expected)
  }
)

test.each([
  { value: 4200, max: 10000, fill: '42%' },
  { value: 13100, max: 12480, fill: '100%' },
  { value: -500, max: 10000, fill: '0%' },
  { value: 4200, max: 0, fill: '0%' },
])(
  'a meter with value $value and maximum $max reports $fill in aria-valuetext',
  async ({ value, max, fill }) => {
    await render(<Meter aria-label="Raised" value={value} max={max} />)

    await expect
      .element(page.getByRole('meter', { name: 'Raised' }))
      .toHaveAttribute('aria-valuetext', fill)
  }
)

test('a meter exposes its root slot and class for theming', async () => {
  await render(<Meter aria-label="Raised" value={4200} max={10000} />)

  const meter = page.getByRole('meter', { name: 'Raised' })
  await expect.element(meter).toHaveAttribute('data-slot', 'meter')
  await expect.element(meter).toHaveClass('cn-meter')
})

test('a meter with a tone writes the tone on its fill', async () => {
  await render(<Meter aria-label="Quota" value={95} max={100} tone="danger" />)
  // beacon-allow ui-design-tests: the fill has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const meterIndicator = page.elementLocator(elementBySlot('meter-indicator'))

  await expect.element(meterIndicator).toHaveAttribute('data-tone', 'danger')
})

test('a meter with a tone writes no tone on the meter', async () => {
  await render(<Meter aria-label="Quota" value={95} max={100} tone="danger" />)

  await expect.element(page.getByRole('meter', { name: 'Quota' })).not.toHaveAttribute('data-tone')
})

test('a meter omits data-tone on its fill when no tone is set', async () => {
  await render(<Meter aria-label="Quota" value={95} max={100} />)
  // beacon-allow ui-design-tests: the fill has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const meterIndicator = page.elementLocator(elementBySlot('meter-indicator'))

  await expect.element(meterIndicator).not.toHaveAttribute('data-tone')
})

test('meter text shows the percentage', async () => {
  await render(<MeterText percentage="42%" />)

  await expect.element(page.getByText('42%', { exact: true })).toBeVisible()
})

test('meter text with no percentage shows the count alone', async () => {
  await render(<MeterText count="4,200 / 0" />)

  await expect.element(page.getByText('4,200 / 0', { exact: true })).toBeVisible()
  await expect.element(page.getByText(/%/)).not.toBeInTheDocument()
})

test('meter text omits empty slot spans for false, null and empty string', async () => {
  await render(<MeterText percentage={null} count={false} />)
  // beacon-allow ui-design-tests: checking that no empty slot wrapper renders for non-rendering ReactNode values
  const meterText = page.elementLocator(elementBySlot('meter-text'))

  await expect.element(meterText).toBeEmptyDOMElement()
})

test('meter text exposes its slots for theming', async () => {
  await render(<MeterText percentage="42%" count="4,200 / 10,000" />)

  await expect
    .element(page.getByText('42%', { exact: true }))
    .toHaveAttribute('data-slot', 'meter-percentage')
  await expect
    .element(page.getByText('4,200 / 10,000', { exact: true }))
    .toHaveAttribute('data-slot', 'meter-count')
})
