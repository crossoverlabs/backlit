import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { NumberValue } from '../src/main.ts'

test('a number value gives a theme its slot and its class', async () => {
  await render(<NumberValue value={12} data-testid="value" />)
  const value = page.getByTestId('value')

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
  await render(<NumberValue value={value} format={format} data-testid="value" />)

  await expect.element(page.getByTestId('value')).toHaveTextContent(text)
})

test('a number value draws a dash for null', async () => {
  await render(<NumberValue value={null} data-testid="value" />)
  const value = page.getByTestId('value')

  await expect.element(value).toHaveTextContent('—')
  await expect.element(value).toHaveClass('cn-number-value-state-empty')
})
