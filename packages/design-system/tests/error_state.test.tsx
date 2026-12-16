import { expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { ErrorState, Icon } from '../src/main.ts'
import { elementBySlot, queryElementBySlot } from './helpers/slots.ts'

test('an error state renders an alert with its title, description, meta and action', async () => {
  await render(
    <ErrorState
      icon={<Icon name="warning" />}
      title="This page did not load"
      description="The server returned an unexpected error."
      meta="500"
      action={<button type="button">Try again</button>}
    />
  )

  const alert = page.getByRole('alert')
  await expect.element(alert).toHaveAttribute('data-slot', 'error-state')
  await expect.element(alert).toHaveClass('cn-error-state')

  const heading = page.getByRole('heading', { name: 'This page did not load' })
  await expect.element(heading).toHaveAttribute('data-slot', 'error-state-title')
  await expect.element(heading).toHaveClass('cn-error-state-title')

  const description = page.getByText('The server returned an unexpected error.')
  await expect.element(description).toHaveAttribute('data-slot', 'error-state-description')
  await expect.element(description).toHaveClass('cn-error-state-description')

  const meta = page.getByText('500', { exact: true })
  await expect.element(meta).toHaveAttribute('data-slot', 'error-state-meta')
  await expect.element(meta).toHaveClass('cn-error-state-meta')

  // beacon-allow ui-design-tests: the action wrapper has no role of its own, and `data-slot` is its stable name (docs/packages.md)
  const action = page.elementLocator(elementBySlot('error-state-action'))
  await expect.element(action).toHaveAttribute('data-slot', 'error-state-action')
  await expect.element(action).toHaveClass('cn-error-state-action')

  await expect.element(page.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test('an error state renders the icon that the caller gives', async () => {
  await render(<ErrorState icon={<span>custom icon</span>} title="Page not found" />)

  await expect.element(page.getByText('custom icon', { exact: true })).toBeVisible()
})

test('an error state hides its icon tile from assistive technology', async () => {
  await render(<ErrorState icon={<Icon name="not-found" />} title="Page not found" />)
  // beacon-allow ui-design-tests: the icon tile is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const tile = page.elementLocator(elementBySlot('error-state-icon'))

  await expect.element(tile).toHaveAttribute('aria-hidden', 'true')
  await expect.element(tile).toHaveClass('cn-error-state-icon')
})

test('a click on the action button runs its click handler', async () => {
  const onRetry = vi.fn()
  await render(
    <ErrorState
      title="Cannot reach the server"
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

test.each([
  ['omitted', undefined],
  ['null', null],
] as const)(
  'an error state omits optional wrapper slots when their props are %s',
  async (_label, absent) => {
    await render(
      <ErrorState
        icon={absent}
        title="This page did not load"
        description={absent}
        meta={absent}
        action={absent}
      />
    )

    await expect.element(page.getByRole('alert')).toHaveTextContent('This page did not load')
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('error-state-icon')).toBeNull()
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('error-state-description')).toBeNull()
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('error-state-meta')).toBeNull()
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('error-state-action')).toBeNull()
  }
)
