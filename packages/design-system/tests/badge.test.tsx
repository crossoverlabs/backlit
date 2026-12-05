import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Badge, BadgeGroup } from '../src/main.ts'

test('a badge shows its text and gives a theme its slot and its default variant', async () => {
  await render(<Badge>Paid</Badge>)
  const badge = page.getByText('Paid')

  await expect.element(badge).toHaveAttribute('data-slot', 'badge')
  await expect.element(badge).toHaveClass('cn-badge', 'cn-badge-variant-default')
})

test.each(['secondary', 'destructive', 'success', 'warning', 'info', 'outline'] as const)(
  'a %s badge gives a theme its variant class',
  async (variant) => {
    await render(<Badge variant={variant}>Paid</Badge>)
    await expect.element(page.getByText('Paid')).toHaveClass(`cn-badge-variant-${variant}`)
  }
)

test('a badge renders as the element of its render prop', async () => {
  await render(<Badge render={<a href="/orders?paid=1" />}>Paid</Badge>)
  await expect
    .element(page.getByRole('link', { name: 'Paid' }))
    .toHaveAttribute('href', '/orders?paid=1')
})

test('a badge group holds several badges', async () => {
  await render(
    <BadgeGroup aria-label="Tags">
      <Badge>Priority</Badge>
      <Badge>Express</Badge>
    </BadgeGroup>
  )
  const group = page.getByLabelText('Tags')

  await expect.element(group).toHaveAttribute('data-slot', 'badge-group')
  await expect.element(group).toHaveTextContent('PriorityExpress')
})
