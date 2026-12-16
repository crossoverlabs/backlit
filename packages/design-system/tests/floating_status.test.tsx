import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FloatingStatus } from '../src/main.ts'
import { elementBySlot } from './helpers/slots.ts'

test('a warning floating status renders an alert with its text, action and theme hooks', async () => {
  await render(
    <FloatingStatus
      icon="warning"
      title="This page did not refresh."
      description="It shows the data from before."
      action={<button type="button">Try again</button>}
    />
  )

  const alert = page.getByRole('alert')
  await expect.element(alert).toHaveAttribute('data-slot', 'floating-status')
  await expect.element(alert).toHaveAttribute('data-icon', 'warning')
  await expect.element(alert).toHaveClass('cn-floating-status', 'cn-floating-status-icon-warning')

  const title = page.getByText('This page did not refresh.')
  await expect.element(title).toHaveAttribute('data-slot', 'floating-status-title')
  await expect.element(title).toHaveClass('cn-floating-status-title')

  const description = page.getByText('It shows the data from before.')
  await expect.element(description).toHaveAttribute('data-slot', 'floating-status-description')
  await expect.element(description).toHaveClass('cn-floating-status-description')

  await expect.element(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('a warning floating status hides its icon and gives it the warning tone', async () => {
  await render(<FloatingStatus icon="warning" title="Part of this page did not refresh." />)
  // beacon-allow ui-design-tests: the warning icon is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const icon = page.elementLocator(elementBySlot('floating-status-icon'))

  await expect.element(icon).toHaveAttribute('aria-hidden', 'true')
  await expect.element(icon).toHaveAttribute('data-tone', 'warning')
  await expect.element(icon).toHaveClass('cn-floating-status-icon')
})

test('a click on the action of a warning floating status runs its click handler', async () => {
  const onRetry = vi.fn()
  await render(
    <FloatingStatus
      icon="warning"
      title="2 parts of this page did not refresh."
      description="It shows the data from before."
      action={
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      }
    />
  )

  await userEvent.click(page.getByRole('button', { name: 'Try again' }))

  expect(onRetry).toHaveBeenCalledTimes(1)
})

test('a spinner floating status renders a status with its title and theme hooks', async () => {
  await render(<FloatingStatus icon="spinner" title="This page is taking longer than usual" />)

  const status = page.getByRole('status')
  await expect.element(status).toHaveAttribute('data-slot', 'floating-status')
  await expect.element(status).toHaveAttribute('data-icon', 'spinner')
  await expect.element(status).toHaveClass('cn-floating-status', 'cn-floating-status-icon-spinner')
  await expect.element(status).toHaveTextContent('This page is taking longer than usual')
  await expect.element(page.getByRole('button')).not.toBeInTheDocument()
})

test('a spinner floating status renders a decorative spinner', async () => {
  await render(
    <FloatingStatus icon="spinner" title="Part of this page is taking longer than usual" />
  )
  // beacon-allow ui-design-tests: the spinner inside a floating status is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const spinner = page.elementLocator(elementBySlot('spinner'))

  await expect.element(spinner).toHaveAttribute('aria-hidden', 'true')
})

test('a spinner floating status shows an optional description and action', async () => {
  const onCancel = vi.fn()
  await render(
    <FloatingStatus
      icon="spinner"
      title="This page is taking longer than usual"
      description="Still waiting on the server."
      action={
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      }
    />
  )

  await expect.element(page.getByText('Still waiting on the server.')).toBeVisible()
  await userEvent.click(page.getByRole('button', { name: 'Cancel' }))

  expect(onCancel).toHaveBeenCalledTimes(1)
})

test('a caller can override the role of a floating status', async () => {
  await render(<FloatingStatus icon="warning" role="status" title="Connection unstable" />)

  await expect.element(page.getByRole('status')).toHaveTextContent('Connection unstable')
})
