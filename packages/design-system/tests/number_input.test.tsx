import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { StockInput } from './helpers/number_input.tsx'

test('a number input gives a theme its slot and its class', async () => {
  await render(<StockInput initial={3} />)
  const input = page.getByLabelText('Stock')

  await expect.element(input).toHaveAttribute('data-slot', 'number-input-input')
  await expect.element(input).toHaveClass('cn-number-input-input')
})

test('a number input gives the typed value to onValueChange', async () => {
  await render(<StockInput initial={null} />)

  await userEvent.type(page.getByLabelText('Stock'), '12.5')

  await expect.element(page.getByTestId('value')).toHaveTextContent('12.5')
})

test('a cleared number input gives null to onValueChange', async () => {
  await render(<StockInput initial={42} />)

  await userEvent.clear(page.getByLabelText('Stock'))

  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
})

test('the up button stops at max', async () => {
  await render(<StockInput initial={4} max={5} />)
  const increase = page.getByRole('button', { name: 'Increase' })

  await increase.click()
  await expect.element(page.getByTestId('value')).toHaveTextContent('5')
  await expect.element(increase).toBeDisabled()
})

test('the down button stops at min', async () => {
  await render(<StockInput initial={1} min={0} />)
  const decrease = page.getByRole('button', { name: 'Decrease' })

  await decrease.click()
  await expect.element(page.getByTestId('value')).toHaveTextContent('0')
  await expect.element(decrease).toBeDisabled()
})

test('the arrow keys step the value by step', async () => {
  await render(<StockInput initial={10} step={5} />)

  await userEvent.click(page.getByLabelText('Stock'))
  await userEvent.keyboard('{ArrowUp}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('15')
})

test('a typed value outside max goes back inside max', async () => {
  await render(<StockInput initial={null} max={100} />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '250')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('100')
  await expect.element(input).toHaveValue('100')
})

test('a typed value outside max stays with allowOutOfRange', async () => {
  await render(<StockInput initial={null} max={100} allowOutOfRange />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '250')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('250')
  await expect.element(input).toHaveValue('250')
})

test('a disabled number input ignores typing', async () => {
  await render(<StockInput initial={7} disabled />)
  const input = page.getByLabelText('Stock')

  await expect.element(input).toBeDisabled()
  await userEvent.type(input, '1', { skipClick: true })
  await expect.element(page.getByTestId('value')).toHaveTextContent('7')
})

test.each([
  { locale: 'en-US', typed: '3.' },
  { locale: 'de-DE', typed: '3,' },
])('a whole number input refuses the decimal mark of $locale', async ({ locale, typed }) => {
  await render(<StockInput initial={null} locale={locale} format={{ maximumFractionDigits: 0 }} />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, typed)

  await expect.element(input).toHaveValue('3')
})

test('a whole number input rounds a pasted fraction', async () => {
  await render(
    <>
      <input aria-label="Source" defaultValue="3.7" />
      <StockInput initial={null} locale="en-US" format={{ maximumFractionDigits: 0 }} />
    </>
  )

  await userEvent.tripleClick(page.getByLabelText('Source'))
  await userEvent.copy()
  await userEvent.click(page.getByLabelText('Stock'))
  await userEvent.paste()

  await expect.element(page.getByTestId('value')).toHaveTextContent('4')
})

test('a number input with steppers off has no step buttons', async () => {
  await render(<StockInput initial={104213} steppers={false} />)

  await expect.element(page.getByLabelText('Stock')).toBeVisible()
  await expect.element(page.getByRole('button', { name: 'Increase' })).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: 'Decrease' })).not.toBeInTheDocument()
})

test.each(['ArrowUp', 'ArrowDown'])(
  'a number input with steppers off keeps its value on %s',
  async (key) => {
    await render(<StockInput initial={104213} steppers={false} />)

    await userEvent.click(page.getByLabelText('Stock'))
    await userEvent.keyboard(`{${key}}`)

    await expect.element(page.getByLabelText('Stock')).toHaveValue('104,213')
    await expect.element(page.getByTestId('value')).toHaveTextContent('104213')
  }
)

test('a number input shows its suffix outside the text that the person edits', async () => {
  await render(<StockInput initial={42} suffix="%" />)

  await expect.element(page.getByText('%')).toBeVisible()
  await expect.element(page.getByLabelText('Stock')).toHaveValue('42')
})

test('a number input with a suffix gives the typed number with no suffix', async () => {
  await render(<StockInput initial={null} suffix="%" />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '15')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('15')
  await expect.element(input).toHaveValue('15')
})

test('a number input names its suffix as its description', async () => {
  await render(<StockInput initial={42} suffix="%" />)

  await expect.element(page.getByLabelText('Stock')).toHaveAccessibleDescription('%')
})

test('a press on the suffix puts the focus in the input', async () => {
  await render(<StockInput initial={42} suffix="%" />)

  await page.getByText('%').click()

  await expect.element(page.getByLabelText('Stock')).toHaveFocus()
})

test('a number input shows its prefix outside the text that the person edits', async () => {
  await render(<StockInput initial={1200} prefix="$" />)

  await expect.element(page.getByText('$')).toBeVisible()
  await expect.element(page.getByLabelText('Stock')).toHaveValue('1,200')
})

test('a number input with a prefix gives the typed number with no prefix', async () => {
  await render(<StockInput initial={null} prefix="$" />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '49')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('49')
  await expect.element(input).toHaveValue('49')
})

test('a number input names its prefix as its description', async () => {
  await render(<StockInput initial={42} prefix="$" />)

  await expect.element(page.getByLabelText('Stock')).toHaveAccessibleDescription('$')
})

test('a press on the prefix puts the focus in the input', async () => {
  await render(<StockInput initial={42} prefix="$" />)

  await page.getByText('$').click()

  await expect.element(page.getByLabelText('Stock')).toHaveFocus()
})
