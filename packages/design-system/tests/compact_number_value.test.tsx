import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { CompactNumberValue, TooltipProvider } from '../src/main.ts'

test('a compact number shows 12480 as "12.5K"', async () => {
  await render(<CompactNumberValue value={12480} />)

  await expect.element(page.getByText('12.5K', { exact: true })).toBeVisible()
})

test('a compact number shows its full value in a tooltip on hover', async () => {
  await render(<CompactNumberValue value={12480} />)

  await userEvent.hover(page.getByText('12.5K', { exact: true }))

  await expect.element(page.getByText('12,480', { exact: true })).toBeVisible()
})

test('a compact number shows its full value in a tooltip on keyboard focus', async () => {
  await render(<CompactNumberValue value={12480} />)

  await userEvent.tab()

  await expect.element(page.getByText('12,480', { exact: true })).toBeVisible()
})

test('a compact number that Intl does not shorten shows its full value as a number value', async () => {
  await render(<CompactNumberValue value={12.5} format={{ style: 'currency', currency: 'USD' }} />)

  await expect
    .element(page.getByText('$12.50', { exact: true }))
    .toHaveAttribute('data-slot', 'number-value')
})

test('a compact number that Intl does not shorten opens no tooltip on hover', async () => {
  // Each value has its own provider, so the tooltip of the shortened value does not close a
  // tooltip of the other one. The pointer rests on the value that Intl does not shorten while the
  // focus opens the tooltip of the shortened value, which is first in the tab order. A tooltip of
  // the other value would be open by then too.
  await render(
    <>
      <TooltipProvider>
        <CompactNumberValue value={48200} />
      </TooltipProvider>
      <TooltipProvider>
        <CompactNumberValue value={12.5} format={{ style: 'currency', currency: 'USD' }} />
      </TooltipProvider>
    </>
  )

  await userEvent.hover(page.getByText('$12.50', { exact: true }))
  await userEvent.tab()
  await expect.element(page.getByText('48,200', { exact: true })).toBeVisible()

  await expect.element(page.getByText('$12.50', { exact: true }).nth(1)).not.toBeInTheDocument()
})

test('a compact number applies a fixed count of fraction digits only to the full value', async () => {
  await render(
    <CompactNumberValue
      value={12480}
      format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
    />
  )

  await userEvent.hover(page.getByText('12.5K', { exact: true }))

  await expect.element(page.getByText('12,480.00', { exact: true })).toBeVisible()
})

test('a compact number draws a dash for null', async () => {
  await render(<CompactNumberValue value={null} />)

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('a compact number of null gives a theme the class of the empty state', async () => {
  await render(<CompactNumberValue value={null} />)

  await expect
    .element(page.getByText('—', { exact: true }))
    .toHaveClass('cn-number-value-state-empty')
})

test('a compact number gives a theme its slot and its class', async () => {
  await render(<CompactNumberValue value={12480} />)
  const value = page.getByText('12.5K', { exact: true })

  await expect.element(value).toHaveAttribute('data-slot', 'compact-number-value')
  await expect.element(value).toHaveClass('cn-compact-number-value')
})

test('a compact number with a tone writes the tone on the short text', async () => {
  await render(<CompactNumberValue value={12480} tone="danger" />)

  await expect
    .element(page.getByText('12.5K', { exact: true }))
    .toHaveAttribute('data-tone', 'danger')
})

test('a compact number that Intl does not shorten keeps its tone', async () => {
  await render(<CompactNumberValue value={8} tone="warning" />)

  await expect.element(page.getByText('8', { exact: true })).toHaveAttribute('data-tone', 'warning')
})

test('a compact number with the neutral tone writes no tone', async () => {
  await render(<CompactNumberValue value={12480} tone="neutral" />)

  await expect.element(page.getByText('12.5K', { exact: true })).not.toHaveAttribute('data-tone')
})

test('a compact number with the suffix "views" shows "12.5K views"', async () => {
  await render(<CompactNumberValue value={12480} suffix="views" />)

  await expect.element(page.getByText('12.5K views', { exact: true })).toBeVisible()
})

test('a compact number with the suffix "views" shows "12,480 views" in its tooltip', async () => {
  await render(<CompactNumberValue value={12480} suffix="views" />)

  await userEvent.hover(page.getByText('12.5K views', { exact: true }))

  await expect.element(page.getByText('12,480 views', { exact: true })).toBeVisible()
})

test('a compact number with the prefix "approx." shows "approx. 12.5K"', async () => {
  await render(<CompactNumberValue value={12480} prefix="approx." />)

  await expect.element(page.getByText('approx. 12.5K', { exact: true })).toBeVisible()
})

test('a compact number with the prefix "approx." shows "approx. 12,480" in its tooltip', async () => {
  await render(<CompactNumberValue value={12480} prefix="approx." />)

  await userEvent.hover(page.getByText('approx. 12.5K', { exact: true }))

  await expect.element(page.getByText('approx. 12,480', { exact: true })).toBeVisible()
})

test('a compact number draws a dash alone for null, with no prefix and no suffix', async () => {
  await render(<CompactNumberValue value={null} prefix="approx." suffix="views" />)

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('a compact number that Intl does not shorten joins its suffix to the full value', async () => {
  await render(<CompactNumberValue value={12} suffix="views" />)

  await expect.element(page.getByText('12 views', { exact: true })).toBeVisible()
})

test('a compact number with a tone draws the suffix in the tone of the short text', async () => {
  await render(<CompactNumberValue value={12480} tone="danger" suffix="views" />)

  await expect
    .element(page.getByText('12.5K views', { exact: true }))
    .toHaveAttribute('data-tone', 'danger')
})
