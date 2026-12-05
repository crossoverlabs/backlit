import { expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Checkbox } from '../src/main.ts'

test('clicking the checkbox checks it and reports the change', async () => {
  const onCheckedChange = vi.fn()
  await render(<Checkbox aria-label="Paid" onCheckedChange={onCheckedChange} />)
  const checkbox = page.getByRole('checkbox', { name: 'Paid' })

  await expect.element(checkbox).not.toBeChecked()
  await checkbox.click()
  await expect.element(checkbox).toBeChecked()
  expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything())
})

test('a disabled checkbox ignores a click', async () => {
  await render(<Checkbox aria-label="Paid" disabled />)
  const checkbox = page.getByRole('checkbox', { name: 'Paid' })

  await expect.element(checkbox).toBeDisabled()
  await checkbox.click({ force: true })
  await expect.element(checkbox).not.toBeChecked()
})

test('an indeterminate checkbox reads as mixed', async () => {
  await render(<Checkbox aria-label="Select all" indeterminate />)
  await expect
    .element(page.getByRole('checkbox', { name: 'Select all' }))
    .toHaveAttribute('aria-checked', 'mixed')
})

test('the checkbox gives a theme its slot and its class', async () => {
  await render(<Checkbox aria-label="Paid" />)
  const checkbox = page.getByRole('checkbox', { name: 'Paid' })

  await expect.element(checkbox).toHaveAttribute('data-slot', 'checkbox')
  await expect.element(checkbox).toHaveClass('cn-checkbox')
})
