import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Field } from '@base-ui/react/field'
import { Textarea } from '../src/main.ts'

test('a textarea gives a theme its slot and its class', async () => {
  await render(<Textarea aria-label="Notes" />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })

  await expect.element(textarea).toHaveAttribute('data-slot', 'textarea')
  await expect.element(textarea).toHaveClass('cn-textarea')
})

test('typing into a textarea updates its value', async () => {
  await render(<Textarea aria-label="Notes" />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })

  await userEvent.type(textarea, 'Line one{Enter}Line two')

  await expect.element(textarea).toHaveValue('Line one\nLine two')
})

test('typing into a textarea calls onChange', async () => {
  const onChange = vi.fn()
  await render(<Textarea aria-label="Notes" onChange={onChange} />)

  await userEvent.type(page.getByRole('textbox', { name: 'Notes' }), 'Line one{Enter}Line two')

  expect(onChange).toHaveBeenCalled()
})

test('a disabled textarea ignores typing', async () => {
  await render(<Textarea aria-label="Notes" disabled defaultValue="Fixed" />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })

  await expect.element(textarea).toBeDisabled()
  await userEvent.type(textarea, ' more', { skipClick: true })
  await expect.element(textarea).toHaveValue('Fixed')
})

test('a textarea with aria-invalid reads as invalid', async () => {
  await render(<Textarea aria-label="Notes" aria-invalid />)

  await expect.element(page.getByRole('textbox', { name: 'Notes' })).toBeInvalid()
})

test('a textarea takes the id of its Base UI field', async () => {
  await render(
    <Field.Root>
      <Field.Label>Delivery notes</Field.Label>
      <Textarea />
    </Field.Root>
  )
  const textarea = page.getByLabelText('Delivery notes')

  await expect.element(textarea).toHaveAttribute('data-slot', 'textarea')
  await expect
    .element(page.getByText('Delivery notes'))
    .toHaveAttribute('for', textarea.element().id)
})
