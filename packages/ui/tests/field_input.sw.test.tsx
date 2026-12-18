import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldInput } from '../src/main.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import { TestForm } from './helpers/form.tsx'

test('a measurement shows its unit before the value in Swahili', async () => {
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

  await expect
    .element(page.getByText('kg', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('kg')
})

test('a measurement shows "km" before the value and "/saa" after it in Swahili', async () => {
  const { Provider } = createBacklitTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 88 }}>
      <FieldInput
        field={{
          kind: 'number',
          name: 'stock',
          label: 'Stock',
          role: 'input',
          variant: 'input',
          format: 'unit',
          unit: 'kilometer-per-hour',
        }}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('88')
  await expect
    .element(page.getByText('km', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-prefix')
  await expect
    .element(page.getByText('/saa', { exact: true }))
    .toHaveAttribute('data-slot', 'number-input-suffix')
})
