import type { BooleanField, Field, NumberUnit } from '@usebacklit/protocol'
import { expect, onTestFinished, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import {
  BacklitProvider,
  builtinComponents,
  E_MISSING_BACKLIT_PROVIDER,
  FieldValue,
  type FieldValueProps,
} from '../src/main.ts'
import { createMemoryRouter } from '../src/routers/memory_router.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/icon_variant.ts'
import type {} from './helpers/print_role.ts'
import { elementBySlot } from './helpers/slots.ts'

test.each([
  { value: true, name: 'Yes' },
  { value: false, name: 'No' },
])('the check variant labels $value as "$name"', async ({ value, name }) => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'summary', variant: 'check' }}
      value={value}
    />,
    { wrapper: Provider }
  )
  await expect.element(page.getByRole('img', { name })).toBeVisible()
})

test.each(['summary', 'detail'] as const)(
  'a boolean in the %s role with the badge variant shows a badge',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role, variant: 'badge' }}
        value={true}
      />,
      { wrapper: Provider }
    )
    await expect
      .element(page.getByText('Yes', { exact: true }))
      .toHaveAttribute('data-slot', 'badge')
  }
)

test.each(['summary', 'detail'] as const)(
  'a true boolean in the %s role with the badge variant shows a badge in the success tone',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role, variant: 'badge' }}
        value={true}
      />,
      { wrapper: Provider }
    )
    await expect
      .element(page.getByText('Yes', { exact: true }))
      .toHaveAttribute('data-tone', 'success')
  }
)

test.each(['summary', 'detail'] as const)(
  'a false boolean in the %s role with the badge variant shows a badge in the neutral tone',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role, variant: 'badge' }}
        value={false}
      />,
      { wrapper: Provider }
    )
    await expect
      .element(page.getByText('No', { exact: true }))
      .toHaveAttribute('data-tone', 'neutral')
  }
)

test('a field in the detail role uses the detail component', async () => {
  const { Provider } = createBacklitTestProvider({
    components: {
      booleanDetail: () => <span>detail component</span>,
    },
  })
  await render(
    <FieldValue
      field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'detail', variant: 'check' }}
      value={true}
    />,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('detail component', { exact: true })).toBeVisible()
})

test.each(['summary', 'detail'] as const)(
  'a boolean in the %s role with no value shows nothing',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <span data-testid="cell">
        <FieldValue
          field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role, variant: 'check' }}
          value={null}
        />
      </span>,
      { wrapper: Provider }
    )
    await expect.element(page.getByTestId('cell')).toBeEmptyDOMElement()
  }
)

test.each(['summary', 'detail'] as const)(
  'a boolean in the %s role with the variant "stars" that ui does not know shows a check mark',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    // A server on a newer protocol can send a variant that the type refuses.
    const field = {
      kind: 'boolean',
      name: 'isPaid',
      label: 'Paid',
      role,
      variant: 'stars',
    } as unknown as Exclude<Field, { role: 'input' }>
    await render(<FieldValue field={field} value={true} />, { wrapper: Provider })

    await expect.element(page.getByRole('img', { name: 'Yes' })).toBeVisible()
  }
)

test.each([
  { role: 'summary', variant: 'sparkline', format: undefined },
  { role: 'detail', variant: 'sparkline', format: undefined },
  { role: 'summary', variant: 'plain', format: 'rating' },
  { role: 'detail', variant: 'plain', format: 'rating' },
] as const)(
  'a number in the $role role with the variant "$variant" and the format $format shows 1240.5 as the plain number "1,240.5"',
  async ({ role, variant, format }) => {
    const { Provider } = createBacklitTestProvider()
    // A server on a newer protocol can send a variant or a format that the type refuses.
    const field = {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      role,
      variant,
      ...(format !== undefined && { format }),
    } as unknown as Exclude<Field, { role: 'input' }>
    await render(<FieldValue field={field} value={1240.5} />, { wrapper: Provider })

    await expect.element(page.getByText('1,240.5', { exact: true })).toBeVisible()
    await expect.element(page.getByRole('meter')).not.toBeInTheDocument()
  }
)

test.each(['summary', 'detail'] as const)(
  'a text in the %s role with the variant "marquee" that ui does not know shows plain text',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    // A server on a newer protocol can send a variant that the type refuses.
    const field = {
      kind: 'text',
      name: 'status',
      label: 'Status',
      role,
      variant: 'marquee',
    } as unknown as Exclude<Field, { role: 'input' }>
    await render(<FieldValue field={field} value="Active" />, { wrapper: Provider })

    const text = page.getByText('Active', { exact: true })
    await expect.element(text).toHaveAttribute('data-slot', 'text-value')
  }
)

test('an app replaces one component and keeps the others', async () => {
  const { Provider } = createBacklitTestProvider({
    components: {
      booleanSummary: () => <span>custom summary</span>,
    },
  })
  await render(
    <>
      <FieldValue
        field={{
          kind: 'boolean',
          name: 'isPaid',
          label: 'Paid',
          role: 'summary',
          variant: 'check',
        }}
        value={true}
      />
      <FieldValue
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'detail', variant: 'check' }}
        value={true}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('custom summary', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('img', { name: 'Yes' })).toBeVisible()
})

test('an app adds a variant and hands the other variants to the built-in component', async () => {
  const BuiltinBooleanSummary = builtinComponents.booleanSummary
  function BooleanSummary(props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    if (props.field.variant === 'icon') {
      return <span>paid icon</span>
    }
    return <BuiltinBooleanSummary {...props} />
  }

  const { Provider } = createBacklitTestProvider({
    components: { booleanSummary: BooleanSummary },
  })
  await render(
    <>
      <FieldValue
        field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'summary', variant: 'icon' }}
        value={true}
      />
      <FieldValue
        field={{
          kind: 'boolean',
          name: 'isPaid',
          label: 'Paid',
          role: 'summary',
          variant: 'badge',
        }}
        value={true}
      />
    </>,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('paid icon', { exact: true })).toBeVisible()
  await expect.element(page.getByText('Yes', { exact: true })).toHaveAttribute('data-slot', 'badge')
})

test('an unregistered role displays plain text and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'boolean', name: 'isPaid', label: 'Paid', role: 'print' }}
      value={true}
    />,
    { wrapper: Provider }
  )
  await expect.element(page.getByText('true', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    {
      message:
        'no component for role "print" and field kind "boolean". Using the fallback value component.',
    },
  ])
})

test('an unregistered field kind displays plain text and reports a defect', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  const field = {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'summary',
  } as unknown as Exclude<Field, { role: 'input' }>
  await render(<FieldValue field={field} value={4} />, { wrapper: Provider })
  await expect.element(page.getByText('4', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    {
      message:
        'no component for role "summary" and field kind "rating". Using the fallback value component.',
    },
  ])
})

test('fallbackValue handles an unknown field kind', async () => {
  const { Provider } = createBacklitTestProvider({
    components: {
      fallbackValue: ({ value }) => <span>{`app fallback for ${String(value)}`}</span>,
    },
  })
  const ratingField = {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'summary',
  } as unknown as Exclude<Field, { role: 'input' }>
  await render(<FieldValue field={ratingField} value={4} />, { wrapper: Provider })

  await expect.element(page.getByText('app fallback for 4', { exact: true })).toBeVisible()
})

test.each([
  { label: 'null', value: null, text: '' },
  { label: '"hello"', value: 'hello', text: 'hello' },
  { label: '{"a":1}', value: { a: 1 }, text: '{"a":1}' },
])(
  'a kind that ui does not know shows the value $label as the plain text "$text"',
  async ({ value, text }) => {
    const { Provider } = createBacklitTestProvider()
    const ratingField = {
      kind: 'rating',
      name: 'stars',
      label: 'Stars',
      role: 'summary',
    } as unknown as Exclude<Field, { role: 'input' }>
    await render(
      <span data-testid="cell">
        <FieldValue field={ratingField} value={value} />
      </span>,
      { wrapper: Provider }
    )

    await expect.element(page.getByTestId('cell')).toHaveTextContent(text)
  }
)

test('the default provider warns only once for an unknown field kind across renders', async () => {
  const warnings: unknown[] = []
  const originalWarn = console.warn
  console.warn = (message: unknown) => {
    warnings.push(message)
  }
  onTestFinished(() => {
    console.warn = originalWarn
  })
  const ratingField = {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'summary',
  } as unknown as Exclude<Field, { role: 'input' }>
  const router = createMemoryRouter('/')
  const { rerender } = await render(
    <BacklitProvider router={router} endpoint="/backlit">
      <FieldValue key="first" field={ratingField} value={4} />
    </BacklitProvider>
  )
  await expect.element(page.getByText('4', { exact: true })).toBeVisible()

  // A new key mounts a new field, so only the reporter of the provider can drop the second warning.
  await rerender(
    <BacklitProvider router={router} endpoint="/backlit">
      <FieldValue key="second" field={ratingField} value={5} />
    </BacklitProvider>
  )
  await expect.element(page.getByText('5', { exact: true })).toBeVisible()

  expect(warnings).toEqual([
    '[backlit] no component for role "summary" and field kind "rating". Using the fallback value component.',
  ])
})

test('a field value outside a provider throws', async () => {
  await expect(
    render(
      <FieldValue
        field={{
          kind: 'boolean',
          name: 'isPaid',
          label: 'Paid',
          role: 'summary',
          variant: 'check',
        }}
        value={true}
      />
    )
  ).rejects.toThrow(E_MISSING_BACKLIT_PROVIDER)
})

test('a plain text field in summary keeps the full text in a narrow box', async () => {
  const { Provider } = createBacklitTestProvider()
  const longText = 'A long customer note that stays on one line in a summary view'
  await render(
    <div style={{ width: '120px' }}>
      <FieldValue
        field={{ kind: 'text', name: 'status', label: 'Status', role: 'summary', variant: 'plain' }}
        value={longText}
      />
    </div>,
    { wrapper: Provider }
  )

  const element = page.getByText(longText, { exact: true })
  await expect.element(element).toHaveTextContent(longText)
  await expect.element(element).toHaveClass('cn-text-value-lines-line')
})

test('a plain text field in detail keeps line breaks', async () => {
  const { Provider } = createBacklitTestProvider()
  const multiline = 'First line\nSecond line'
  await render(
    <FieldValue
      field={{ kind: 'text', name: 'status', label: 'Status', role: 'detail', variant: 'plain' }}
      value={multiline}
    />,
    { wrapper: Provider }
  )

  const element = page.getByText(multiline)
  await expect.element(element).toHaveTextContent(multiline, { normalizeWhitespace: false })
  await expect.element(element).toHaveClass('cn-text-value-lines-full')
})

test('a text badge uses the record tone over the field tone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'text',
        name: 'status',
        label: 'Status',
        role: 'summary',
        variant: 'badge',
        tone: 'info',
      }}
      value={{ value: 'Overdue', tone: 'danger' }}
    />,
    { wrapper: Provider }
  )

  const badge = page.getByText('Overdue', { exact: true })
  await expect.element(badge).toHaveAttribute('data-slot', 'badge')
  await expect.element(badge).toHaveAttribute('data-tone', 'danger')
})

test('a text badge defaults to the field tone or neutral', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <>
      <FieldValue
        field={{
          kind: 'text',
          name: 'status',
          label: 'Status',
          role: 'summary',
          variant: 'badge',
          tone: 'success',
        }}
        value="Active"
      />
      <FieldValue
        field={{ kind: 'text', name: 'status', label: 'Status', role: 'detail', variant: 'badge' }}
        value="Draft"
      />
    </>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('Active', { exact: true }))
    .toHaveAttribute('data-tone', 'success')
  await expect
    .element(page.getByText('Draft', { exact: true }))
    .toHaveAttribute('data-tone', 'neutral')
})

test('a text indicator uses the record tone over the field tone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'text',
        name: 'status',
        label: 'Status',
        role: 'summary',
        variant: 'indicator',
        tone: 'info',
      }}
      value={{ value: 'Failed', tone: 'danger' }}
    />,
    { wrapper: Provider }
  )

  // beacon-allow ui/testing.md: an indicator has no role and no name for a locator of `page`, and `data-slot` is its stable hook (decision 0005)
  const root = page
    .getByText('Failed', { exact: true })
    .element()
    .closest<HTMLElement>('[data-slot="indicator"]')
  await expect.element(root).toHaveAttribute('data-slot', 'indicator')
  await expect.element(root).toHaveAttribute('data-tone', 'danger')
})

test('a text indicator defaults to the field tone or neutral', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <>
      <FieldValue
        field={{
          kind: 'text',
          name: 'status',
          label: 'Status',
          role: 'summary',
          variant: 'indicator',
          tone: 'warning',
        }}
        value="Pending"
      />
      <FieldValue
        field={{
          kind: 'text',
          name: 'status',
          label: 'Status',
          role: 'detail',
          variant: 'indicator',
        }}
        value="Queued"
      />
    </>,
    { wrapper: Provider }
  )

  // beacon-allow ui/testing.md: an indicator has no role and no name for a locator of `page`, and `data-slot` is its stable hook (decision 0005)
  const pendingRoot = page
    .getByText('Pending', { exact: true })
    .element()
    .closest<HTMLElement>('[data-slot="indicator"]')
  // beacon-allow ui/testing.md: an indicator has no role and no name for a locator of `page`, and `data-slot` is its stable hook (decision 0005)
  const queuedRoot = page
    .getByText('Queued', { exact: true })
    .element()
    .closest<HTMLElement>('[data-slot="indicator"]')
  await expect.element(pendingRoot).toHaveAttribute('data-tone', 'warning')
  await expect.element(queuedRoot).toHaveAttribute('data-tone', 'neutral')
})

test('a text field with no value shows nothing', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <span data-testid="cell">
      <FieldValue
        field={{ kind: 'text', name: 'status', label: 'Status', role: 'summary', variant: 'badge' }}
        value={null}
      />
    </span>,
    { wrapper: Provider }
  )
  await expect.element(page.getByTestId('cell')).toBeEmptyDOMElement()
})

test.each([
  {
    role: 'summary',
    field: { kind: 'number', name: 'stock', label: 'Stock', role: 'summary', variant: 'plain' },
    value: 1240.5,
    text: '1,240.5',
  },
  {
    role: 'detail',
    field: { kind: 'number', name: 'stock', label: 'Stock', role: 'detail', variant: 'plain' },
    value: -3,
    text: '-3',
  },
  {
    role: 'summary',
    field: { kind: 'number', name: 'stock', label: 'Stock', role: 'summary', variant: 'plain' },
    value: 0,
    text: '0',
  },
] as const)(
  'a number in the $role role shows $value as "$text"',
  async ({ field, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(<FieldValue field={field} value={value} />, { wrapper: Provider })

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test('a number with decimals on the field fixes its fraction digits', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        decimals: 2,
      }}
      value={3}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('3.00', { exact: true })).toBeVisible()
})

test('record-specific decimals override the field setting', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        decimals: 0,
      }}
      value={{ value: 1.5, decimals: 2 }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('1.50', { exact: true })).toBeVisible()
})

test.each(['summary', 'detail'] as const)(
  'an integer in the %s role shows 3.7 rounded as "4"',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'integer',
        }}
        value={3.7}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText('4', { exact: true })).toBeVisible()
  }
)

test('a number with no value shows a dash', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'summary', variant: 'plain' }}
      value={null}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test.each(['summary', 'detail'] as const)(
  'an identifier in the %s role shows 104213 as a chip with no group separators',
  async (role) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'identifier',
        }}
        value={104213}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByRole('button', { name: '104213' })).toBeVisible()
  }
)

test('an identifier with no value shows a dash', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'identifier',
      }}
      value={null}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('button')).not.toBeInTheDocument()
})

test.each([
  { role: 'summary', value: 1200, currency: 'USD', text: '$1,200.00' },
  { role: 'detail', value: 1200, currency: 'USD', text: '$1,200.00' },
  { role: 'summary', value: 15800, currency: 'JPY', text: '¥15,800' },
  { role: 'detail', value: 3.5, currency: 'KWD', text: 'KWD 3.500' },
  { role: 'summary', value: 1, currency: 'USX', text: 'USX 1.00' },
] as const)(
  'money in the $role role shows $value $currency as "$text"',
  async ({ role, value, currency, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'currency',
          currency,
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test('a USD field with minorUnits displays 120050 cents as "$1,200.50"', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'currency',
        currency: 'USD',
        minorUnits: true,
      }}
      value={120050}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$1,200.50', { exact: true })).toBeVisible()
})

test('the record currency overrides the field currency', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        format: 'currency',
        currency: 'USD',
      }}
      value={{ value: 940, currency: 'EUR' }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('€940.00', { exact: true })).toBeVisible()
})

test('money with decimals fixes its fraction digits', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'currency',
        currency: 'USD',
        decimals: 0,
      }}
      value={1200.4}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$1,200', { exact: true })).toBeVisible()
})

test.each([{ currency: undefined }, { currency: 'US' }])(
  'money with the currency $currency shows a dash and reports a defect',
  async ({ currency }) => {
    const { Provider, defects } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'plain',
          format: 'currency',
          ...(currency !== undefined && { currency }),
        }}
        value={1200}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText('—', { exact: true })).toBeVisible()
    expect(defects).toEqual([
      {
        message: 'field "stock" requires a three-letter currency code. Showing "—".',
      },
    ])
  }
)

test.each([
  { role: 'summary', decimals: undefined, value: 0.0342, text: '3.4%' },
  { role: 'detail', decimals: undefined, value: 0.42, text: '42%' },
  { role: 'summary', decimals: 2, value: 0.0342, text: '3.42%' },
  { role: 'detail', decimals: 2, value: 0.04, text: '4.00%' },
] as const)(
  'a percentage in the $role role with decimals $decimals shows $value as "$text"',
  async ({ role, decimals, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'percent',
          ...(decimals !== undefined && { decimals }),
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test.each([
  { role: 'summary', value: 2.4, unit: 'kilogram', text: '2.4 kg' },
  { role: 'detail', value: 2.4, unit: 'kilogram', text: '2.4 kg' },
  { role: 'summary', value: 88, unit: 'kilometer-per-hour', text: '88 km/h' },
  { role: 'detail', value: 1840, unit: 'millisecond', text: '1,840 ms' },
] as const)(
  'a measurement in the $role role shows $value $unit as "$text"',
  async ({ role, value, unit, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'unit',
          unit,
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test('the record unit overrides the field unit', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'unit',
        unit: 'kilogram',
      }}
      value={{ value: 5, unit: 'pound' }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('5 lb', { exact: true })).toBeVisible()
})

test('a measurement with decimals fixes its fraction digits', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        format: 'unit',
        unit: 'kilogram',
        decimals: 2,
      }}
      value={2.4}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('2.40 kg', { exact: true })).toBeVisible()
})

test.each([{ unit: undefined }, { unit: 'kgs' }])(
  'a measurement with the unit $unit shows a dash and reports a defect',
  async ({ unit }) => {
    const { Provider, defects } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'plain',
          format: 'unit',
          // A node from another server can give any name.
          ...(unit !== undefined && { unit: unit as NumberUnit }),
        }}
        value={2.4}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText('—', { exact: true })).toBeVisible()
    expect(defects).toEqual([
      {
        message: 'field "stock" requires a unit supported by Intl.NumberFormat. Showing "—".',
      },
    ])
  }
)

test.each([
  { role: 'summary', value: 2450000, text: '2.45 MB' },
  { role: 'detail', value: 2450000, text: '2.45 MB' },
  { role: 'summary', value: 318000, text: '318 kB' },
  { role: 'detail', value: 512, text: '512 byte' },
  { role: 'summary', value: 12300000000, text: '12.3 GB' },
  { role: 'summary', value: 0, text: '0 byte' },
  { role: 'summary', value: -2450000, text: '-2.45 MB' },
  { role: 'summary', value: 1.5e18, text: '1,500 PB' },
] as const)(
  'a file size in the $role role shows $value as "$text"',
  async ({ role, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'fileSize',
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test.each([
  { decimals: undefined, value: 999999, text: '1 MB' },
  { decimals: 2, value: 999999, text: '1.00 MB' },
  { decimals: 1, value: 318000, text: '318.0 kB' },
])(
  'a file size with decimals $decimals shows $value as "$text"',
  async ({ decimals, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'plain',
          format: 'fileSize',
          ...(decimals !== undefined && { decimals }),
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test.each([
  { value: 2450000, text: '2.34 MB' },
  { value: 1024000, text: '0.977 MB' },
])('a binary file size shows $value as "$text"', async ({ value, text }) => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'fileSize',
        binary: true,
      }}
      value={value}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText(text, { exact: true })).toBeVisible()
})

test('a file size uses the record’s binary setting', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'fileSize',
      }}
      value={{ value: 2450000, binary: true }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('2.34 MB', { exact: true })).toBeVisible()
})

test('a summary bar shows only the meter until its tooltip reveals the percentage and count', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'bar',
        format: 'currency',
        currency: 'USD',
        max: 10000,
      }}
      value={4200}
    />,
    { wrapper: Provider }
  )

  const meter = page.getByRole('meter', { name: 'Stock' })
  await expect.element(meter).toHaveAttribute('aria-valuetext', '42%')
  await expect.element(page.getByText('42%', { exact: true })).not.toBeInTheDocument()

  await userEvent.hover(meter)

  await expect.element(page.getByText('42% · $4,200.00 / $10,000.00')).toBeVisible()
})

test('a bar in the summary role shows its tooltip "42% · $4,200.00 / $10,000.00" on keyboard focus', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'bar',
        format: 'currency',
        currency: 'USD',
        max: 10000,
      }}
      value={4200}
    />,
    { wrapper: Provider }
  )

  await userEvent.tab()

  await expect.element(page.getByRole('meter', { name: 'Stock' })).toHaveFocus()
  await expect.element(page.getByText('42% · $4,200.00 / $10,000.00')).toBeVisible()
})

test('a bar in the detail role shows the percentage and the count', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        format: 'currency',
        currency: 'USD',
        max: 10000,
      }}
      value={4200}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('meter', { name: 'Stock' })).toBeVisible()
  await expect.element(page.getByText('42%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('$4,200.00 / $10,000.00', { exact: true })).toBeVisible()
})

test('a value above max fills the meter without clipping the displayed numbers', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 12480,
      }}
      value={13100}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByRole('meter', { name: 'Stock' }))
    .toHaveAttribute('aria-valuetext', '100%')
  await expect.element(page.getByText('105%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('13,100 / 12,480', { exact: true })).toBeVisible()
})

test('a negative value leaves the meter empty without clipping the displayed numbers', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 10000,
      }}
      value={-500}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByRole('meter', { name: 'Stock' }))
    .toHaveAttribute('aria-valuetext', '0%')
  await expect.element(page.getByText('-5%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('-500 / 10,000', { exact: true })).toBeVisible()
})

test.each([
  { max: 0, count: '4,200 / 0' },
  { max: undefined, count: '4,200 / —' },
])(
  'a bar in the detail role with max $max leaves the meter empty, and the text shows only "$count"',
  async ({ max, count }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'detail',
          variant: 'bar',
          ...(max !== undefined && { max }),
        }}
        value={4200}
      />,
      { wrapper: Provider }
    )

    await expect
      .element(page.getByRole('meter', { name: 'Stock' }))
      .toHaveAttribute('aria-valuetext', '0%')
    await expect.element(page.getByText(count, { exact: true })).toBeVisible()
    await expect.element(page.getByText(/%/)).not.toBeInTheDocument()
  }
)

test.each([
  { max: 0, count: '4,200 / 0' },
  { max: undefined, count: '4,200 / —' },
])(
  'a bar in the summary role with max $max leaves the meter empty, and its tooltip shows only "$count"',
  async ({ max, count }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'bar',
          ...(max !== undefined && { max }),
        }}
        value={4200}
      />,
      { wrapper: Provider }
    )
    const meter = page.getByRole('meter', { name: 'Stock' })
    await expect.element(meter).toHaveAttribute('aria-valuetext', '0%')

    await userEvent.hover(meter)

    await expect.element(page.getByText(count, { exact: true })).toBeVisible()
    await expect.element(page.getByText(/·|%/)).not.toBeInTheDocument()
  }
)

test('a bar with decimals set to 2 shows 33% and a count of 1.00 / 3.00', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 3,
        decimals: 2,
      }}
      value={1}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('33%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('1.00 / 3.00', { exact: true })).toBeVisible()
})

test('a percentage in a bar in the summary role shows the percentage alone in its tooltip', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'bar',
        format: 'percent',
        max: 1,
      }}
      value={0.42}
    />,
    { wrapper: Provider }
  )

  await userEvent.hover(page.getByRole('meter', { name: 'Stock' }))

  await expect.element(page.getByText('42%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('/')).not.toBeInTheDocument()
})

test('a percentage in a bar in the detail role shows the percentage alone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        format: 'percent',
        max: 1,
      }}
      value={0.42}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('42%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('/')).not.toBeInTheDocument()
})

test('the record maximum overrides the field maximum', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 1000,
      }}
      value={{ value: 42, max: 100 }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('42%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('42 / 100', { exact: true })).toBeVisible()
})

test('a file size bar formats the count as a file size', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        format: 'fileSize',
        max: 5000000,
      }}
      value={2340000}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('meter', { name: 'Stock' })).toBeVisible()
  await expect.element(page.getByText('47%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('2.34 MB / 5 MB', { exact: true })).toBeVisible()
})

test('a bar with no value shows a dash and no meter', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'bar',
        max: 10,
      }}
      value={null}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
  await expect.element(page.getByRole('meter')).not.toBeInTheDocument()
})

test.each([
  { role: 'summary', value: 187_450, text: '2d 4h 4m 10s' },
  { role: 'detail', value: 187_450, text: '2d 4h 4m 10s' },
  { role: 'summary', value: 0, text: '0s' },
  { role: 'summary', value: 93_600, text: '1d 2h' },
  { role: 'detail', value: 10.5, text: '11s' },
  { role: 'summary', value: -5400, text: '-1h 30m' },
] as const)(
  'a duration in the $role role shows $value as "$text"',
  async ({ role, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role,
          variant: 'plain',
          format: 'duration',
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test.each([
  { value: 1500, text: '1s 500ms' },
  { value: 1500.4, text: '1s 500ms' },
  { value: 187_450_000, text: '2d 4h 4m 10s' },
  { value: 0, text: '0s' },
])('a duration with storedUnit millisecond shows $value as "$text"', async ({ value, text }) => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'duration',
        storedUnit: 'millisecond',
      }}
      value={value}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText(text, { exact: true })).toBeVisible()
})

test('a duration in seconds shows no milliseconds', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'duration',
      }}
      value={1.4}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('1s', { exact: true })).toBeVisible()
})

test('a duration uses the record’s storedUnit', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        format: 'duration',
      }}
      value={{ value: 1500, storedUnit: 'millisecond' }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('1s 500ms', { exact: true })).toBeVisible()
})

test('a duration with no value shows a dash', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'duration',
      }}
      value={null}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test.each([
  { value: 1248930, format: undefined, currency: undefined, text: '1.2M' },
  { value: 12480, format: 'currency', currency: 'USD', text: '$12.5K' },
  { value: 1234.5, format: 'percent', currency: undefined, text: '123.5K%' },
  { value: 12480, format: 'integer', currency: undefined, text: '12.5K' },
] as const)(
  'a compact $format number in the summary role shows $value as "$text"',
  async ({ value, format, currency, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'compact',
          ...(format !== undefined && { format }),
          ...(currency !== undefined && { currency }),
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test.each([
  { value: 1248930, format: undefined, currency: undefined, text: '1.2M', full: '1,248,930' },
  { value: 12480, format: 'currency', currency: 'USD', text: '$12.5K', full: '$12,480.00' },
] as const)(
  'a compact number in the summary role shows its full value $full in a tooltip on hover',
  async ({ value, format, currency, text, full }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'compact',
          ...(format !== undefined && { format }),
          ...(currency !== undefined && { currency }),
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await userEvent.hover(page.getByText(text, { exact: true }))

    await expect.element(page.getByText(full, { exact: true })).toBeVisible()
  }
)

test('a compact number in the summary role shows $12.50 in full', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'compact',
        format: 'currency',
        currency: 'USD',
      }}
      value={12.5}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$12.50', { exact: true })).toBeVisible()
})

test('a compact number with decimals applies them only to the full value', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'compact',
        decimals: 2,
      }}
      value={12480}
    />,
    { wrapper: Provider }
  )

  await userEvent.hover(page.getByText('12.5K', { exact: true }))

  await expect.element(page.getByText('12,480.00', { exact: true })).toBeVisible()
})

test.each([
  { format: 'identifier', value: 104213, text: '104213' },
  { format: 'fileSize', value: 2450000, text: '2.45 MB' },
  { format: 'duration', value: 187450, text: '2d 4h 4m 10s' },
] as const)(
  'a compact $format in the summary role shows $value in full',
  async ({ format, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'compact',
          format,
        }}
        value={value}
      />,
      { wrapper: Provider }
    )

    await expect.element(page.getByText(text, { exact: true })).toBeVisible()
  }
)

test('a number in the detail role shows 1248930 in full', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'detail', variant: 'plain' }}
      value={1248930}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('1,248,930', { exact: true })).toBeVisible()
})

test('a summary number uses the record’s warning tone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'summary', variant: 'plain' }}
      value={{ value: 8, tone: 'warning' }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('8', { exact: true })).toHaveAttribute('data-tone', 'warning')
})

test('a detail number uses the field’s fixed tone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        tone: 'success',
      }}
      value={312}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('312', { exact: true }))
    .toHaveAttribute('data-tone', 'success')
})

test('a neutral number omits the data-tone attribute', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'summary', variant: 'plain' }}
      value={{ value: 1240, tone: 'neutral' }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('1,240', { exact: true })).not.toHaveAttribute('data-tone')
})

test.each([
  { format: 'integer', options: {}, value: 8, text: '8' },
  { format: 'percent', options: {}, value: 0.05, text: '5%' },
  { format: 'currency', options: { currency: 'USD' }, value: -1250.75, text: '-$1,250.75' },
  { format: 'unit', options: { unit: 'kilogram' }, value: 2.4, text: '2.4 kg' },
  { format: 'fileSize', options: {}, value: 2450000, text: '2.45 MB' },
  { format: 'duration', options: {}, value: 90, text: '1m 30s' },
] as const)(
  'a number with the $format format shows the danger tone of its record',
  async ({ format, options, value, text }) => {
    const { Provider } = createBacklitTestProvider()
    await render(
      <FieldValue
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'summary',
          variant: 'plain',
          format,
          ...options,
        }}
        value={{ value, tone: 'danger' }}
      />,
      { wrapper: Provider }
    )

    await expect
      .element(page.getByText(text, { exact: true }))
      .toHaveAttribute('data-tone', 'danger')
  }
)

test('a compact summary number uses the record’s tone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{ kind: 'number', name: 'stock', label: 'Stock', role: 'summary', variant: 'compact' }}
      value={{ value: 12480, tone: 'warning' }}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('12.5K', { exact: true }))
    .toHaveAttribute('data-tone', 'warning')
})

test('a detail bar applies the tone only to its fill', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 100,
      }}
      value={{ value: 95, tone: 'danger' }}
    />,
    { wrapper: Provider }
  )

  const meter = page.getByRole('meter', { name: 'Stock' })
  await expect.element(meter).toBeVisible()
  // beacon-allow ui-design-tests: the fill has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const fill = page.elementLocator(elementBySlot('meter-indicator'))
  await expect.element(fill).toHaveAttribute('data-tone', 'danger')
  await expect.element(page.getByText('95%', { exact: true })).not.toHaveAttribute('data-tone')
  await expect.element(page.getByText('95', { exact: true })).not.toHaveAttribute('data-tone')
  await expect.element(page.getByText('100', { exact: true })).not.toHaveAttribute('data-tone')
})

test('a summary bar uses the field tone for its fill', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'bar',
        max: 100,
        tone: 'warning',
      }}
      value={60}
    />,
    { wrapper: Provider }
  )

  const meter = page.getByRole('meter', { name: 'Stock' })
  await expect.element(meter).toBeVisible()
  // beacon-allow ui-design-tests: the fill has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const fill = page.elementLocator(elementBySlot('meter-indicator'))
  await expect.element(fill).toHaveAttribute('data-tone', 'warning')
})

test('money with the suffix "/ month" in the summary role shows "$49.00 / month"', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        format: 'currency',
        currency: 'USD',
        suffix: '/ month',
      }}
      value={49}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('$49.00 / month', { exact: true })).toBeVisible()
})

test('a number with a prefix and a suffix in the detail role shows "approx. 12 sets"', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        prefix: 'approx.',
        suffix: 'sets',
      }}
      value={12}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('approx. 12 sets', { exact: true })).toBeVisible()
})

test('a number with no value and a suffix shows "—" alone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        suffix: 'sets',
      }}
      value={null}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('the record suffix "set" overrides the field suffix "sets"', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        suffix: 'sets',
      }}
      value={{ value: 1, suffix: 'set' }}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('1 set', { exact: true })).toBeVisible()
})

test('an identifier with the prefix "#" shows "#104213" in its chip', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        format: 'identifier',
        prefix: '#',
      }}
      value={104213}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('button', { name: '#104213' })).toBeVisible()
})

test('clicking the identifier chip copies "104213" without the "#" prefix', async () => {
  const clipboardWrites: string[] = []
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text: string) => {
        clipboardWrites.push(text)
        return Promise.resolve()
      },
    },
  })
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
  })
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'plain',
        format: 'identifier',
        prefix: '#',
      }}
      value={104213}
    />,
    { wrapper: Provider }
  )

  await userEvent.click(page.getByRole('button', { name: '#104213' }))

  await expect.poll(() => clipboardWrites).toEqual(['104213'])
})

test('a compact number with the suffix "views" shows "12.5K views", and "12,480 views" on hover', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'compact',
        suffix: 'views',
      }}
      value={12480}
    />,
    { wrapper: Provider }
  )

  await userEvent.hover(page.getByText('12.5K views', { exact: true }))

  await expect.element(page.getByText('12,480 views', { exact: true })).toBeVisible()
})

test('a detail bar wraps the count in affixes once and leaves the percentage unchanged', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 10000,
        prefix: 'approx.',
        suffix: 'sets',
      }}
      value={4200}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('42%', { exact: true })).toBeVisible()
  await expect.element(page.getByText('approx. 4,200 / 10,000 sets', { exact: true })).toBeVisible()
})

test('a summary bar tooltip wraps the count in affixes once', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'bar',
        max: 10000,
        prefix: 'approx.',
        suffix: 'sets',
      }}
      value={4200}
    />,
    { wrapper: Provider }
  )

  await userEvent.hover(page.getByRole('meter', { name: 'Stock' }))

  await expect.element(page.getByText('42% · approx. 4,200 / 10,000 sets')).toBeVisible()
})

test('a number’s suffix inherits the record tone', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'summary',
        variant: 'plain',
        suffix: 'sets',
      }}
      value={{ value: 8, tone: 'warning' }}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('8 sets', { exact: true }))
    .toHaveAttribute('data-tone', 'warning')
})

test('a bar with a prefix, a suffix and a tone keeps the tone off its count', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'stock',
        label: 'Stock',
        role: 'detail',
        variant: 'bar',
        max: 10000,
        prefix: 'approx.',
        suffix: 'sets',
      }}
      value={{ value: 4200, tone: 'danger' }}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('approx. 4,200', { exact: true }))
    .not.toHaveAttribute('data-tone')
  await expect
    .element(page.getByText('10,000 sets', { exact: true }))
    .not.toHaveAttribute('data-tone')
})

test('a field whose kind and role match an Object.prototype key uses the fallback value', async () => {
  const { Provider, defects } = createBacklitTestProvider()
  const field = {
    kind: 'to',
    name: 'legacy',
    label: 'Legacy',
    role: 'string',
    variant: 'plain',
  } as unknown as Exclude<Field, { role: 'input' }>

  await render(<FieldValue field={field} value="hello" />, { wrapper: Provider })

  await expect.element(page.getByText('hello', { exact: true })).toBeVisible()
  expect(defects).toEqual([
    {
      message:
        'no component for role "string" and field kind "to". Using the fallback value component.',
    },
  ])
})

test('a summary percent bar with nonpositive max renders without a tooltip trigger', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <FieldValue
      field={{
        kind: 'number',
        name: 'rate',
        label: 'Rate',
        format: 'percent',
        role: 'summary',
        variant: 'bar',
        max: 0,
      }}
      value={0.5}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('meter', { name: 'Rate' })).not.toHaveAttribute('tabindex')
})
