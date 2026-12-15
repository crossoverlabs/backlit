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
  // Each value has its own provider, so the tooltip of the shortened value does not close a
  // tooltip of the other one. The pointer rests on the value that Intl does not shorten while the
  // focus opens the tooltip of the shortened value, which is first in the tab order. A tooltip of
  // the other value would be open by then too.
  await render(
    <>
      <TooltipProvider>
        <CompactNumberValue value={4820000} />
      </TooltipProvider>
      <TooltipProvider>
        <CompactNumberValue value={12480} />
      </TooltipProvider>
    </>
  )

  await userEvent.hover(page.getByText('12.480', { exact: true }))
  await userEvent.tab()
  await expect.element(page.getByText('4.820.000', { exact: true })).toBeVisible()

  await expect.element(page.getByText('12.480', { exact: true }).nth(1)).not.toBeInTheDocument()
})
