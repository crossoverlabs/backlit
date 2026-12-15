import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { StockInput, stepperModes } from './helpers/number_input.tsx'

test('a number input gives a theme its slot and its class', async () => {
  await render(<StockInput initial={3} />)
  const input = page.getByLabelText('Stock')

  await expect.element(input).toHaveAttribute('data-slot', 'number-input-input')
  await expect.element(input).toHaveClass('cn-number-input-input')
})

test.each(stepperModes)(
  'a number input with steppers $name gives the typed value to onValueChange',
  async ({ steppers }) => {
    await render(<StockInput initial={null} steppers={steppers} />)

    await userEvent.type(page.getByLabelText('Stock'), '12.5')

    await expect.element(page.getByTestId('value')).toHaveTextContent('12.5')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name and min 0 keeps 7 when the person types "-"',
  async ({ steppers }) => {
    await render(<StockInput initial={7} min={0} steppers={steppers} />)
    const input = page.getByLabelText('Stock')

    await userEvent.tripleClick(input)
    await userEvent.keyboard('-')

    await expect.element(input).toHaveValue('7')
    await expect.element(page.getByTestId('value')).toHaveTextContent('7')
  }
)

test('a cleared number input gives null to onValueChange', async () => {
  await render(<StockInput initial={42} />)

  await userEvent.clear(page.getByLabelText('Stock'))

  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
})

test('the up button steps 4 to max 5', async () => {
  await render(<StockInput initial={4} max={5} />)

  await userEvent.click(page.getByRole('button', { name: 'Increase' }))

  await expect.element(page.getByTestId('value')).toHaveTextContent('5')
})

test('the up button turns off at max', async () => {
  await render(<StockInput initial={4} max={5} />)
  const increase = page.getByRole('button', { name: 'Increase' })

  await userEvent.click(increase)

  await expect.element(increase).toBeDisabled()
})

test('the down button steps 1 to min 0', async () => {
  await render(<StockInput initial={1} min={0} />)

  await userEvent.click(page.getByRole('button', { name: 'Decrease' }))

  await expect.element(page.getByTestId('value')).toHaveTextContent('0')
})

test('the down button turns off at min', async () => {
  await render(<StockInput initial={1} min={0} />)
  const decrease = page.getByRole('button', { name: 'Decrease' })

  await userEvent.click(decrease)

  await expect.element(decrease).toBeDisabled()
})

test('the arrow keys step the value by step', async () => {
  await render(<StockInput initial={10} step={5} />)

  await userEvent.click(page.getByLabelText('Stock'))
  await userEvent.keyboard('{ArrowUp}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('15')
})

test('a typed value of 250 above max 100 gives 100 to onValueChange', async () => {
  await render(<StockInput initial={null} max={100} />)

  await userEvent.type(page.getByLabelText('Stock'), '250')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('100')
})

test('a typed value of 250 above max 100 shows 100 in the input', async () => {
  await render(<StockInput initial={null} max={100} />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '250')
  await userEvent.tab()

  await expect.element(input).toHaveValue('100')
})

test('a typed value of 250 above max 100 with allowOutOfRange gives 250 to onValueChange', async () => {
  await render(<StockInput initial={null} max={100} allowOutOfRange />)

  await userEvent.type(page.getByLabelText('Stock'), '250')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('250')
})

test('a typed value of 250 above max 100 with allowOutOfRange stays in the input', async () => {
  await render(<StockInput initial={null} max={100} allowOutOfRange />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '250')
  await userEvent.tab()

  await expect.element(input).toHaveValue('250')
})

test('a disabled number input ignores typing', async () => {
  await render(<StockInput initial={7} disabled />)
  const input = page.getByLabelText('Stock')

  await expect.element(input).toBeDisabled()
  await userEvent.type(input, '1', { skipClick: true })
  await expect.element(page.getByTestId('value')).toHaveTextContent('7')
})

test.each(
  stepperModes.flatMap((mode) => [
    { ...mode, locale: 'en-US', typed: '3.' },
    { ...mode, locale: 'de-DE', typed: '3,' },
  ])
)(
  'a whole number input with steppers $name refuses the decimal mark of $locale',
  async ({ steppers, locale, typed }) => {
    await render(
      <StockInput
        initial={null}
        locale={locale}
        format={{ maximumFractionDigits: 0 }}
        steppers={steppers}
      />
    )
    const input = page.getByLabelText('Stock')

    await userEvent.type(input, typed)

    await expect.element(input).toHaveValue('3')
  }
)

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

test.each(stepperModes)(
  'a number input with steppers $name shows its suffix outside the text that the person edits',
  async ({ steppers }) => {
    await render(<StockInput initial={42} suffix="%" steppers={steppers} />)

    await expect.element(page.getByText('%')).toBeVisible()
    await expect.element(page.getByLabelText('Stock')).toHaveValue('42')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name and a suffix gives the typed number to onValueChange',
  async ({ steppers }) => {
    await render(<StockInput initial={null} suffix="%" steppers={steppers} />)

    await userEvent.type(page.getByLabelText('Stock'), '15')
    await userEvent.tab()

    await expect.element(page.getByTestId('value')).toHaveTextContent('15')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name and a suffix shows the typed number with no suffix in the input',
  async ({ steppers }) => {
    await render(<StockInput initial={null} suffix="%" steppers={steppers} />)
    const input = page.getByLabelText('Stock')

    await userEvent.type(input, '15')
    await userEvent.tab()

    await expect.element(input).toHaveValue('15')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name names its suffix as its description',
  async ({ steppers }) => {
    await render(<StockInput initial={42} suffix="%" steppers={steppers} />)

    await expect.element(page.getByLabelText('Stock')).toHaveAccessibleDescription('%')
  }
)

test.each(stepperModes)(
  'a press on the suffix of a number input with steppers $name puts the focus in the input',
  async ({ steppers }) => {
    await render(<StockInput initial={42} suffix="%" steppers={steppers} />)

    await page.getByText('%').click()

    await expect.element(page.getByLabelText('Stock')).toHaveFocus()
  }
)

test.each(stepperModes)(
  'a number input with steppers $name shows its prefix outside the text that the person edits',
  async ({ steppers }) => {
    await render(<StockInput initial={1200} prefix="$" steppers={steppers} />)

    await expect.element(page.getByText('$')).toBeVisible()
    await expect.element(page.getByLabelText('Stock')).toHaveValue('1,200')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name and a prefix gives the typed number to onValueChange',
  async ({ steppers }) => {
    await render(<StockInput initial={null} prefix="$" steppers={steppers} />)

    await userEvent.type(page.getByLabelText('Stock'), '49')
    await userEvent.tab()

    await expect.element(page.getByTestId('value')).toHaveTextContent('49')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name and a prefix shows the typed number with no prefix in the input',
  async ({ steppers }) => {
    await render(<StockInput initial={null} prefix="$" steppers={steppers} />)
    const input = page.getByLabelText('Stock')

    await userEvent.type(input, '49')
    await userEvent.tab()

    await expect.element(input).toHaveValue('49')
  }
)

test.each(stepperModes)(
  'a number input with steppers $name names its prefix as its description',
  async ({ steppers }) => {
    await render(<StockInput initial={42} prefix="$" steppers={steppers} />)

    await expect.element(page.getByLabelText('Stock')).toHaveAccessibleDescription('$')
  }
)

test.each(stepperModes)(
  'a press on the prefix of a number input with steppers $name puts the focus in the input',
  async ({ steppers }) => {
    await render(<StockInput initial={42} prefix="$" steppers={steppers} />)

    await page.getByText('$').click()

    await expect.element(page.getByLabelText('Stock')).toHaveFocus()
  }
)
