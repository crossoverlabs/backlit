import { Field } from '@base-ui/react/field'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { NumberInput } from '../src/main.ts'
import { ControlledNumberInput, stepperModes } from './helpers/number_input.tsx'

test('a number input exposes its slot and class for theming', async () => {
  await render(
    <Field.Root>
      <Field.Label>Stock</Field.Label>
      <NumberInput value={3} onValueChange={() => {}} />
    </Field.Root>
  )
  const input = page.getByLabelText('Stock')

  await expect.element(input).toHaveAttribute('data-slot', 'number-input-input')
  await expect.element(input).toHaveClass('cn-number-input-input')
})

test.each(stepperModes)(
  'a number input with steppers $name passes the typed value to onValueChange',
  async ({ steppers: hasSteppers }) => {
    await render(<ControlledNumberInput label="Stock" initial={null} steppers={hasSteppers} />)

    await userEvent.type(page.getByLabelText('Stock'), '12.5')

    await expect.element(page.getByTestId('value')).toHaveTextContent('12.5')
  }
)

test('clearing a number input calls onValueChange with null', async () => {
  await render(<ControlledNumberInput label="Stock" initial={42} />)

  await userEvent.clear(page.getByLabelText('Stock'))

  await expect.element(page.getByTestId('value')).toHaveTextContent('null')
})

test('the up button steps 4 to max 5', async () => {
  await render(<ControlledNumberInput label="Stock" initial={4} max={5} />)

  await userEvent.click(page.getByRole('button', { name: 'Increase' }))

  await expect.element(page.getByTestId('value')).toHaveTextContent('5')
})

test('the up button turns off at max', async () => {
  await render(<ControlledNumberInput label="Stock" initial={4} max={5} />)
  const increase = page.getByRole('button', { name: 'Increase' })

  await userEvent.click(increase)

  await expect.element(increase).toBeDisabled()
})

test('the down button steps 1 to min 0', async () => {
  await render(<ControlledNumberInput label="Stock" initial={1} min={0} />)

  await userEvent.click(page.getByRole('button', { name: 'Decrease' }))

  await expect.element(page.getByTestId('value')).toHaveTextContent('0')
})

test('the down button turns off at min', async () => {
  await render(<ControlledNumberInput label="Stock" initial={1} min={0} />)
  const decrease = page.getByRole('button', { name: 'Decrease' })

  await userEvent.click(decrease)

  await expect.element(decrease).toBeDisabled()
})

test('ArrowUp increases the value by the configured step', async () => {
  await render(<ControlledNumberInput label="Stock" initial={10} step={5} />)

  await userEvent.click(page.getByLabelText('Stock'))
  await userEvent.keyboard('{ArrowUp}')

  await expect.element(page.getByTestId('value')).toHaveTextContent('15')
})

test('entering 250 with max 100 calls onValueChange with 100', async () => {
  await render(<ControlledNumberInput label="Stock" initial={null} max={100} />)

  await userEvent.type(page.getByLabelText('Stock'), '250')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('100')
})

test('a typed value of 250 above max 100 shows 100 in the input', async () => {
  await render(<ControlledNumberInput label="Stock" initial={null} max={100} />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '250')
  await userEvent.tab()

  await expect.element(input).toHaveValue('100')
})

test('allowOutOfRange passes 250 to onValueChange even when max is 100', async () => {
  await render(<ControlledNumberInput label="Stock" initial={null} max={100} allowOutOfRange />)

  await userEvent.type(page.getByLabelText('Stock'), '250')
  await userEvent.tab()

  await expect.element(page.getByTestId('value')).toHaveTextContent('250')
})

test('allowOutOfRange keeps 250 visible even when max is 100', async () => {
  await render(<ControlledNumberInput label="Stock" initial={null} max={100} allowOutOfRange />)
  const input = page.getByLabelText('Stock')

  await userEvent.type(input, '250')
  await userEvent.tab()

  await expect.element(input).toHaveValue('250')
})

test('a disabled number input ignores typing', async () => {
  await render(<ControlledNumberInput label="Stock" initial={7} disabled />)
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
  async ({ steppers: hasSteppers, locale, typed }) => {
    await render(
      <ControlledNumberInput
        label="Stock"
        initial={null}
        locale={locale}
        format={{ maximumFractionDigits: 0 }}
        steppers={hasSteppers}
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
      <ControlledNumberInput
        label="Stock"
        initial={null}
        locale="en-US"
        format={{ maximumFractionDigits: 0 }}
      />
    </>
  )

  await userEvent.tripleClick(page.getByLabelText('Source'))
  await userEvent.copy()
  await userEvent.click(page.getByLabelText('Stock'))
  await userEvent.paste()

  await expect.element(page.getByTestId('value')).toHaveTextContent('4')
})

test('a number input with steppers off has no step buttons', async () => {
  await render(
    <Field.Root>
      <Field.Label>Stock</Field.Label>
      <NumberInput value={104213} onValueChange={() => {}} steppers={false} />
    </Field.Root>
  )

  await expect.element(page.getByLabelText('Stock')).toBeVisible()
  await expect.element(page.getByRole('button', { name: 'Increase' })).not.toBeInTheDocument()
  await expect.element(page.getByRole('button', { name: 'Decrease' })).not.toBeInTheDocument()
})

test.each(['ArrowUp', 'ArrowDown'])(
  'a number input with steppers off keeps its displayed value on %s',
  async (key) => {
    await render(<ControlledNumberInput label="Stock" initial={104213} steppers={false} />)

    await userEvent.click(page.getByLabelText('Stock'))
    await userEvent.keyboard(`{${key}}`)

    await expect.element(page.getByLabelText('Stock')).toHaveValue('104,213')
  }
)

test.each(['ArrowUp', 'ArrowDown'])(
  'a number input with steppers off keeps its reported value on %s',
  async (key) => {
    await render(<ControlledNumberInput label="Stock" initial={104213} steppers={false} />)

    await userEvent.click(page.getByLabelText('Stock'))
    await userEvent.keyboard(`{${key}}`)

    await expect.element(page.getByTestId('value')).toHaveTextContent('104213')
  }
)

test.each(
  stepperModes.flatMap((mode) => [
    { ...mode, kind: 'suffix', props: { suffix: '%' }, affix: '%', initial: 42, formatted: '42' },
    {
      ...mode,
      kind: 'prefix',
      props: { prefix: '$' },
      affix: '$',
      initial: 1200,
      formatted: '1,200',
    },
  ])
)(
  'a number input with steppers $name keeps the $kind outside the editable text',
  async ({ steppers: hasSteppers, props, affix, initial, formatted }) => {
    await render(
      <Field.Root>
        <Field.Label>Stock</Field.Label>
        <NumberInput value={initial} onValueChange={() => {}} steppers={hasSteppers} {...props} />
      </Field.Root>
    )

    await expect.element(page.getByText(affix, { exact: true })).toBeVisible()
    await expect.element(page.getByLabelText('Stock')).toHaveValue(formatted)
  }
)

test.each(
  stepperModes.flatMap((mode) => [
    { ...mode, kind: 'suffix', props: { suffix: '%' }, typed: '15' },
    { ...mode, kind: 'prefix', props: { prefix: '$' }, typed: '49' },
  ])
)(
  'a number input with steppers $name passes the number without its $kind to onValueChange',
  async ({ steppers: hasSteppers, props, typed }) => {
    await render(
      <ControlledNumberInput label="Stock" initial={null} steppers={hasSteppers} {...props} />
    )

    await userEvent.type(page.getByLabelText('Stock'), typed)
    await userEvent.tab()

    await expect.element(page.getByTestId('value')).toHaveTextContent(typed)
  }
)

test.each(
  stepperModes.flatMap((mode) => [
    { ...mode, kind: 'suffix', props: { suffix: '%' }, typed: '15' },
    { ...mode, kind: 'prefix', props: { prefix: '$' }, typed: '49' },
  ])
)(
  'a number input with steppers $name excludes the $kind from the editable value',
  async ({ steppers: hasSteppers, props, typed }) => {
    await render(
      <ControlledNumberInput label="Stock" initial={null} steppers={hasSteppers} {...props} />
    )
    const input = page.getByLabelText('Stock')

    await userEvent.type(input, typed)
    await userEvent.tab()

    await expect.element(input).toHaveValue(typed)
  }
)

test.each(
  stepperModes.flatMap((mode) => [
    { ...mode, kind: 'suffix', props: { suffix: '%' }, affix: '%' },
    { ...mode, kind: 'prefix', props: { prefix: '$' }, affix: '$' },
  ])
)(
  'a number input with steppers $name names its $kind as its description',
  async ({ steppers: hasSteppers, props, affix }) => {
    await render(
      <Field.Root>
        <Field.Label>Stock</Field.Label>
        <NumberInput value={42} onValueChange={() => {}} steppers={hasSteppers} {...props} />
      </Field.Root>
    )

    await expect.element(page.getByLabelText('Stock')).toHaveAccessibleDescription(affix)
  }
)

test.each(
  stepperModes.flatMap((mode) => [
    { ...mode, kind: 'suffix', props: { suffix: '%' }, affix: '%' },
    { ...mode, kind: 'prefix', props: { prefix: '$' }, affix: '$' },
  ])
)(
  'clicking the $kind focuses the number input with steppers $name',
  async ({ steppers: hasSteppers, props, affix }) => {
    await render(
      <Field.Root>
        <Field.Label>Stock</Field.Label>
        <NumberInput value={42} onValueChange={() => {}} steppers={hasSteppers} {...props} />
      </Field.Root>
    )

    await userEvent.click(page.getByText(affix, { exact: true }))

    await expect.element(page.getByLabelText('Stock')).toHaveFocus()
  }
)
