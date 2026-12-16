import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Spinner } from '../src/main.ts'
import { elementBySlot } from './helpers/slots.ts'

test('a spinner gives a theme its slot and its class', async () => {
  await render(<Spinner />)
  // beacon-allow ui-design-tests: a decorative spinner has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const spinner = page.elementLocator(elementBySlot('spinner'))

  await expect.element(spinner).toHaveAttribute('data-slot', 'spinner')
  await expect.element(spinner).toHaveClass('cn-spinner')
})

test('a spinner hides itself from assistive technology by default', async () => {
  await render(<Spinner />)
  // beacon-allow ui-design-tests: a decorative spinner has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const spinner = page.elementLocator(elementBySlot('spinner'))

  await expect.element(spinner).toHaveAttribute('aria-hidden', 'true')
})

test('a caller can expose a standalone spinner as a named status', async () => {
  await render(<Spinner role="status" aria-label="Loading" aria-hidden={false} />)
  const status = page.getByRole('status', { name: 'Loading' })

  await expect.element(status).toBeVisible()
  await expect.element(status).toHaveAttribute('data-slot', 'spinner')
})
