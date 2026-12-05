import { expect, test, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Switch } from '../src/main.ts'

test('clicking the switch turns it on and reports the change', async () => {
  const onCheckedChange = vi.fn()
  await render(<Switch aria-label="Paid" onCheckedChange={onCheckedChange} />)
  const control = page.getByRole('switch', { name: 'Paid' })

  await expect.element(control).not.toBeChecked()
  await control.click()
  await expect.element(control).toBeChecked()
  expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything())
})

test('a disabled switch ignores a click', async () => {
  await render(<Switch aria-label="Paid" disabled />)
  const control = page.getByRole('switch', { name: 'Paid' })

  await expect.element(control).toBeDisabled()
  await control.click({ force: true })
  await expect.element(control).not.toBeChecked()
})

test.each(['default', 'sm'] as const)(
  'the %s switch gives a theme its slot and its size class',
  async (size) => {
    await render(<Switch aria-label="Paid" size={size} />)
    const control = page.getByRole('switch', { name: 'Paid' })

    await expect.element(control).toHaveAttribute('data-slot', 'switch')
    await expect.element(control).toHaveClass('cn-switch', `cn-switch-size-${size}`)
  }
)
