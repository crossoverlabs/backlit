import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { FloatingStatus, IconsProvider } from '../src/main.ts'
import { elementBySlot, queryElementBySlot } from './helpers/slots.ts'

test.each([
  { icon: 'warning' as const, role: 'alert' as const, title: 'This page did not refresh.' },
  {
    icon: 'spinner' as const,
    role: 'status' as const,
    title: 'This page is taking longer than usual',
  },
])('a $icon floating status renders a $role with its title', async ({ icon, role, title }) => {
  await render(<FloatingStatus icon={icon} title={title} />)

  await expect.element(page.getByRole(role)).toHaveTextContent(title)
})

test.each([
  { icon: 'warning' as const, role: 'alert' as const },
  { icon: 'spinner' as const, role: 'status' as const },
])('a $icon floating status shows its optional description and action', async ({ icon, role }) => {
  await render(
    <FloatingStatus
      icon={icon}
      title="This page did not refresh."
      description="It shows the data from before."
      action={<button type="button">Try again</button>}
    />
  )

  const region = page.getByRole(role)
  await expect.element(region.getByText('It shows the data from before.')).toBeVisible()
  await expect.element(region.getByRole('button', { name: 'Try again' })).toBeVisible()
})

test.each([
  {
    icon: 'warning' as const,
    role: 'alert' as const,
    iconClass: 'cn-floating-status-icon-warning',
  },
  {
    icon: 'spinner' as const,
    role: 'status' as const,
    iconClass: 'cn-floating-status-icon-spinner',
  },
])(
  'a $icon floating status exposes its slots and classes for theming',
  async ({ icon, role, iconClass }) => {
    await render(
      <FloatingStatus
        icon={icon}
        title="This page did not refresh."
        description="It shows the data from before."
        action={<button type="button">Try again</button>}
      />
    )

    const root = page.getByRole(role)
    await expect.element(root).toHaveAttribute('data-slot', 'floating-status')
    await expect.element(root).toHaveAttribute('data-icon', icon)
    await expect.element(root).toHaveClass('cn-floating-status', iconClass)

    // beacon-allow ui-design-tests: the icon wrapper is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
    await expect
      .element(page.elementLocator(elementBySlot('floating-status-icon')))
      .toHaveClass('cn-floating-status-icon')

    // beacon-allow ui-design-tests: the content wrapper has no role of its own, and `data-slot` is its stable name (docs/packages.md)
    await expect
      .element(page.elementLocator(elementBySlot('floating-status-content')))
      .toHaveClass('cn-floating-status-content')

    const title = page.getByText('This page did not refresh.')
    await expect.element(title).toHaveAttribute('data-slot', 'floating-status-title')
    await expect.element(title).toHaveClass('cn-floating-status-title')

    const description = page.getByText('It shows the data from before.')
    await expect.element(description).toHaveAttribute('data-slot', 'floating-status-description')
    await expect.element(description).toHaveClass('cn-floating-status-description')

    // beacon-allow ui-design-tests: the action wrapper has no role of its own, and `data-slot` is its stable name (docs/packages.md)
    await expect
      .element(page.elementLocator(elementBySlot('floating-status-action')))
      .toHaveClass('cn-floating-status-action')
  }
)

test('a warning floating status hides its icon from assistive technology', async () => {
  await render(<FloatingStatus icon="warning" title="Part of this page did not refresh." />)
  // beacon-allow ui-design-tests: the warning icon is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const icon = page.elementLocator(elementBySlot('floating-status-icon'))

  await expect.element(icon).toHaveAttribute('aria-hidden', 'true')
})

test('a warning floating status gives its icon the warning tone', async () => {
  await render(<FloatingStatus icon="warning" title="Part of this page did not refresh." />)
  // beacon-allow ui-design-tests: the warning icon is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const icon = page.elementLocator(elementBySlot('floating-status-icon'))

  await expect.element(icon).toHaveAttribute('data-tone', 'warning')
})

test('a warning floating status draws the warning icon from the icon registry', async () => {
  await render(
    <IconsProvider icons={{ warning: () => <span>custom warning</span> }}>
      <FloatingStatus icon="warning" title="This page did not refresh." />
    </IconsProvider>
  )

  await expect.element(page.getByText('custom warning', { exact: true })).toBeVisible()
})

test('a spinner floating status hides its icon wrapper and spinner from assistive technology', async () => {
  await render(
    <FloatingStatus icon="spinner" title="Part of this page is taking longer than usual" />
  )
  // beacon-allow ui-design-tests: the icon wrapper is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const icon = page.elementLocator(elementBySlot('floating-status-icon'))
  // beacon-allow ui-design-tests: the spinner inside a floating status is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const spinner = page.elementLocator(elementBySlot('spinner'))

  await expect.element(icon).toHaveAttribute('aria-hidden', 'true')
  await expect.element(spinner).toHaveAttribute('aria-hidden', 'true')
})

test('a spinner floating status writes no tone on its icon wrapper', async () => {
  await render(
    <FloatingStatus icon="spinner" title="Part of this page is taking longer than usual" />
  )
  // beacon-allow ui-design-tests: the icon wrapper is decorative with no role or text, and `data-slot` is its stable name (docs/packages.md)
  const icon = page.elementLocator(elementBySlot('floating-status-icon'))

  await expect.element(icon).not.toHaveAttribute('data-tone')
})

test.each([
  ['warning', 'alert', 'omitted', undefined],
  ['warning', 'alert', 'null', null],
  ['spinner', 'status', 'omitted', undefined],
  ['spinner', 'status', 'null', null],
] as const)(
  'a %s floating status omits description and action wrappers when %s',
  async (icon, role, _label, absent) => {
    await render(
      <FloatingStatus
        icon={icon}
        title="Taking longer than usual"
        description={absent}
        action={absent}
      />
    )

    await expect.element(page.getByRole(role)).toHaveTextContent('Taking longer than usual')
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('floating-status-description')).toBeNull()
    // beacon-allow ui-design-tests: omitted wrapper slots have no role or text, and `data-slot` is their stable name (docs/packages.md)
    expect(queryElementBySlot('floating-status-action')).toBeNull()
  }
)

test.each([
  ['warning', 'status'],
  ['spinner', 'alert'],
] as const)('a caller can override the role of a %s floating status to %s', async (icon, role) => {
  await render(<FloatingStatus icon={icon} role={role} title="Connection unstable" />)

  await expect.element(page.getByRole(role)).toHaveTextContent('Connection unstable')
})
