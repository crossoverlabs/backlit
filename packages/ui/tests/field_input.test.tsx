import type { Field } from '@usebacklit/protocol'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldInput, type FieldInputProps } from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import { TestForm } from './helpers/form.tsx'

test('the checkbox variant edits a boolean field', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ isPaid: true }}>
      <FieldInput
        field={{
          kind: 'boolean',
          name: 'isPaid',
          label: 'Paid',
          role: 'input',
          variant: 'checkbox',
        }}
        name="isPaid"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const checkbox = page.getByRole('checkbox')
  await expect.element(checkbox).toBeChecked()

  await userEvent.click(checkbox)
  await expect.element(checkbox).not.toBeChecked()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":false}')
})

test('the toggle variant uses a switch for a boolean field', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ isPaid: false }}>
      <FieldInput
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'input', variant: 'toggle' }}
        name="isPaid"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const toggle = page.getByRole('switch')
  await userEvent.click(toggle)
  await expect.element(toggle).toBeChecked()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":true}')
})

test('a disabled boolean ignores a click', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ isPaid: false }}>
      <FieldInput
        field={{
          kind: 'boolean',
          name: 'isPaid',
          label: 'Paid',
          role: 'input',
          variant: 'checkbox',
        }}
        name="isPaid"
        disabled
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const checkbox = page.getByRole('checkbox')
  await expect.element(checkbox).toBeDisabled()
  await userEvent.click(checkbox, { force: true })
  await expect.element(checkbox).not.toBeChecked()
})

test('an app can override the input component for a field kind', async () => {
  function YesNoInput({ name }: FieldInputProps) {
    return <span>{`yes or no for ${name}`}</span>
  }
  const { Provider } = createBacklitTestProvider({ components: { booleanInput: YesNoInput } })
  await render(
    <TestForm defaultValues={{ isPaid: false }}>
      <FieldInput
        field={{
          kind: 'boolean',
          name: 'isPaid',
          label: 'Paid',
          role: 'input',
          variant: 'checkbox',
        }}
        name="isPaid"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('yes or no for isPaid', { exact: true })).toBeVisible()
})

test('an unregistered input shows plain text and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  const field = {
    kind: 'rating',
    name: 'score',
    label: 'Score',
    role: 'input',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <TestForm defaultValues={{ score: 3 }}>
      <span>
        <FieldInput field={field} name="score" />
      </span>
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('3', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    { message: 'no input component for field kind "rating". Using the fallback input.' },
  ])
})

test('fallbackInput handles an unknown field kind', async () => {
  const { Provider } = createBacklitTestProvider({
    components: {
      fallbackInput: ({ name }) => <span>{`app fallback for ${name}`}</span>,
    },
  })
  const ratingField = {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'input',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <TestForm defaultValues={{ stars: 4 }}>
      <FieldInput field={ratingField} name="stars" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('app fallback for stars', { exact: true })).toBeVisible()
})

test.each([
  { label: 'null', value: null, text: '' },
  { label: '"hello"', value: 'hello', text: 'hello' },
  { label: '{"a":1}', value: { a: 1 }, text: '{"a":1}' },
])(
  'a kind that ui does not know shows the form value $label as the plain text "$text"',
  async ({ value, text }) => {
    const { Provider } = createBacklitTestProvider()
    const ratingField = {
      kind: 'rating',
      name: 'stars',
      label: 'Stars',
      role: 'input',
    } as unknown as Extract<Field, { role: 'input' }>
    await render(
      <TestForm defaultValues={{ stars: value }}>
        <span data-testid="cell">
          <FieldInput field={ratingField} name="stars" />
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
    field: { kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'input', variant: 'stars' },
    control: 'checkbox',
    slot: 'checkbox',
  },
  {
    kind: 'text',
    field: { kind: 'text', name: 'status', label: 'Status', role: 'input', variant: 'stars' },
    control: 'textbox',
    slot: 'input',
  },
  {
    kind: 'number',
    field: {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      role: 'input',
      min: 0,
      max: 10,
      variant: 'stars',
    },
    control: 'textbox',
    slot: 'number-input-input',
  },
] as const)(
  'a $kind field uses its default control ($slot) for the unknown variant "stars"',
  async ({ field, control, slot }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ isPaid: true, status: 'Ada', stock: 4 }}>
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
  'the "%s" variant treats 1240.5 as a plain number for the unknown rating format',
  async (variant) => {
    const { Provider } = createBacklitTestProvider()
    // A server on a newer protocol can send a variant or a format that the type refuses.
    const field = {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      role: 'input',
      variant,
      format: 'rating',
    } as unknown as Extract<Field, { role: 'input' }>
    await render(
      <TestForm defaultValues={{ stock: 1240.5 }}>
        <FieldInput field={field} name="stock" />
      </TestForm>,
      { wrapper: Provider }
    )

    const input = page.getByRole('textbox')
    await expect.element(input).toHaveValue('1,240.5')
    await expect.element(input).not.toHaveAccessibleDescription()
  }
)

test('the input variant uses a single-line text box', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ status: 'Ada' }}>
      <FieldInput
        field={{ kind: 'text', name: 'status', label: 'Status', role: 'input', variant: 'input' }}
        name="status"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveAttribute('data-slot', 'input')
  await expect.element(input).toHaveValue('Ada')

  await userEvent.type(input, ' Lovelace')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Ada Lovelace"}')
})

test('the textarea variant uses a multiline text box', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ status: '' }}>
      <FieldInput
        field={{
          kind: 'text',
          name: 'status',
          label: 'Status',
          role: 'input',
          variant: 'textarea',
        }}
        name="status"
      />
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ status: null }}>
      <FieldInput
        field={{ kind: 'text', name: 'status', label: 'Status', role: 'input', variant: 'input' }}
        name="status"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('')

  await userEvent.type(input, 'Pro')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Pro"}')
})

test('a disabled text field ignores typing', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ status: 'Locked' }}>
      <FieldInput
        field={{ kind: 'text', name: 'status', label: 'Status', role: 'input', variant: 'input' }}
        name="status"
        disabled
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toBeDisabled()
  await userEvent.type(input, ' more', { skipClick: true })
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"status":"Locked"}')
})

test('typing a number updates the form value', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'input', variant: 'input' }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('')

  await userEvent.type(input, '1.2345')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1.2345}')
})

test('clearing a number field stores null', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 42 }}>
      <FieldInput
        field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'input', variant: 'input' }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const input = page.getByRole('textbox')
  await expect.element(input).toHaveValue('42')

  await userEvent.clear(input)
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":null}')
})

test('a number field with decimals set to 2 rounds 1.234 to 1.23', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          decimals: 2,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1.234')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1.23}')
})

test('money with decimals 0 puts 13 in the form when 12.6 is pasted', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <>
      <p>12.6</p>
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'currency',
            currency: 'USD',
            decimals: 0,
          }}
          name="stock"
        />
      </TestForm>
    </>,
    { wrapper: Provider }
  )

  // Paste the fraction because the input ignores the decimal key when decimals is zero.
  await userEvent.tripleClick(page.getByText('12.6', { exact: true }))
  await userEvent.copy()
  await userEvent.click(page.getByRole('textbox'))
  await userEvent.paste()
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":13}')
})

test.each([
  {
    format: 'a file size',
    options: { format: 'fileSize', decimals: 1 },
    text: '2.26',
    // 2.3 in the default input unit, megabyte, is 2.3 × 1000² bytes.
    value: 2300000,
  },
  {
    format: 'a measurement',
    options: { format: 'unit', unit: 'kilogram', decimals: 2 },
    text: '1.234',
    value: 1.23,
  },
] as const)(
  '$format with decimals $options.decimals puts $value in the form when $text is typed',
  async ({ options, text, value }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            ...options,
          }}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await userEvent.type(page.getByRole('textbox'), text)
    await userEvent.tab()
    await expect
      .element(page.getByTestId('values'))
      .toHaveTextContent(JSON.stringify({ stock: value }))
  }
)

test('a number field defaults to a step of 1', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 2.5 }}>
      <FieldInput
        field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'input', variant: 'input' }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Increase' }))
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":3.5}')
})

test('an integer field stores a pasted fraction as a whole number', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <>
      <p>3.7</p>
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'integer',
          }}
          name="stock"
        />
      </TestForm>
    </>,
    { wrapper: Provider }
  )

  await userEvent.tripleClick(page.getByText('3.7', { exact: true }))
  await userEvent.copy()
  await userEvent.click(page.getByRole('textbox'))
  await userEvent.paste()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":4}')
})

test('an integer field steps by 1', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 3 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'integer',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: 'Increase' }))
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":4}')
})

test('an identifier field rejects the decimal mark', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'identifier',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '104.213')

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":104213}')
})

test('an identifier field hides Increase and ignores Arrow Up', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 104213 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'identifier',
        }}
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 104213 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'identifier',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('104213')
})

test('a number field stops at max and decreases by one step', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 8 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          min: 0,
          max: 10,
          step: 5,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const increase = page.getByRole('button', { name: 'Increase' })
  await userEvent.click(increase)
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":10}')
  await expect.element(increase).toBeDisabled()

  await userEvent.click(page.getByRole('button', { name: 'Decrease' }))
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":5}')
})

test('a number field keeps a typed number outside max with allowOutOfRange', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          max: 10,
          allowOutOfRange: true,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '25')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":25}')
})

test('a number field clamps values above max by default', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          max: 10,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '25')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":10}')
})

test('en-US places the currency symbol before the amount', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 1200 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('1,200.00')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('$')
  await expect
    .element(page.getByText('$', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
})

test('money with the suffix "/ month" shows the markers "$" and "/ month"', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          suffix: '/ month',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('$', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
  await expect
    .element(page.getByText('/ month', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-suffix')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('$ / month')
})

test('the form stores the amount without the "/ month" suffix', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          suffix: '/ month',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '49')

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":49}')
})

test('money with the prefix "approx." shows "approx. $" before the value', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 49 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          prefix: 'approx.',
        }}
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
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            suffix,
            ...(format !== undefined && { format }),
          }}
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 104213 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'identifier',
          prefix: '#',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('#', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByRole('textbox')).toHaveValue('104213')
})

test('an identifier input shows the prefix and omits the suffix', async () => {
  const { Provider } = createBacklitTestProvider()
  // A server that does not use the SDK can send a suffix on an identifier field.
  const field = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'input',
    variant: 'input',
    format: 'identifier',
    prefix: '#',
    suffix: 'units',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <TestForm defaultValues={{ stock: 104213 }}>
      <FieldInput field={field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('#', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByText('units', { exact: true })).not.toBeInTheDocument()
})

test('a currency input rounds the amount to the currency’s precision', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1.234')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1.23}')
})

test('a currency input with minorUnits stores the amount in cents', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '1200.50')
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":120050}')
})

test('money in JPY with minorUnits false puts 1581 in the form when 1580.6 is pasted', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <>
      <p>1580.6</p>
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'currency',
            currency: 'JPY',
            minorUnits: false,
          }}
          name="stock"
        />
      </TestForm>
    </>,
    { wrapper: Provider }
  )

  // Paste the fraction because JPY inputs ignore the decimal key.
  await userEvent.tripleClick(page.getByText('1580.6', { exact: true }))
  await userEvent.copy()
  await userEvent.click(page.getByRole('textbox'))
  await userEvent.paste()
  await userEvent.tab()
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1581}')
})

test.each([
  { currency: 'KWD', minorUnits: false, text: '3.5556', value: 3.556 },
  { currency: 'JPY', minorUnits: true, text: '1580', value: 1580 },
  { currency: 'KWD', minorUnits: true, text: '3.5', value: 3500 },
] as const)(
  'money in $currency with minorUnits $minorUnits puts $value in the form when $text is typed',
  async ({ currency, minorUnits, text, value }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'currency',
            currency,
            minorUnits,
          }}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await userEvent.type(page.getByRole('textbox'), text)
    await userEvent.tab()
    await expect
      .element(page.getByTestId('values'))
      .toHaveTextContent(JSON.stringify({ stock: value }))
  }
)

test('a USD input with minorUnits displays 120050 cents as 1,200.50', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 120050 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('1,200.50')
})

test('a currency input with minorUnits interprets max in minor units', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 99950 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
          max: 100000,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const increase = page.getByRole('button', { name: 'Increase' })
  await userEvent.click(increase)
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":100000}')
  await expect.element(increase).toBeDisabled()
})

test('a missing currency code triggers a plain number input and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 12 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'currency',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('12')
  expect(defects).toEqual([
    {
      message:
        'field "stock" requires a three-letter currency code. Using the plain number format.',
    },
  ])
})

test.each([
  { typed: '14.35', value: 0.1435 },
  { typed: '14.3', value: 0.143 },
  { typed: '42', value: 0.42 },
])('a percent field puts $value in the form when $typed is typed', async ({ typed, value }) => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'percent',
        }}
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

test('a percent input displays the stored ratio 0.29 as 29', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.29 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'percent',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('29')
})

test('a percent field shows a fixed "%" after the value', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.42 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'percent',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('%')
  await expect.element(page.getByRole('textbox')).toHaveValue('42')
})

test('a percent field with decimals rounds the shown number and the ratio', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.12345 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'percent',
          decimals: 1,
        }}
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.995 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'percent',
          max: 1,
        }}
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
])('Arrow Up increases the stored ratio to $value with step $step', async ({ step, value }) => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.42 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'percent',
          ...(step !== undefined && { step }),
        }}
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

test('a measurement shows its unit as a fixed marker after the value in en-US', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 2.4 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'unit',
          unit: 'kilogram',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('2.4')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('kg')
  await expect
    .element(page.getByText('kg', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-suffix')
})

test('the form stores the numeric measurement', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'unit',
          unit: 'kilogram',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.type(page.getByRole('textbox'), '2.5')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":2.5}')
})

test('a missing unit triggers a plain number input and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 2.4 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'unit',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('2.4')
  await expect.element(page.getByRole('textbox')).not.toHaveAccessibleDescription()
  expect(defects).toEqual([
    {
      message:
        'field "stock" requires a unit supported by Intl.NumberFormat. Using the plain number format.',
    },
  ])
})

test.each([
  { binary: false, value: 25000000 },
  { binary: true, value: 26214400 },
])(
  'a file size with binary $binary puts $value bytes in the form when 25 is typed',
  async ({ binary, value }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'fileSize',
            binary,
          }}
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
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: value }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'fileSize',
            binary,
          }}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    await expect.element(page.getByRole('textbox')).toHaveValue('25')
    await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('MB')
    await expect
      .element(page.getByText('MB', { exact: true }))
      .toHaveAttribute('data-slot', 'number-input-suffix')
  }
)

test('a file size input uses the configured inputUnit', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 1500000000 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          inputUnit: 'gigabyte',
        }}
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

test('the form stores a file size in whole bytes', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          inputUnit: 'kilobyte',
          binary: true,
        }}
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 25000000 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          ...(step !== undefined && { step }),
        }}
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

test('a file size input interprets max in bytes', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 4500000 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'fileSize',
          max: 5000000,
        }}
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

test('an unsupported file size unit defaults to megabytes and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  // A server that does not use the SDK can send an unsupported input unit.
  const field = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'input',
    variant: 'input',
    format: 'fileSize',
    inputUnit: 'byte',
  } as unknown as Extract<Field, { role: 'input' }>
  await render(
    <TestForm defaultValues={{ stock: 25000000 }}>
      <FieldInput field={field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('25')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('MB')
  expect(defects).toEqual([
    {
      message: 'field "stock" does not support the input unit "byte". Using megabytes.',
    },
  ])
})

test.each([
  { storedUnit: undefined, value: 5400 },
  { storedUnit: 'millisecond', value: 5_400_000 },
] as const)(
  'a duration with storedUnit $storedUnit puts $value in the form when 90 minutes are typed',
  async ({ storedUnit, value }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: null }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'duration',
            ...(storedUnit !== undefined && { storedUnit }),
          }}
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
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={{ stock: value }}>
        <FieldInput
          field={{
            kind: 'number',
            name: 'stock',
            label: 'Stock',
            role: 'input',
            variant: 'input',
            format: 'duration',
            ...(storedUnit !== undefined && { storedUnit }),
          }}
          name="stock"
        />
      </TestForm>,
      { wrapper: Provider }
    )

    const input = page.getByRole('textbox')
    await expect.element(input).toHaveValue('90')
    await expect.element(input).toHaveAccessibleDescription('min')
    await expect
      .element(page.getByText('min', { exact: true }))
      .toHaveAttribute('data-slot', 'number-input-suffix')
  }
)

test('a duration input uses the configured inputUnit', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 5400 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'duration',
          inputUnit: 'hour',
        }}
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

test('the form stores a duration rounded to the nearest stored unit', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'duration',
        }}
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 60 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'duration',
          ...(step !== undefined && { step }),
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('textbox'))
  await userEvent.keyboard('{ArrowUp}')
  await expect.element(page.getByTestId('values')).toHaveTextContent(`{"stock":${value}}`)
})

test('a duration input interprets max in the stored unit', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 3_540_000 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'duration',
          storedUnit: 'millisecond',
          max: 3_600_000,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const increase = page.getByRole('button', { name: 'Increase' })
  await userEvent.click(increase)
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":3600000}')
  await expect.element(page.getByRole('textbox')).toHaveValue('60')
  await expect.element(increase).toBeDisabled()
})

test('an unsupported duration input unit defaults to minutes and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  const field = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'input',
    variant: 'input',
    format: 'duration',
    inputUnit: 'week',
  } as unknown as Extract<Field, { kind: 'number'; role: 'input' }>
  await render(
    <TestForm defaultValues={{ stock: 5400 }}>
      <FieldInput field={field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('90')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('min')
  expect(defects).toEqual([
    { message: 'field "stock" does not support the input unit "week". Using minutes.' },
  ])
})

test('a percent slider displays the stored ratio as a percentage', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.15 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'slider',
          format: 'percent',
          min: 0,
          max: 1,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('15%', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '15')
})

test('Arrow Right increases the slider from 15% to 20% when step is 5', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 0.15 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'slider',
          format: 'percent',
          min: 0,
          max: 1,
          step: 5,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":0.2}')
  await expect.element(page.getByText('20%', { exact: true })).toBeVisible()
})

test('an empty slider shows no value and keeps null until the user moves the thumb', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: null }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'slider',
          format: 'percent',
          min: 0,
          max: 1,
        }}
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
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 45 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'slider',
          min: 0,
          max: 40,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('45', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '40')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":45}')
})

test('a currency slider with minorUnits uses limits in cents and displays the amount', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 200000 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'slider',
          format: 'currency',
          currency: 'USD',
          minorUnits: true,
          min: 0,
          max: 500000,
          step: 100,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$2,000.00', { exact: true })).toBeVisible()
  const slider = page.getByRole('slider')
  await expect.element(slider).toHaveAttribute('max', '5000')

  await userEvent.tab()
  await userEvent.keyboard('{ArrowRight}')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":210000}')
})

test('a slider without max falls back to a number input and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 12 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'slider',
          min: 0,
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('12')
  expect(defects).toEqual([
    {
      message: 'the slider for "stock" requires both min and max. Using a number input.',
    },
  ])
})

test('a toggle leaves the form value unchanged when disabled', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ isPaid: false }}>
      <FieldInput
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'input', variant: 'toggle' }}
        name="isPaid"
        disabled
      />
    </TestForm>,
    { wrapper: Provider }
  )

  const control = page.getByRole('switch')
  await expect.element(control).toBeDisabled()
  await userEvent.click(control, { force: true })

  await expect.element(page.getByTestId('values')).toHaveTextContent('{"isPaid":false}')
})

test.each([
  {
    control: 'a textarea',
    role: 'textbox',
    field: { kind: 'text', name: 'status', label: 'Status', role: 'input', variant: 'textarea' },
    values: { status: 'Locked' },
    keys: ' more',
  },
  {
    control: 'a ranged slider',
    role: 'slider',
    field: {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      role: 'input',
      variant: 'slider',
      min: 0,
      max: 40,
    },
    values: { stock: 20 },
    keys: '{ArrowRight}',
  },
] as const)(
  '$control leaves the form value unchanged when disabled',
  async ({ role, field, values, keys }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <TestForm defaultValues={values}>
        <FieldInput field={field} name={field.name} disabled />
      </TestForm>,
      { wrapper: Provider }
    )

    const control = page.getByRole(role)
    await expect.element(control).toBeDisabled()
    await userEvent.click(control, { force: true })
    await userEvent.keyboard(keys)

    await expect.element(page.getByTestId('values')).toHaveTextContent(JSON.stringify(values))
  }
)

test('a currency slider with an invalid currency code falls back to plain number formatting with one defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ price: 25 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'price',
          label: 'Price',
          format: 'currency',
          currency: 'INVALID',
          role: 'input',
          variant: 'slider',
          min: 0,
          max: 100,
        }}
        name="price"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('25', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    {
      message:
        'field "price" requires a three-letter currency code. Using the plain number format.',
    },
  ])
})

test('a unit slider with an unsupported unit falls back to plain number formatting with one defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ weight: 40 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'weight',
          label: 'Weight',
          format: 'unit',
          unit: 'furlong' as unknown as 'kilogram',
          role: 'input',
          variant: 'slider',
          min: 0,
          max: 100,
        }}
        name="weight"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('40', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    {
      message:
        'field "weight" requires a unit supported by Intl.NumberFormat. Using the plain number format.',
    },
  ])
})
