import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { NumberValue } from '../src/main.ts'

test('a number value exposes its slot and class for theming', async () => {
  await render(<NumberValue value={12} />)
  const value = page.getByText('12', { exact: true })

  await expect.element(value).toHaveAttribute('data-slot', 'number-value')
  await expect.element(value).toHaveClass('cn-number-value')
})

test.each([
  { value: 1240.5, format: undefined, text: '1,240.5' },
  { value: 0.12345, format: undefined, text: '0.123' },
  { value: -3, format: undefined, text: '-3' },
  { value: 0, format: undefined, text: '0' },
  { value: 1.5, format: { minimumFractionDigits: 2, maximumFractionDigits: 2 }, text: '1.50' },
  { value: 3, format: { minimumFractionDigits: 2, maximumFractionDigits: 2 }, text: '3.00' },
])('a number value draws $value as "$text"', async ({ value, format, text }) => {
  await render(<NumberValue value={value} format={format} />)

  await expect.element(page.getByText(text, { exact: true })).toBeVisible()
})

test('a number value shows a dash for null', async () => {
  await render(<NumberValue value={null} />)

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('a number value uses the empty state class for null', async () => {
  await render(<NumberValue value={null} />)

  await expect
    .element(page.getByText('—', { exact: true }))
    .toHaveClass('cn-number-value-state-empty')
})

test('a number value with a tone writes the tone', async () => {
  await render(<NumberValue value={8} tone="warning" />)

  await expect.element(page.getByText('8', { exact: true })).toHaveAttribute('data-tone', 'warning')
})

test('a neutral number omits data-tone and inherits the text color', async () => {
  await render(<NumberValue value={1240} tone="neutral" />)

  await expect.element(page.getByText('1,240', { exact: true })).not.toHaveAttribute('data-tone')
})

test('a null number displays a dash without applying the supplied tone', async () => {
  await render(<NumberValue value={null} tone="warning" />)

  await expect.element(page.getByText('—', { exact: true })).not.toHaveAttribute('data-tone')
})

test('a number with the suffix "sets" displays 12 as "12 sets"', async () => {
  await render(<NumberValue value={12} suffix="sets" />)

  await expect.element(page.getByText('12 sets', { exact: true })).toBeVisible()
})

test('a number value joins a prefix and a suffix to the formatted value with a space', async () => {
  await render(
    <NumberValue
      value={-89.99}
      format={{ style: 'currency', currency: 'USD' }}
      prefix="approx."
      suffix="/ month"
    />
  )

  await expect.element(page.getByText('approx. -$89.99 / month', { exact: true })).toBeVisible()
})

test('a number value shows only a dash for null, even with a prefix and suffix', async () => {
  await render(<NumberValue value={null} prefix="approx." suffix="sets" />)

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('a number’s prefix and suffix inherit its tone', async () => {
  await render(<NumberValue value={12} tone="warning" prefix="approx." suffix="sets" />)

  await expect
    .element(page.getByText('approx. 12 sets', { exact: true }))
    .toHaveAttribute('data-tone', 'warning')
})
