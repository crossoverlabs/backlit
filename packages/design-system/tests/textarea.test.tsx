import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Field } from '@base-ui/react/field'
import { Textarea } from '../src/main.ts'
import { computedColour } from './helpers/colours.ts'

test('a textarea gives a theme its slot and its class', async () => {
  await render(<Textarea aria-label="Notes" />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })

  await expect.element(textarea).toHaveAttribute('data-slot', 'textarea')
  await expect.element(textarea).toHaveClass('cn-textarea')
})

test('typing into a textarea updates its value and reports the change', async () => {
  const onChange = vi.fn()
  await render(<Textarea aria-label="Notes" onChange={onChange} />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })

  await userEvent.type(textarea, 'Line one{Enter}Line two')
  await expect.element(textarea).toHaveValue('Line one\nLine two')
  expect(onChange).toHaveBeenCalled()
})

test('a disabled textarea ignores typing', async () => {
  await render(<Textarea aria-label="Notes" disabled defaultValue="Fixed" />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })

  await expect.element(textarea).toBeDisabled()
  await userEvent.type(textarea, ' more', { skipClick: true })
  await expect.element(textarea).toHaveValue('Fixed')
})

test('an invalid textarea draws the destructive border', async () => {
  await render(<Textarea aria-label="Notes" aria-invalid />)
  const textarea = page.getByRole('textbox', { name: 'Notes' })
  const destructive = computedColour('oklch(0.577 0.245 27.325)')

  await expect.element(textarea).toHaveStyle({
    borderTopColor: destructive,
    borderRightColor: destructive,
    borderBottomColor: destructive,
    borderLeftColor: destructive,
  })
})

test('a textarea takes the id of its Base UI field', async () => {
  await render(
    <Field.Root>
      <Field.Label>Delivery notes</Field.Label>
      <Textarea />
    </Field.Root>
  )
  const label = page.getByText('Delivery notes').element()
  const textarea = page.getByLabelText('Delivery notes')

  await expect.element(textarea).toBeVisible()
  await expect.element(textarea).toHaveAttribute('data-slot', 'textarea')
  expect(textarea.element().id).toBe(label.getAttribute('for'))
})
