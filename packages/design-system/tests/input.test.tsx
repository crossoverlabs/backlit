import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Field } from '@base-ui/react/field'
import { Input } from '../src/main.ts'
import { computedColour } from './helpers/colours.ts'

test('an input gives a theme its slot and its class', async () => {
  await render(<Input aria-label="Name" />)
  const input = page.getByRole('textbox', { name: 'Name' })

  await expect.element(input).toHaveAttribute('data-slot', 'input')
  await expect.element(input).toHaveClass('cn-input')
})

test('typing into an input updates its value and reports the change', async () => {
  const onChange = vi.fn()
  await render(<Input aria-label="Name" onChange={onChange} />)
  const input = page.getByRole('textbox', { name: 'Name' })

  await userEvent.type(input, 'Ada Lovelace')
  await expect.element(input).toHaveValue('Ada Lovelace')
  expect(onChange).toHaveBeenCalled()
})

test('a disabled input ignores typing', async () => {
  await render(<Input aria-label="Name" disabled defaultValue="Ada" />)
  const input = page.getByRole('textbox', { name: 'Name' })

  await expect.element(input).toBeDisabled()
  await userEvent.type(input, ' Lovelace', { skipClick: true })
  await expect.element(input).toHaveValue('Ada')
})

test('an invalid input draws the destructive border', async () => {
  await render(<Input aria-label="Name" aria-invalid />)
  const input = page.getByRole('textbox', { name: 'Name' })
  const destructive = computedColour('oklch(0.577 0.245 27.325)')

  await expect.element(input).toHaveStyle({
    borderTopColor: destructive,
    borderRightColor: destructive,
    borderBottomColor: destructive,
    borderLeftColor: destructive,
  })
})

test('an input takes the id of its Base UI field', async () => {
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
