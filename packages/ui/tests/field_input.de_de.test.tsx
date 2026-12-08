import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { resolveField } from '@usebacklit/ui-core'

import { FieldInput } from '../src/main.ts'
import { TestForm } from './helpers/form.tsx'
import { numberField, providerWith } from './helpers/fields.tsx'

test('money shows the "€" of its record after the value in de-DE', async () => {
  const { Provider } = providerWith()
  const node = numberField({ role: 'input', variant: 'input', format: 'currency' })
  const { field, value } = resolveField(node, { value: 1200, currency: 'EUR' })
  await render(
    <TestForm values={{ stock: value }}>
      <FieldInput field={field} name="stock" />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('1.200,00')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('€')
  await expect.element(page.getByText('€')).toHaveAttribute('data-slot', 'number-input-suffix')
  await expect.element(page.getByTestId('values')).toHaveTextContent('{"stock":1200}')
})

test('money in EUR with the suffix "/ Monat" shows one suffix marker "€ / Monat" in de-DE', async () => {
  const { Provider } = providerWith()
  await render(
    <TestForm values={{ stock: 49 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'currency',
          currency: 'EUR',
          suffix: '/ Monat',
        })}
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
