import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { CompactNumberValue, TooltipProvider } from '../src/main.ts'

test('a compact number shows 12480 as "12.5K"', async () => {
  await render(<CompactNumberValue value={12480} data-testid="value" />)

  await expect.element(page.getByTestId('value')).toHaveTextContent('12.5K')
})

test('a compact number shows its full value in a tooltip on hover', async () => {
  await render(<CompactNumberValue value={12480} />)

  await userEvent.hover(page.getByText('12.5K'))

  await expect.element(page.getByText('12,480')).toBeVisible()
})

test('a compact number shows its full value in a tooltip on keyboard focus', async () => {
  await render(<CompactNumberValue value={12480} />)

  await userEvent.tab()

  await expect.element(page.getByText('12,480')).toBeVisible()
})

test('a compact number that Intl does not shorten shows its full value as a number value', async () => {
  await render(
    <CompactNumberValue
      value={12.5}
      format={{ style: 'currency', currency: 'USD' }}
      data-testid="value"
    />
  )
  const value = page.getByTestId('value')

  await expect.element(value).toHaveTextContent('$12.50')
  await expect.element(value).toHaveAttribute('data-slot', 'number-value')
})

test('a compact number that Intl does not shorten opens no tooltip on hover', async () => {
  // The provider opens a tooltip with no delay, so a tooltip would be open when the hover ends.
  await render(
    <TooltipProvider>
      <CompactNumberValue
        value={12.5}
        format={{ style: 'currency', currency: 'USD' }}
        data-testid="value"
      />
    </TooltipProvider>
  )

  await userEvent.hover(page.getByTestId('value'))

  // A tooltip would show "$12.50" a second time, and the locator would match two elements.
  await expect.element(page.getByText('$12.50')).toBeVisible()
})

test('a compact number applies a fixed count of fraction digits only to the full value', async () => {
  await render(
    <CompactNumberValue
      value={12480}
      format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
    />
  )

  await userEvent.hover(page.getByText('12.5K'))

  await expect.element(page.getByText('12,480.00')).toBeVisible()
})

test('a compact number draws a dash for null', async () => {
  await render(<CompactNumberValue value={null} data-testid="value" />)
  const value = page.getByTestId('value')

  await expect.element(value).toHaveTextContent('—')
  await expect.element(value).toHaveClass('cn-number-value-state-empty')
})

test('a compact number gives a theme its slot and its class', async () => {
  await render(<CompactNumberValue value={12480} data-testid="value" />)
  const value = page.getByTestId('value')

  await expect.element(value).toHaveAttribute('data-slot', 'compact-number-value')
  await expect.element(value).toHaveClass('cn-compact-number-value')
})

test('a compact number with a tone writes the tone on the short text', async () => {
  await render(<CompactNumberValue value={12480} tone="danger" data-testid="value" />)

  await expect.element(page.getByTestId('value')).toHaveAttribute('data-tone', 'danger')
})

test('a compact number that Intl does not shorten keeps its tone', async () => {
  await render(<CompactNumberValue value={8} tone="warning" data-testid="value" />)

  await expect.element(page.getByTestId('value')).toHaveAttribute('data-tone', 'warning')
})

test('a compact number with the neutral tone writes no tone', async () => {
  await render(<CompactNumberValue value={12480} tone="neutral" data-testid="value" />)

  await expect.element(page.getByTestId('value')).not.toHaveAttribute('data-tone')
})

test('a compact number with the suffix "views" shows "12.5K views"', async () => {
  await render(<CompactNumberValue value={12480} suffix="views" data-testid="value" />)

  await expect.element(page.getByText('12.5K views', { exact: true })).toBeVisible()
})

test('a compact number with the suffix "views" shows "12,480 views" in its tooltip', async () => {
  await render(<CompactNumberValue value={12480} suffix="views" />)

  await userEvent.hover(page.getByText('12.5K views'))

  await expect.element(page.getByText('12,480 views', { exact: true })).toBeVisible()
})

test('a compact number draws a dash alone for null, with no prefix and no suffix', async () => {
  await render(
    <CompactNumberValue value={null} prefix="approx." suffix="views" data-testid="value" />
  )

  await expect.element(page.getByText('—', { exact: true })).toBeVisible()
})

test('a compact number that Intl does not shorten joins its suffix to the full value', async () => {
  await render(<CompactNumberValue value={12} suffix="views" data-testid="value" />)

  await expect.element(page.getByText('12 views', { exact: true })).toBeVisible()
})

test('a compact number with a tone draws the suffix in the tone of the short text', async () => {
  await render(
    <CompactNumberValue value={12480} tone="danger" suffix="views" data-testid="value" />
  )

  const value = page.getByTestId('value')
  await expect.element(value).toHaveTextContent('12.5K views')
  await expect.element(value).toHaveAttribute('data-tone', 'danger')
})
