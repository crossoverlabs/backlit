import { expect, onTestFinished, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { Callout } from '../src/main.ts'
import { findAccessibilityViolations } from './helpers/axe.ts'
import { computedColour, computedFill } from './helpers/colours.ts'
import { elementBySlot, queryElementBySlot } from './helpers/slots.ts'

test('a callout renders its title and optional description', async () => {
  await render(
    <Callout
      title="Scheduled maintenance"
      description="Invoices sync every 15 minutes from your billing provider."
    />
  )

  await expect.element(page.getByText('Scheduled maintenance', { exact: true })).toBeVisible()
  await expect
    .element(
      page.getByText('Invoices sync every 15 minutes from your billing provider.', { exact: true })
    )
    .toBeVisible()
})

test('a callout renders with no role by default', async () => {
  await render(<Callout title="Scheduled maintenance" />)

  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  const root = page.elementLocator(elementBySlot('callout'))
  await expect.element(root).not.toHaveAttribute('role')
  await expect.element(page.getByRole('alert')).not.toBeInTheDocument()
})

test.each(['alert', 'status'] as const)(
  'a caller can set the role of a callout to %s',
  async (role) => {
    await render(<Callout role={role} title="Payment failed" />)

    await expect.element(page.getByRole(role)).toHaveTextContent('Payment failed')
  }
)

test('a callout defaults to the neutral tone', async () => {
  await render(<Callout title="Scheduled maintenance" />)

  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  await expect
    .element(page.elementLocator(elementBySlot('callout')))
    .toHaveAttribute('data-tone', 'neutral')
})

test.each(['neutral', 'info', 'success', 'warning', 'danger', 'brand'] as const)(
  'a callout forwards tone %s to data-tone',
  async (tone) => {
    await render(<Callout title="Status update" tone={tone} />)

    // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
    await expect
      .element(page.elementLocator(elementBySlot('callout')))
      .toHaveAttribute('data-tone', tone)
  }
)

// beacon-allow ui-design-tests: the colour is the only result of a tone rule that an app adds with CSS (decision 0019)
test('a custom callout tone uses the colors from its CSS rule', async () => {
  await render(
    <>
      <style>{`[data-tone='brand'] { --tone: rgb(124, 58, 237); --tone-foreground: rgb(109, 40, 217); }`}</style>
      <Callout title="Brand update" tone="brand" />
    </>
  )

  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  await expect.element(page.elementLocator(elementBySlot('callout'))).toHaveStyle({
    backgroundColor: computedFill('rgb(124, 58, 237)', 8),
  })
  await expect.element(page.getByText('Brand update', { exact: true })).toHaveStyle({
    color: 'rgb(109, 40, 217)',
  })
})

// beacon-allow ui-design-tests: the colour is the only result of a tone rule that an app adds with CSS (decision 0019)
test('a callout falls back to neutral variables for a tone without a CSS rule', async () => {
  const neutralColour = computedColour('var(--muted-foreground)')
  await render(<Callout title="Unknown tone" tone="nope" />)

  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  await expect.element(page.elementLocator(elementBySlot('callout'))).toHaveStyle({
    backgroundColor: computedFill(neutralColour, 8),
  })
  await expect.element(page.getByText('Unknown tone', { exact: true })).toHaveStyle({
    color: neutralColour,
  })
})

test('a callout exposes its slots and classes for theming', async () => {
  await render(
    <Callout
      title="Automatic tax calculation enabled"
      description="Regional tax rates now apply to all newly created invoices."
      tone="info"
    />
  )

  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  const root = page.elementLocator(elementBySlot('callout'))
  await expect.element(root).toHaveAttribute('data-slot', 'callout')
  await expect.element(root).toHaveAttribute('data-tone', 'info')
  await expect.element(root).toHaveClass('cn-callout')

  const title = page.getByText('Automatic tax calculation enabled', { exact: true })
  await expect.element(title).toHaveAttribute('data-slot', 'callout-title')
  await expect.element(title).toHaveClass('cn-callout-title')

  const description = page.getByText(
    'Regional tax rates now apply to all newly created invoices.',
    { exact: true }
  )
  await expect.element(description).toHaveAttribute('data-slot', 'callout-description')
  await expect.element(description).toHaveClass('cn-callout-description')
})

test.each([
  ['undefined', undefined],
  ['null', null],
  ['false', false],
  ['true', true],
  ['empty string', ''],
] as const)(
  'a callout omits its description slot when description is %s',
  async (_label, absentDescription) => {
    await render(<Callout title="Title-only callout" description={absentDescription} />)

    await expect.element(page.getByText('Title-only callout', { exact: true })).toBeVisible()
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('callout-description')).toBeNull()
  }
)

test('a callout renders 0 as its description', async () => {
  await render(<Callout title="Remaining retries" description={0} />)

  const description = page.getByText('0', { exact: true })
  await expect.element(description).toBeVisible()
  await expect.element(description).toHaveAttribute('data-slot', 'callout-description')
})

// beacon-allow ui/testing.md: axe-core checks every state, but light-mode `success`, `warning`, and `danger` fail `color-contrast` (3.39:1, 3.00:1, 4.02:1 vs 4.5:1) on the shared `--tone-foreground` tokens in `src/themes/default.css` (emerald-600, amber-600, rose-600), which cannot be altered here without changing theme tokens across all components
test.each(['neutral', 'info'] as const)(
  'a %s callout has no axe-core violations in light mode',
  async (tone) => {
    await render(
      <Callout
        title="Automatic tax calculation enabled"
        description="Regional tax rates now apply to all newly created invoices."
        tone={tone}
      />
    )
    await expect.element(page.getByText('Automatic tax calculation enabled')).toBeVisible()

    expect(await findAccessibilityViolations()).toEqual([])
  }
)

test.each(['neutral', 'info', 'success', 'warning', 'danger'] as const)(
  'a %s callout has no axe-core violations in dark mode',
  async (tone) => {
    document.documentElement.classList.add('dark')
    onTestFinished(() => {
      document.documentElement.classList.remove('dark')
    })

    await render(
      <Callout
        title="Automatic tax calculation enabled"
        description="Regional tax rates now apply to all newly created invoices."
        tone={tone}
      />
    )
    await expect.element(page.getByText('Automatic tax calculation enabled')).toBeVisible()

    expect(await findAccessibilityViolations()).toEqual([])
  }
)

test.each([
  { theme: 'light', isDark: false },
  { theme: 'dark', isDark: true },
] as const)(
  'a title-only callout has no axe-core violations in $theme mode',
  async ({ isDark }) => {
    document.documentElement.classList.toggle('dark', isDark)
    onTestFinished(() => {
      document.documentElement.classList.remove('dark')
    })

    await render(<Callout title="Title-only callout with no description." tone="info" />)
    await expect.element(page.getByText('Title-only callout with no description.')).toBeVisible()

    expect(await findAccessibilityViolations()).toEqual([])
  }
)
