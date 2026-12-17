import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Checkbox } from '../src/main.ts'

test('clicking the checkbox checks it', async () => {
  await render(<Checkbox aria-label="Paid" />)
  const control = page.getByRole('checkbox', { name: 'Paid' })

  await userEvent.click(control)

  await expect.element(control).toBeChecked()
})

test('clicking the checkbox calls onCheckedChange with true', async () => {
  const onCheckedChange = vi.fn()
  await render(<Checkbox aria-label="Paid" onCheckedChange={onCheckedChange} />)

  await userEvent.click(page.getByRole('checkbox', { name: 'Paid' }))

  expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything())
})

test('a disabled checkbox ignores a click', async () => {
  await render(<Checkbox aria-label="Paid" disabled />)
  const checkbox = page.getByRole('checkbox', { name: 'Paid' })

  await expect.element(checkbox).toBeDisabled()
  await userEvent.click(checkbox, { force: true })
  await expect.element(checkbox).not.toBeChecked()
})

test('an indeterminate checkbox reads as mixed', async () => {
  await render(<Checkbox aria-label="Select all" indeterminate />)
  await expect
    .element(page.getByRole('checkbox', { name: 'Select all' }))
    .toHaveAttribute('aria-checked', 'mixed')
})

test('the checkbox exposes its slot and class for theming', async () => {
  await render(<Checkbox aria-label="Paid" />)
  const checkbox = page.getByRole('checkbox', { name: 'Paid' })

  await expect.element(checkbox).toHaveAttribute('data-slot', 'checkbox')
  await expect.element(checkbox).toHaveClass('cn-checkbox')
})
