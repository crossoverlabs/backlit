import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Meter, MeterText } from '../src/main.ts'
import { firstChildOf } from './helpers/elements.ts'

test('a meter has the meter role and gives its value as aria-valuenow', async () => {
  await render(<Meter aria-label="Raised" value={4200} max={10000} />)

  const meter = page.getByRole('meter', { name: 'Raised' })
  await expect.element(meter).toHaveAttribute('aria-valuenow', '4200')
  await expect.element(meter).toHaveAttribute('aria-valuemax', '10000')
})

test.each([
  { value: 4200, max: 10000, fill: '42%' },
  { value: 13100, max: 12480, fill: '100%' },
  { value: -500, max: 10000, fill: '0%' },
  { value: 4200, max: 0, fill: '0%' },
])('a meter of $value against $max fills $fill of the track', async ({ value, max, fill }) => {
  await render(<Meter aria-label="Raised" value={value} max={max} />)

  await expect
    .element(page.getByRole('meter', { name: 'Raised' }))
    .toHaveAttribute('aria-valuetext', fill)
})

test('a meter gives a theme its slots and its classes', async () => {
  await render(<Meter aria-label="Raised" value={4200} max={10000} />)

  const meter = page.getByRole('meter', { name: 'Raised' })
  await expect.element(meter).toHaveAttribute('data-slot', 'meter')
  await expect.element(meter).toHaveClass('cn-meter')
})

test('a meter with a tone writes the tone on its fill', async () => {
  await render(<Meter aria-label="Quota" value={95} max={100} tone="danger" />)

  const meter = page.getByRole('meter', { name: 'Quota' })
  await expect.element(meter).not.toHaveAttribute('data-tone')
  const fill = firstChildOf(firstChildOf(meter.element()))
  await expect.element(fill).toHaveAttribute('data-slot', 'meter-indicator')
  await expect.element(fill).toHaveAttribute('data-tone', 'danger')
})

test('a meter with no tone writes no tone on its fill', async () => {
  await render(<Meter aria-label="Quota" value={95} max={100} />)

  const meter = page.getByRole('meter', { name: 'Quota' })
  await expect.element(meter).toBeVisible()
  const fill = firstChildOf(firstChildOf(meter.element()))
  await expect.element(fill).toHaveAttribute('data-slot', 'meter-indicator')
  await expect.element(fill).not.toHaveAttribute('data-tone')
})

test('meter text shows the percentage, then the count in the muted colour', async () => {
  await render(<MeterText percentage="42%" count="4,200 / 10,000" />)

  await expect.element(page.getByText('42%')).toHaveAttribute('data-slot', 'meter-percentage')
  await expect.element(page.getByText('4,200 / 10,000')).toHaveStyle({ color: 'rgb(97, 97, 97)' })
})

test('meter text with no percentage shows the count alone', async () => {
  await render(<MeterText count="4,200 / 0" />)

  await expect.element(page.getByText('4,200 / 0')).toHaveAttribute('data-slot', 'meter-count')
  await expect.element(page.getByText(/%/)).not.toBeInTheDocument()
})
