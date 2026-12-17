import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Switch } from '../src/main.ts'

test('clicking the switch turns it on', async () => {
  await render(<Switch aria-label="Paid" />)
  const control = page.getByRole('switch', { name: 'Paid' })

  await userEvent.click(control)

  await expect.element(control).toBeChecked()
})

test('clicking the switch calls onCheckedChange with true', async () => {
  const onCheckedChange = vi.fn()
  await render(<Switch aria-label="Paid" onCheckedChange={onCheckedChange} />)

  await userEvent.click(page.getByRole('switch', { name: 'Paid' }))

  expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything())
})

test('a disabled switch ignores a click', async () => {
  await render(<Switch aria-label="Paid" disabled />)
  const control = page.getByRole('switch', { name: 'Paid' })

  await expect.element(control).toBeDisabled()
  await userEvent.click(control, { force: true })
  await expect.element(control).not.toBeChecked()
})

test.each(['default', 'sm'] as const)(
  'the %s switch exposes its slot and size class for theming',
  async (size) => {
    await render(<Switch aria-label="Paid" size={size} />)
    const control = page.getByRole('switch', { name: 'Paid' })

    await expect.element(control).toHaveAttribute('data-slot', 'switch')
    await expect.element(control).toHaveClass('cn-switch', `cn-switch-size-${size}`)
  }
)
