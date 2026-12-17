import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { ProgressBar } from '../src/main.ts'
import { elementBySlot } from './helpers/slots.ts'

test('a progress bar gives a theme its slot and its class', async () => {
  await render(<ProgressBar active={false} />)
  // beacon-allow ui-design-tests: a decorative progress bar has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const bar = page.elementLocator(elementBySlot('progress-bar'))

  await expect.element(bar).toHaveAttribute('data-slot', 'progress-bar')
  await expect.element(bar).toHaveClass('cn-progress-bar')
})

test('a progress bar hides itself from assistive technology by default', async () => {
  await render(<ProgressBar active={false} />)
  // beacon-allow ui-design-tests: a decorative progress bar has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const bar = page.elementLocator(elementBySlot('progress-bar'))

  await expect.element(bar).toHaveAttribute('aria-hidden', 'true')
})

test('a caller can expose a standalone progress bar as a named progressbar', async () => {
  await render(
    <ProgressBar active role="progressbar" aria-label="Loading page" aria-hidden={false} />
  )
  const progressbar = page.getByRole('progressbar', { name: 'Loading page' })

  await expect.element(progressbar).toHaveAttribute('data-slot', 'progress-bar')
  await expect.element(progressbar).toHaveAttribute('data-active', 'true')
})

test('an inactive progress bar writes data-active="false"', async () => {
  await render(<ProgressBar active={false} />)
  // beacon-allow ui-design-tests: a decorative progress bar has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const bar = page.elementLocator(elementBySlot('progress-bar'))

  await expect.element(bar).toHaveAttribute('data-active', 'false')
})

test('an active progress bar writes data-active="true"', async () => {
  await render(<ProgressBar active />)
  // beacon-allow ui-design-tests: a decorative progress bar has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const bar = page.elementLocator(elementBySlot('progress-bar'))

  await expect.element(bar).toHaveAttribute('data-active', 'true')
})

test('a progress bar switches data-active when active changes from true to false', async () => {
  const screen = await render(<ProgressBar active />)
  // beacon-allow ui-design-tests: a decorative progress bar has no role and no text, and `data-slot` is its stable name (docs/packages.md)
  const bar = page.elementLocator(elementBySlot('progress-bar'))
  await expect.element(bar).toHaveAttribute('data-active', 'true')

  await screen.rerender(<ProgressBar active={false} />)

  await expect.element(bar).toHaveAttribute('data-active', 'false')
})
