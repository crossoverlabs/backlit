import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FieldInput } from '../src/main.ts'
import { TestForm } from './helpers/form.tsx'
import { numberField, createFieldTestProvider } from './helpers/fields.tsx'

test('a measurement shows its unit before the value in Swahili', async () => {
  const { Provider } = createFieldTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 2.4 }}>
      <FieldInput
        field={numberField({ role: 'input', variant: 'input', format: 'unit', unit: 'kilogram' })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByText('kg')).toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByRole('textbox')).toHaveAccessibleDescription('kg')
})

test('a measurement shows "km" before the value and "/saa" after it in Swahili', async () => {
  const { Provider } = createFieldTestProvider()
  await render(
    <TestForm defaultValues={{ stock: 88 }}>
      <FieldInput
        field={numberField({
          role: 'input',
          variant: 'input',
          format: 'unit',
          unit: 'kilometer-per-hour',
        })}
        name="stock"
      />
    </TestForm>,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('textbox')).toHaveValue('88')
  await expect.element(page.getByText('km')).toHaveAttribute('data-slot', 'number-input-prefix')
  await expect.element(page.getByText('/saa')).toHaveAttribute('data-slot', 'number-input-suffix')
})
