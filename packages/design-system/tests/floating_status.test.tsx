import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FloatingStatus, IconsProvider } from '../src/main.ts'
import { elementBySlot, queryElementBySlot } from './helpers/slots.ts'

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

  // beacon-allow ui-design-tests: the action wrapper has no role of its own, and `data-slot` is its stable name (docs/packages.md)
  const action = page.elementLocator(elementBySlot('floating-status-action'))
  await expect.element(action).toHaveAttribute('data-slot', 'floating-status-action')
  await expect.element(action).toHaveClass('cn-floating-status-action')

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

test('a warning floating status draws the warning icon from the icon registry', async () => {
  await render(
    <IconsProvider icons={{ warning: () => <span>custom warning</span> }}>
      <FloatingStatus icon="warning" title="This page did not refresh." />
    </IconsProvider>
  )

  await expect.element(page.getByText('custom warning', { exact: true })).toBeVisible()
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

  const title = page.getByText('This page is taking longer than usual')
  await expect.element(title).toHaveAttribute('data-slot', 'floating-status-title')
  await expect.element(title).toHaveClass('cn-floating-status-title')
})

test('a spinner floating status renders a decorative icon wrapper with a hidden spinner', async () => {
  await render(
    <FloatingStatus icon="spinner" title="Part of this page is taking longer than usual" />
  )
  // beacon-allow ui-design-tests: the icon wrapper is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const icon = page.elementLocator(elementBySlot('floating-status-icon'))
  // beacon-allow ui-design-tests: the spinner inside a floating status is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const spinner = page.elementLocator(elementBySlot('spinner'))

  await expect.element(icon).toHaveAttribute('aria-hidden', 'true')
  await expect.element(icon).not.toHaveAttribute('data-tone')
  await expect.element(icon).toHaveClass('cn-floating-status-icon')
  await expect.element(spinner).toHaveAttribute('aria-hidden', 'true')
})

test('a spinner floating status shows its optional description', async () => {
  await render(
    <FloatingStatus
      icon="spinner"
      title="This page is taking longer than usual"
      description="Still waiting on the server."
    />
  )

  const description = page.getByText('Still waiting on the server.')
  await expect.element(description).toBeVisible()
  await expect.element(description).toHaveAttribute('data-slot', 'floating-status-description')
  await expect.element(description).toHaveClass('cn-floating-status-description')
})

test('a spinner floating status wraps its optional action with its theme slot and class', async () => {
  await render(
    <FloatingStatus
      icon="spinner"
      title="This page is taking longer than usual"
      action={<button type="button">Cancel</button>}
    />
  )

  // beacon-allow ui-design-tests: the action wrapper has no role of its own, and `data-slot` is its stable name (docs/packages.md)
  const action = page.elementLocator(elementBySlot('floating-status-action'))
  await expect.element(action).toHaveAttribute('data-slot', 'floating-status-action')
  await expect.element(action).toHaveClass('cn-floating-status-action')
  await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeVisible()
})

test('a click on the action of a spinner floating status runs its click handler', async () => {
  const onCancel = vi.fn()
  await render(
    <FloatingStatus
      icon="spinner"
      title="This page is taking longer than usual"
      action={
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      }
    />
  )

  await userEvent.click(page.getByRole('button', { name: 'Cancel' }))

  expect(onCancel).toHaveBeenCalledTimes(1)
})

test.each([
  ['warning', 'omitted', undefined],
  ['warning', 'null', null],
  ['spinner', 'omitted', undefined],
  ['spinner', 'null', null],
] as const)(
  'a %s floating status omits description and action wrappers when %s',
  async (icon, _label, absent) => {
    await render(
      <FloatingStatus
        icon={icon}
        title="Taking longer than usual"
        description={absent}
        action={absent}
      />
    )

    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('floating-status-description')).toBeNull()
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('floating-status-action')).toBeNull()
  }
)

test.each([
  ['warning', 'status'],
  ['spinner', 'alert'],
] as const)('a caller can override the role of a %s floating status to %s', async (icon, role) => {
  await render(<FloatingStatus icon={icon} role={role} title="Connection unstable" />)

  await expect.element(page.getByRole(role)).toHaveTextContent('Connection unstable')
})
