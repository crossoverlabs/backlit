import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Field } from '@base-ui/react/field'
import { Input } from '../src/main.ts'

test('an input exposes its slot and class for theming', async () => {
  await render(<Input aria-label="Name" />)
  const input = page.getByRole('textbox', { name: 'Name' })

  await expect.element(input).toHaveAttribute('data-slot', 'input')
  await expect.element(input).toHaveClass('cn-input')
})

test('typing into an input updates its value', async () => {
  await render(<Input aria-label="Name" />)
  const input = page.getByRole('textbox', { name: 'Name' })

  await userEvent.type(input, 'Ada Lovelace')

  await expect.element(input).toHaveValue('Ada Lovelace')
})

test('typing into an input calls onChange', async () => {
  const onChange = vi.fn()
  await render(<Input aria-label="Name" onChange={onChange} />)

  await userEvent.type(page.getByRole('textbox', { name: 'Name' }), 'Ada Lovelace')

  expect(onChange).toHaveBeenCalled()
})

test('a disabled input ignores typing', async () => {
  await render(<Input aria-label="Name" disabled defaultValue="Ada" />)
  const input = page.getByRole('textbox', { name: 'Name' })

  await expect.element(input).toBeDisabled()
  await userEvent.type(input, ' Lovelace', { skipClick: true })
  await expect.element(input).toHaveValue('Ada')
})

test('an input with aria-invalid reads as invalid', async () => {
  await render(<Input aria-label="Name" aria-invalid />)

  await expect.element(page.getByRole('textbox', { name: 'Name' })).toBeInvalid()
})

test('the Base UI field label identifies the input', async () => {
  await render(
    <Field.Root>
      <Field.Label>Customer name</Field.Label>
      <Input />
    </Field.Root>
  )
  const input = page.getByLabelText('Customer name')

  await expect.element(input).toBeVisible()
  await expect.element(input).toHaveAttribute('data-slot', 'input')
})
