import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { Badge, BadgeGroup } from '../src/main.ts'
import { computedColour, computedFill, palette } from './helpers/colours.ts'

test('a badge shows its text and gives a theme its slot', async () => {
  await render(<Badge>Paid</Badge>)
  const badge = page.getByText('Paid')

  await expect.element(badge).toHaveAttribute('data-slot', 'badge')
  await expect.element(badge).toHaveClass('cn-badge')
})

test('a badge with no tone draws with the colours of neutral', async () => {
  await render(<Badge>Paid</Badge>)
  await expect.element(page.getByText('Paid')).toHaveStyle({
    color: 'rgb(97, 97, 97)',
    backgroundColor: computedFill('rgb(97, 97, 97)'),
  })
})

test('a badge with a tone writes the tone', async () => {
  await render(<Badge tone="success">Paid</Badge>)
  await expect.element(page.getByText('Paid')).toHaveAttribute('data-tone', 'success')
})

test('a success badge draws its text in emerald 600, on a fill of emerald 500 at 10%', async () => {
  await render(<Badge tone="success">Paid</Badge>)
  await expect.element(page.getByText('Paid')).toHaveStyle({
    color: computedColour(palette['emerald-600']),
    backgroundColor: computedFill(palette['emerald-500']),
  })
})

test('a success badge in the dark mode draws its text in emerald 400', async () => {
  await render(
    <div className="dark">
      <Badge tone="success">Paid</Badge>
    </div>
  )
  await expect.element(page.getByText('Paid')).toHaveStyle({
    color: computedColour(palette['emerald-400']),
    backgroundColor: computedFill(palette['emerald-500']),
  })
})

test.each([
  { tone: 'neutral', mode: 'light', text: 'rgb(97, 97, 97)' },
  { tone: 'info', mode: 'light', text: palette['blue-600'] },
  { tone: 'success', mode: 'light', text: palette['emerald-600'] },
  { tone: 'warning', mode: 'light', text: palette['amber-600'] },
  { tone: 'danger', mode: 'light', text: palette['rose-600'] },
  { tone: 'neutral', mode: 'dark', text: 'rgb(138, 138, 138)' },
  { tone: 'info', mode: 'dark', text: palette['blue-400'] },
  { tone: 'success', mode: 'dark', text: palette['emerald-400'] },
  { tone: 'warning', mode: 'dark', text: palette['amber-400'] },
  { tone: 'danger', mode: 'dark', text: palette['rose-400'] },
])(
  'a $tone badge in the $mode mode draws the text colour of its tone',
  async ({ tone, mode, text }) => {
    await render(
      <div className={mode}>
        <Badge tone={tone}>Status</Badge>
      </div>
    )
    await expect.element(page.getByText('Status')).toHaveStyle({ color: computedColour(text) })
  }
)

test('a tone that the app gives a rule draws in the colours of the rule', async () => {
  await render(
    <>
      <style>{`[data-tone='brand'] { --tone: rgb(124, 58, 237); --tone-foreground: rgb(109, 40, 217); }`}</style>
      <Badge tone="brand">Brand</Badge>
    </>
  )
  await expect.element(page.getByText('Brand')).toHaveStyle({
    color: 'rgb(109, 40, 217)',
    backgroundColor: computedFill('rgb(124, 58, 237)'),
  })
})

test('a tone with no rule draws as neutral', async () => {
  await render(<Badge tone="nope">Unknown</Badge>)
  await expect.element(page.getByText('Unknown')).toHaveStyle({
    color: 'rgb(97, 97, 97)',
    backgroundColor: computedFill('rgb(97, 97, 97)'),
  })
})

test('a badge renders as the element of its render prop', async () => {
  await render(<Badge render={<a href="/orders?paid=1" />}>Paid</Badge>)
  await expect
    .element(page.getByRole('link', { name: 'Paid' }))
    .toHaveAttribute('href', '/orders?paid=1')
})

test('a badge that renders as a link fills its tone at 20% on hover', async () => {
  await render(
    <Badge tone="success" render={<a href="/orders?paid=1" />}>
      Paid
    </Badge>
  )
  const link = page.getByRole('link', { name: 'Paid' })

  await userEvent.hover(link)
  await expect.element(link).toHaveStyle({
    color: computedColour(palette['emerald-600']),
    backgroundColor: computedFill(palette['emerald-500'], 20),
  })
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
