import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { Field } from '@usebacklit/protocol'

import { FieldInput, type FieldInputProps } from '../src/main.ts'
import { TestForm } from './helpers/form.tsx'
import {
  booleanField,
  numberField,
  providerWith,
  ratingInputField,
  textField,
} from './helpers/fields.tsx'

test('a boolean edits its value with a checkbox by default', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ isPaid: true }}>
      <FieldInput field={booleanField({ role: 'input', variant: 'checkbox' })} name="isPaid" />
    </TestForm>,
    { wrapper: Provider }
  )

  const checkbox = page.getByRole('checkbox')
  await expect.element(checkbox).toBeChecked()

  await checkbox.click()
  await expect.element(checkbox).not.toBeChecked()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":false}')
})

test('a boolean with the toggle variant edits its value with a switch', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ isPaid: false }}>
      <FieldInput field={booleanField({ role: 'input', variant: 'toggle' })} name="isPaid" />
    </TestForm>,
    { wrapper: Provider }
  )

  const toggle = page.getByRole('switch')
  await toggle.click()
  await expect.element(toggle).toBeChecked()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":true}')
})

test('a disabled boolean ignores a click', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ isPaid: false }}>
      <FieldInput
        field={booleanField({ role: 'input', variant: 'checkbox' })}
        name="isPaid"
        disabled
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const checkbox = page.getByRole('checkbox')
  await expect.element(checkbox).toBeDisabled()
  await checkbox.click({ force: true })
  await expect.element(checkbox).not.toBeChecked()
})

test('an app replaces the input component of a kind', async () => {
  function YesNoInput({ name }: FieldInputProps) {
    return <span>{`yes or no for ${name}`}</span>
  }
  const { Provider } = providerWith({ booleanInput: YesNoInput })
  await render(
    <TestForm values={{ isPaid: false }}>
      <FieldInput field={booleanField({ role: 'input', variant: 'checkbox' })} name="isPaid" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('yes or no for isPaid')).toBeVisible()
})

test('a kind with no input component shows the value as text and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  const field = {
    kind: 'rating',
    name: 'score',
    label: 'Score',
    role: 'input',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <TestForm values={{ score: 3 }}>
      <span>
        <FieldInput field={field} name="score" />
      </span>
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('3', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    { message: 'no input component for field kind "rating"; showing the value as plain text.' },
  ])
})

test('an app edits a kind that ui does not know with its own fallbackInput', async () => {
  const { Provider } = providerWith({
    fallbackInput: ({ name }) => <span>{`app fallback for ${name}`}</span>,
  })
  await render(
    <TestForm values={{ stars: 4 }}>
      <FieldInput field={ratingInputField()} name="stars" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('app fallback for stars', { exact: true })).toBeVisible()
})

test.each([
  { value: null, text: '' },
  { value: 'hello', text: 'hello' },
  { value: { a: 1 }, text: '{"a":1}' },
])(
  'a kind that ui does not know shows the form value $value as the plain text "$text"',
  async ({ value, text }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stars: value }}>
        <span data-testid="cell">
          <FieldInput field={ratingInputField()} name="stars" />
        </span>
      </TestForm>,
      { wrapper: Provider }
    )

    await expect.element(page.getByTestId('cell')).toHaveTextContent(text)
  }
)

test.each([
  {
    kind: 'boolean',
    field: { ...booleanField({ role: 'input', variant: 'checkbox' }), variant: 'stars' },
    control: 'checkbox',
    slot: 'checkbox',
  },
  {
    kind: 'text',
    field: { ...textField({ role: 'input', variant: 'input' }), variant: 'stars' },
    control: 'textbox',
    slot: 'input',
  },
  {
    kind: 'number',
    field: {
      ...numberField({ role: 'input', variant: 'input', min: 0, max: 10 }),
      variant: 'stars',
    },
    control: 'textbox',
    slot: 'number-input-input',
  },
] as const)(
  'a $kind with the variant "stars" that ui does not know edits with the $slot of its default variant',
  async ({ field, control, slot }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ isPaid: true, status: 'Ada', stock: 4 }}>
        {/* A server on a newer protocol can send a variant that the type refuses. */}
        <FieldInput
          field={field as unknown as Extract<Field, { role: 'input' }>}
          name={field.name}
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await expect.element(page.getByRole(control)).toHaveAttribute('data-slot', slot)
  }
)

test.each(['input', 'stars'])(
  'a number with the format "rating" that ui does not know and the variant "%s" edits 1240.5 as a plain number',
  async (variant) => {
    const { Provider } = providerWith()
    // A server on a newer protocol can send a variant or a format that the type refuses.
    const field = {
      ...numberField({ role: 'input', variant: 'input' }),
      variant,
      format: 'rating',
    } as unknown as Extract<Field, { role: 'input' }>
    await render(
      <TestForm values={{ stock: 1240.5 }}>
        <FieldInput field={field} name="stock" />
      </TestForm>,
      { wrapper: Provider }
    )

    const input = page.getByRole('textbox')
    await expect.element(input).toHaveValue('1,240.5')
    await expect.element(input).not.toHaveAccessibleDescription()
  }
)

test('a text field with the input variant edits its value in a one-line input', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: 'Ada' }}>
      <FieldInput field={textField({ role: 'input', variant: 'input' })} name="status" />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveAttribute('data-slot', 'input')
  await expect.element(input).toHaveValue('Ada')

  await userEvent.type(input, ' Lovelace')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Ada Lovelace"}')
})

test('a text field with the textarea variant edits its value in a text area', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: '' }}>
      <FieldInput field={textField({ role: 'input', variant: 'textarea' })} name="status" />
    </TestForm>,
    { wrapper: Provider }
  )

  const textarea = page.getByRole('textbox')
  await expect.element(textarea).toHaveAttribute('data-slot', 'textarea')

  await userEvent.type(textarea, 'Line one{Enter}Line two')
  await expect
    .element(page.getByTestId('values'))
    .toHaveTextContent('{"status":"Line one\\nLine two"}')
})

test('a text input starts empty when the form value is null', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: null }}>
      <FieldInput field={textField({ role: 'input', variant: 'input' })} name="status" />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('')

  await userEvent.type(input, 'Pro')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Pro"}')
})

test('a disabled text field ignores typing', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ status: 'Locked' }}>
      <FieldInput field={textField({ role: 'input', variant: 'input' })} name="status" disabled />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toBeDisabled()
  await userEvent.type(input, ' more', { skipClick: true })
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Locked"}')
})

test('a number field puts the typed number in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput field={numberField({ role: 'input', variant: 'input' })} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('')

  await userEvent.type(input, '1.2345')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1.2345}')
})

test('a cleared number field puts null in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 42 }}>
      <FieldInput field={numberField({ role: 'input', variant: 'input' })} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('42')

  await userEvent.clear(input)
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":null}')
})

test('a number field with decimals rounds the typed number to them', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', decimals: 2 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1.234')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1.23}')
})

test.each([
  {
    format: 'money',
    options: { format: 'currency', currency: 'USD', decimals: 0 },
    // With no fraction digits, the input refuses the "." key, so the person pastes the fraction.
    entry: 'pasted',
    text: '12.6',
    value: 13,
  },
  {
    format: 'a file size',
    options: { format: 'fileSize', decimals: 1 },
    entry: 'typed',
    text: '2.26',
    // 2.3 in the default input unit, megabyte, is 2.3 × 1000² bytes.
    value: 2300000,
  },
  {
    format: 'a measurement',
    options: { format: 'unit', unit: 'kilogram', decimals: 2 },
    entry: 'typed',
    text: '1.234',
    value: 1.23,
  },
] as const)(
  '$format with decimals $options.decimals puts $value in the form when $text is $entry',
  async ({ options, entry, text, value }) => {
    const { Provider } = providerWith()
    await render(
      <>
        <p>{text}</p>
        <TestForm values={{ stock: null }}>
          <FieldInput
            field={numberField({ role: 'input', variant: 'input', ...options })}
            name="stock"
          />
        </TestForm>
      </>,
      { wrapper: Provider }
    )

    if (entry === 'pasted') {
      await userEvent.tripleClick(page.getByText(text, { exact: true }))
      await userEvent.copy()
      await userEvent.click(page.getByRole('textbox'))
      await userEvent.paste()
    } else {
      await userEvent.type(page.getByRole('textbox'), text)
    }
    await userEvent.tab()
    await expect
      .element(page.getByTestId('values'))
      .toHaveTextContent(JSON.stringify({ stock: value }))
  }
)

test('a number field steps by 1 with no step', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 2.5 }}>
      <FieldInput field={numberField({ role: 'input', variant: 'input' })} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await page.getByRole('button', { name: 'Increase' }).click()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":3.5}')
})

test('an integer field puts a pasted fraction in the form as a whole number', async () => {
  const { Provider } = providerWith()
  await render(
    <>
      <p>3.7</p>
      <TestForm values={{ stock: null }}>
        <FieldInput
          field={numberField({ role: 'input', variant: 'input', format: 'integer' })}
          name="stock"
        />
      </TestForm>
    </>,
    { wrapper: Provider }
  )

  await userEvent.tripleClick(page.getByText('3.7'))
  await userEvent.copy()
  await userEvent.click(page.getByRole('textbox'))
  await userEvent.paste()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":4}')
})

test('an integer field steps by 1', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 3 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'integer' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await page.getByRole('button', { name: 'Increase' }).click()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":4}')
})

test('an identifier field refuses the decimal mark', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'identifier' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '104.213')

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":104213}')
})

test('an identifier field has no step buttons, and the arrow keys keep its value', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 104213 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'identifier' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('textbox'))
  await userEvent.keyboard('{ArrowUp}')

  await expect.element(page.getByRole('button', { name: 'Increase' })).not.toBeInTheDocument()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":104213}')
})

test('an identifier field shows its value with no group separators', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 104213 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'identifier' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('104213')
})

test('a number field gives min, max and step to the input', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 8 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', min: 0, max: 10, step: 5 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const increase = page.getByRole('button', { name: 'Increase' })
  await increase.click()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":10}')
  await expect.element(increase).toBeDisabled()

  await page.getByRole('button', { name: 'Decrease' }).click()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":5}')
})

test('a number field keeps a typed number outside max with allowOutOfRange', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', max: 10, allowOutOfRange: true })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '25')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":25}')
})

test('a number field pulls a typed number inside max with no allowOutOfRange', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput field={numberField({ role: 'input', variant: 'input', max: 10 })} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '25')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":10}')
})

test('money shows the symbol of its currency before the value in en-US', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 1200 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('1,200.00')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('$')
  await expect.element(page.getByText('$')).toHaveAttribute('data-slot', 'number-input-prefix')
})

test('money with the suffix "/ month" shows the markers "$" and "/ month"', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          suffix: '/ month',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$')).toHaveAttribute('data-slot', 'number-input-prefix')
  await expect
    .element(page.getByText('/ month'))
    .toHaveAttribute('data-slot', 'number-input-suffix')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('$ / month')
})

test('money with the suffix "/ month" puts only the typed amount in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          suffix: '/ month',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '49')

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":49}')
})

test('money with the prefix "approx." shows "approx. $" before the value', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 49 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          prefix: 'approx.',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('approx. $', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
})

test.each([
  { format: undefined, suffix: 'sets', marker: 'sets' },
  { format: 'percent', suffix: 'of budget', marker: '% of budget' },
  { format: 'duration', suffix: 'per week', marker: 'min per week' },
] as const)(
  'a number with the format $format and the suffix "$suffix" shows the marker "$marker"',
  async ({ format, suffix, marker }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stock: null }}>
        <FieldInput
          field={numberField({
            role: 'input',
            variant: 'input',
            suffix,
            ...(format !== undefined && { format }),
          })}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await expect
      .element(page.getByText(marker, { exact: true }))
      .toHaveAttribute('data-slot', 'number-input-suffix')
  }
)

test('an identifier with the prefix "#" shows a fixed "#" before the value', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 104213 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'identifier', prefix: '#' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('#')).toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByRole('textbox')).toHaveValue('104213')
})

test('an identifier with a suffix shows no suffix in the input, as its chip does', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 104213 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'identifier',
          prefix: '#',
          suffix: 'units',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('#')).toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByText('units')).not.toBeInTheDocument()
})

test('money rounds a typed amount to the fraction digits of its currency', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1.234')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1.23}')
})

test('money with minorUnits puts the typed amount in the form in cents', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1200.50')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":120050}')
})

test.each([
  // JPY has no fraction digits, so its input refuses the "." key, and the person pastes a fraction.
  { currency: 'JPY', minorUnits: false, entry: 'pasted', text: '1580.6', value: 1581 },
  { currency: 'KWD', minorUnits: false, entry: 'typed', text: '3.5556', value: 3.556 },
  { currency: 'JPY', minorUnits: true, entry: 'typed', text: '1580', value: 1580 },
  { currency: 'KWD', minorUnits: true, entry: 'typed', text: '3.5', value: 3500 },
] as const)(
  'money in $currency with minorUnits $minorUnits puts $value in the form when $text is $entry',
  async ({ currency, minorUnits, entry, text, value }) => {
    const { Provider } = providerWith()
    await render(
      <>
        <p>{text}</p>
        <TestForm values={{ stock: null }}>
          <FieldInput
            field={numberField({
              role: 'input',
              variant: 'input',
              format: 'currency',
              currency,
              minorUnits,
            })}
            name="stock"
          />
        </TestForm>
      </>,
      { wrapper: Provider }
    )

    if (entry === 'pasted') {
      await userEvent.tripleClick(page.getByText(text, { exact: true }))
      await userEvent.copy()
      await userEvent.click(page.getByRole('textbox'))
      await userEvent.paste()
    } else {
      await userEvent.type(page.getByRole('textbox'), text)
    }
    await userEvent.tab()
    await expect
      .element(page.getByTestId('values'))
      .toHaveTextContent(JSON.stringify({ stock: value }))
  }
)

test('money with minorUnits shows the cents in the form as the amount', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 120050 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('1,200.50')
})

test('money with minorUnits takes max in the unit of the value', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 99950 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
          max: 100000,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const increase = page.getByRole('button', { name: 'Increase' })
  await increase.click()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":100000}')
  await expect.element(increase).toBeDisabled()
})

test('money with no currency edits a plain number and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  await render(
    <TestForm values={{ stock: 12 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'currency' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('12')
  expect(defects).toContainEqual({
    message:
      'money in field "stock" has no currency code of three letters; using a plain number as fallback.',
  })
})

test.each([
  { typed: '14.35', value: 0.1435 },
  { typed: '14.3', value: 0.143 },
  { typed: '42', value: 0.42 },
])('a percent field puts $value in the form when $typed is typed', async ({ typed, value }) => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'percent' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), typed)
  await expect
    .element(page.getByTestId('values'))
    .toHaveTextContent(JSON.stringify({ stock: value }))
})

test('a percent field shows the ratio in the form in percent units', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 0.29 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'percent' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('29')
})

test('a percent field shows a fixed "%" after the value', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 0.42 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'percent' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('%')
  await expect.element(page.getByRole('textbox')).toHaveValue('42')
})

test('a percent field with decimals rounds the shown number and the ratio', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 0.12345 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'percent', decimals: 1 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('12.3')

  await userEvent.clear(input)
  await userEvent.type(input, '14.36')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":0.144}')
})

test('a percent field with max 1 stops Arrow Up at 100', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 0.995 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'percent', max: 1 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await userEvent.click(input)
  await userEvent.keyboard('{ArrowUp}')
  await expect.element(input).toHaveValue('100')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1}')

  await userEvent.keyboard('{ArrowUp}')
  await expect.element(input).toHaveValue('100')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1}')
})

test.each([
  { step: undefined, value: 0.43 },
  { step: 5, value: 0.47 },
])(
  'a percent field with step $step adds it in percent units on Arrow Up',
  async ({ step, value }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stock: 0.42 }}>
        <FieldInput
          field={numberField({
            role: 'input',
            variant: 'input',
            format: 'percent',
            ...(step !== undefined && { step }),
          })}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await userEvent.click(page.getByRole('textbox'))
    await userEvent.keyboard('{ArrowUp}')
    await expect
      .element(page.getByTestId('values'))
      .toHaveTextContent(JSON.stringify({ stock: value }))
  }
)

test('a measurement shows its unit as a fixed marker after the value in en-US', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 2.4 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'unit', unit: 'kilogram' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('2.4')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('kg')
  await expect.element(page.getByText('kg')).toHaveAttribute('data-slot', 'number-input-suffix')
})

test('a measurement puts the typed number in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'unit', unit: 'kilogram' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '2.5')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":2.5}')
})

test('a measurement with no unit edits a plain number and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  await render(
    <TestForm values={{ stock: 2.4 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'unit' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('2.4')
  await expect.element(page.getByRole('textbox')).not.toHaveAccessibleDescription()
  expect(defects).toContainEqual({
    message:
      'a measurement in field "stock" has no unit of Intl.NumberFormat; using a plain number as fallback.',
  })
})

test.each([
  { binary: false, value: 25000000 },
  { binary: true, value: 26214400 },
])(
  'a file size with binary $binary puts $value bytes in the form when 25 is typed',
  async ({ binary, value }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stock: null }}>
        <FieldInput
          field={numberField({ role: 'input', variant: 'input', format: 'fileSize', binary })}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await userEvent.type(page.getByRole('textbox'), '25')
    await expect
      .element(page.getByTestId('values'))
      .toHaveTextContent(JSON.stringify({ stock: value }))
  }
)

test.each([
  { binary: false, value: 25000000 },
  { binary: true, value: 26214400 },
])(
  'a file size with binary $binary shows $value bytes as 25 and a fixed "MB" after it',
  async ({ binary, value }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stock: value }}>
        <FieldInput
          field={numberField({ role: 'input', variant: 'input', format: 'fileSize', binary })}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await expect.element(page.getByRole('textbox')).toHaveValue('25')
    await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('MB')
    await expect.element(page.getByText('MB')).toHaveAttribute('data-slot', 'number-input-suffix')
  }
)

test('a file size edits in its inputUnit', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 1500000000 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          inputUnit: 'gigabyte',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('1.5')
  await expect.element(input).toHaveAccessibleDescription('GB')

  await userEvent.clear(input)
  await userEvent.type(input, '2')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":2000000000}')
})

test('a file size puts whole bytes in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          inputUnit: 'kilobyte',
          binary: true,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1.001')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1025}')
})

test.each([
  { step: undefined, value: 26000000 },
  { step: 5, value: 30000000 },
])('a file size with step $step adds it in its inputUnit on Arrow Up', async ({ step, value }) => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 25000000 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          ...(step !== undefined && { step }),
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('textbox'))
  await userEvent.keyboard('{ArrowUp}')
  await expect
    .element(page.getByTestId('values'))
    .toHaveTextContent(JSON.stringify({ stock: value }))
})

test('a file size takes max in bytes', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 4500000 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'fileSize', max: 5000000 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await userEvent.click(input)
  await userEvent.keyboard('{ArrowUp}')
  await expect.element(input).toHaveValue('5')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":5000000}')
})

test('a file size with an input unit that it does not know edits in megabyte, and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  // A server that the SDK does not build can send a unit that the type refuses.
  const field = {
    ...numberField({ role: 'input', variant: 'input', format: 'fileSize' }),
    inputUnit: 'byte',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <TestForm values={{ stock: 25000000 }}>
      <FieldInput field={field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('25')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('MB')
  expect(defects).toContainEqual({
    message: 'a file size in field "stock" has the input unit "byte"; using megabyte as fallback.',
  })
})

test.each([
  { storedUnit: undefined, value: 5400 },
  { storedUnit: 'millisecond', value: 5_400_000 },
] as const)(
  'a duration with storedUnit $storedUnit puts $value in the form when 90 minutes are typed',
  async ({ storedUnit, value }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stock: null }}>
        <FieldInput
          field={numberField({
            role: 'input',
            variant: 'input',
            format: 'duration',
            ...(storedUnit !== undefined && { storedUnit }),
          })}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await userEvent.type(page.getByRole('textbox'), '90')
    await userEvent.tab()
    await expect.element(page.getByTestId('values')).toHaveTextContent(`{"stock":${value}}`)
  }
)

test.each([
  { storedUnit: undefined, value: 5400 },
  { storedUnit: 'millisecond', value: 5_400_000 },
] as const)(
  'a duration with storedUnit $storedUnit shows $value as 90 and a fixed "min" after it',
  async ({ storedUnit, value }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={{ stock: value }}>
        <FieldInput
          field={numberField({
            role: 'input',
            variant: 'input',
            format: 'duration',
            ...(storedUnit !== undefined && { storedUnit }),
          })}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    const input = page.getByRole('textbox')
    await expect.element(input).toHaveValue('90')
    await expect.element(input).toHaveAccessibleDescription('min')
    await expect.element(page.getByText('min')).toHaveAttribute('data-slot', 'number-input-suffix')
  }
)

test('a duration edits in its inputUnit', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 5400 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'duration',
          inputUnit: 'hour',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('1.5')
  await expect.element(input).toHaveAccessibleDescription('hr')

  await userEvent.clear(input)
  await userEvent.type(input, '2')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":7200}')
})

test('a duration puts a whole stored unit in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'duration' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1.0123')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":61}')
})

test.each([
  { step: undefined, value: 120 },
  { step: 5, value: 360 },
])('a duration with step $step adds it in its inputUnit on Arrow Up', async ({ step, value }) => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 60 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'duration',
          ...(step !== undefined && { step }),
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('textbox'))
  await userEvent.keyboard('{ArrowUp}')
  await expect.element(page.getByTestId('values')).toHaveTextContent(`{"stock":${value}}`)
})

test('a duration takes max in its stored unit', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 3_540_000 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'duration',
          storedUnit: 'millisecond',
          max: 3_600_000,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const increase = page.getByRole('button', { name: 'Increase' })
  await increase.click()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":3600000}')
  await expect.element(page.getByRole('textbox')).toHaveValue('60')
  await expect.element(increase).toBeDisabled()
})

test('a duration with an input unit that it does not know edits in minute, and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  const field = {
    ...numberField({ role: 'input', variant: 'input', format: 'duration' }),
    inputUnit: 'week',
  } as unknown as Extract<Field, { kind: 'number'; role: 'input' }>
  await render(
    <TestForm values={{ stock: 5400 }}>
      <FieldInput field={field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('90')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('min')
  expect(defects).toEqual([
    { message: 'a duration in field "stock" has the input unit "week"; using minute as fallback.' },
  ])
})

test('a percent slider shows the value in the form in the format of the field', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 0.15 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'slider', format: 'percent', min: 0, max: 1 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('15%')).toBeVisible()
  await expect.element(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '15')
})

test('a percent slider steps by step in percent units on Arrow Right', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 0.15 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'slider',
          format: 'percent',
          min: 0,
          max: 1,
          step: 5,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":0.2}')
  await expect.element(page.getByText('20%')).toBeVisible()
})

test('a slider with no value shows an empty value row, and keeps null until a key is pressed', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: null }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'slider', format: 'percent', min: 0, max: 1 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText(/%/)).not.toBeInTheDocument()
  await expect.element(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '0')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":null}')

  await userEvent.keyboard('{ArrowRight}')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":0.01}')
})

test('a slider with a value above max shows the value, and keeps it in the form', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 45 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'slider', min: 0, max: 40 })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('45')).toBeVisible()
  await expect.element(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '40')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":45}')
})

test('a money slider with minorUnits takes its limits in cents, and shows the amount', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 200000 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'slider',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
          min: 0,
          max: 500000,
          step: 100,
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$2,000.00')).toBeVisible()
  const slider = page.getByRole('slider')
  await expect.element(slider).toHaveAttribute('max', '5000')

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":210000}')
})

test('a slider with no max edits with a number input and reports a defect', async () => {
  const { Provider, defects } = providerWith()
  await render(
    <TestForm values={{ stock: 12 }}>
      <FieldInput field={numberField({ role: 'input', variant: 'slider', min: 0 })} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('12')
  expect(defects).toEqual([
    {
      message:
        'the slider of field "stock" has no min or no max; using a number input as fallback.',
    },
  ])
})

test.each([
  {
    control: 'a toggle',
    role: 'switch',
    field: booleanField({ role: 'input', variant: 'toggle' }),
    values: { isPaid: false },
    // The click alone turns an enabled switch on. Space after it would turn it off again.
    keys: undefined,
  },
  {
    control: 'a textarea',
    role: 'textbox',
    field: textField({ role: 'input', variant: 'textarea' }),
    values: { status: 'Locked' },
    keys: ' more',
  },
  {
    control: 'a ranged slider',
    role: 'slider',
    field: numberField({ role: 'input', variant: 'slider', min: 0, max: 40 }),
    values: { stock: 20 },
    keys: '{ArrowRight}',
  },
] as const)(
  '$control that is disabled keeps the form value when the person clicks it and presses keys',
  async ({ role, field, values, keys }) => {
    const { Provider } = providerWith()
    await render(
      <TestForm values={values}>
        <FieldInput field={field} name={field.name} disabled />
      </TestForm>,
      { wrapper: Provider }
    )

    const control = page.getByRole(role)
    await expect.element(control).toBeDisabled()
    await userEvent.click(control, { force: true })
    if (keys !== undefined) {
      await userEvent.keyboard(keys)
    }

    await expect.element(page.getByTestId('values')).toHaveTextContent(JSON.stringify(values))
  }
)
