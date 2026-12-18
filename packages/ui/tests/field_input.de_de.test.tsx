import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldInput, RecordValue } from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import { TestForm } from './helpers/form.tsx'

test('de-DE places the record’s euro symbol after the amount', async () => {
  const { Provider } = createBacklitTestProvider()
  const resolvedFieldValue = new RecordValue(
    {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      role: 'input',
      variant: 'input',
      format: 'currency',
    },
    { value: 1200, currency: 'EUR' }
  )
  await render(
    <TestForm defaultValues={{ stock: resolvedFieldValue.value }}>
      <FieldInput field={resolvedFieldValue.field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('1.200,00')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('€')
  await expect
    .element(page.getByText('€', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-suffix')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1200}')
})

test('money in EUR with the suffix "/ Monat" shows one suffix marker "€ / Monat" in de-DE', async () => {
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
          currency: 'EUR',
          suffix: '/ Monat',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('€ / Monat', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-suffix')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('€ / Monat')
})
