import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Badge, BadgeGroup } from '../src/main.ts'
import { computedColour, computedFill } from './helpers/colours.ts'

test('a badge shows its text and exposes its slot for theming', async () => {
  await render(<Badge>Paid</Badge>)
  const badge = page.getByText('Paid', { exact: true })

  await expect.element(badge).toHaveAttribute('data-slot', 'badge')
  await expect.element(badge).toHaveClass('cn-badge')
})

test('a badge with no tone writes the neutral tone', async () => {
  await render(<Badge>Paid</Badge>)
  await expect
    .element(page.getByText('Paid', { exact: true }))
    .toHaveAttribute('data-tone', 'neutral')
})

test('a badge with a tone writes the tone', async () => {
  await render(<Badge tone="success">Paid</Badge>)
  await expect
    .element(page.getByText('Paid', { exact: true }))
    .toHaveAttribute('data-tone', 'success')
})

// beacon-allow ui-design-tests: the colour is the only result of a tone rule that an app adds with CSS (decision 0019)
test('a custom badge tone uses the colors from its CSS rule', async () => {
  await render(
    <>
      <style>{`[data-tone='brand'] { --tone: rgb(124, 58, 237); --tone-foreground: rgb(109, 40, 217); }`}</style>
      <Badge tone="brand">Brand</Badge>
    </>
  )
  await expect.element(page.getByText('Brand', { exact: true })).toHaveStyle({
    color: 'rgb(109, 40, 217)',
    backgroundColor: computedFill('rgb(124, 58, 237)'),
  })
})

// beacon-allow ui-design-tests: the colour is the only result of a tone rule that an app adds with CSS (decision 0019)
test('a badge falls back to neutral for a tone without a CSS rule', async () => {
  const neutral = computedColour('var(--muted-foreground)')
  await render(<Badge tone="nope">Unknown</Badge>)
  await expect.element(page.getByText('Unknown', { exact: true })).toHaveStyle({
    color: neutral,
    backgroundColor: computedFill(neutral),
  })
})

test('a badge uses the element supplied by the render prop', async () => {
  await render(<Badge render={<a href="/orders?paid=1" />}>Paid</Badge>)
  await expect
    .element(page.getByRole('link', { name: 'Paid' }))
    .toHaveAttribute('href', '/orders?paid=1')
})

test('a badge group renders each badge inside it', async () => {
  await render(
    <BadgeGroup aria-label="Tags">
      <Badge>Priority</Badge>
      <Badge>Express</Badge>
    </BadgeGroup>
  )
  const group = page.getByLabelText('Tags')

  await expect.element(group.getByText('Priority', { exact: true })).toBeVisible()
  await expect.element(group.getByText('Express', { exact: true })).toBeVisible()
})

test('a badge group exposes its slot for theming', async () => {
  await render(
    <BadgeGroup aria-label="Tags">
      <Badge>Priority</Badge>
    </BadgeGroup>
  )

  await expect.element(page.getByLabelText('Tags')).toHaveAttribute('data-slot', 'badge-group')
})
