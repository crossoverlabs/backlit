import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { CompactNumberValue, TooltipProvider } from '../src/main.ts'

test('a compact number in de-DE keeps 12480 as "12.480"', async () => {
  await render(<CompactNumberValue value={12480} />)

  await expect
    .element(page.getByText('12.480', { exact: true }))
    .toHaveAttribute('data-slot', 'number-value')
})

test('a compact number in de-DE opens no tooltip on hover for 12480', async () => {
  // The provider opens a tooltip with no delay, so a tooltip would be open when the hover ends.
  await render(
    <TooltipProvider>
      <CompactNumberValue value={12480} />
    </TooltipProvider>
  )

  await userEvent.hover(page.getByText('12.480', { exact: true }))

  // A tooltip would show "12.480" a second time, and the locator would match two elements.
  await expect.element(page.getByText('12.480', { exact: true })).toBeVisible()
})
