import type { CalloutBlock } from '@usebacklit/protocol'
import { expect, onTestFinished, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'

import { builtinBlocks, Slot, type BlockProps } from '../src/main.ts'
import { axeViolations } from './helpers/axe.ts'
import { createBacklitTestProvider } from './helpers/backlit_provider.tsx'
import type {} from './helpers/blocks.ts'
import { elementBySlot, elementsBySlot } from './helpers/slots.ts'

test('a callout block renders its title through Slot without registering blocks on BacklitProvider', async () => {
  const { Provider } = createBacklitTestProvider()

  await render(<Slot nodes={[{ kind: 'callout', title: 'Payment overdue' }]} />, {
    wrapper: Provider,
  })

  await expect.element(page.getByText('Payment overdue', { exact: true })).toBeVisible()
})

test('a callout block renders its description below the title', async () => {
  const { Provider } = createBacklitTestProvider()

  await render(
    <Slot
      nodes={[
        {
          kind: 'callout',
          title: 'Payment overdue',
          description: 'Send a reminder to the customer.',
        },
      ]}
    />,
    { wrapper: Provider }
  )

  await expect
    .element(page.getByText('Send a reminder to the customer.', { exact: true }))
    .toBeVisible()
})

test('a callout block without a description omits the callout description element', async () => {
  const { Provider } = createBacklitTestProvider()

  await render(<Slot nodes={[{ kind: 'callout', title: 'Payment overdue' }]} />, {
    wrapper: Provider,
  })

  await expect.element(page.getByText('Payment overdue', { exact: true })).toBeVisible()
  // beacon-allow ui-design-tests: omitted description slots have no ARIA role or text, and `data-slot` is their stable name (docs/packages.md)
  expect(elementsBySlot('callout-description')).toEqual([])
})

test('a callout block without a tone defaults to the neutral tone', async () => {
  const { Provider } = createBacklitTestProvider()

  await render(<Slot nodes={[{ kind: 'callout', title: 'Payment overdue' }]} />, {
    wrapper: Provider,
  })

  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  await expect
    .element(page.elementLocator(elementBySlot('callout')))
    .toHaveAttribute('data-tone', 'neutral')
})

test.each(['neutral', 'info', 'success', 'warning', 'danger'] as const)(
  'a callout block passes the %s tone to Callout',
  async (tone) => {
    const { Provider } = createBacklitTestProvider()

    await render(<Slot nodes={[{ kind: 'callout', title: 'Payment overdue', tone }]} />, {
      wrapper: Provider,
    })

    // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
    await expect
      .element(page.elementLocator(elementBySlot('callout')))
      .toHaveAttribute('data-tone', tone)
  }
)

test('a callout block reports no defect when rendered with the default block registry', async () => {
  const { Provider, defects } = createBacklitTestProvider()

  await render(<Slot nodes={[{ kind: 'callout', title: 'Payment overdue' }]} />, {
    wrapper: Provider,
  })
  await expect.element(page.getByText('Payment overdue', { exact: true })).toBeVisible()

  expect(defects).toEqual([])
})

test('BacklitProvider keeps the built-in callout block when an app registers other blocks', async () => {
  const { Provider, defects } = createBacklitTestProvider({
    blocks: {
      note: ({ node }) => <h2>{node.title}</h2>,
    },
  })

  await render(
    <Slot
      nodes={[
        { kind: 'note', title: 'Summary' },
        { kind: 'callout', title: 'Payment overdue' },
      ]}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('heading', { name: 'Summary' })).toBeVisible()
  await expect.element(page.getByText('Payment overdue', { exact: true })).toBeVisible()
  expect(defects).toEqual([])
})

test('BacklitProvider lets an app override the built-in callout block through blocks', async () => {
  const { Provider } = createBacklitTestProvider({
    blocks: {
      callout: ({ node }) => <aside>Custom callout: {node.title}</aside>,
    },
  })

  await render(<Slot nodes={[{ kind: 'callout', title: 'Payment overdue' }]} />, {
    wrapper: Provider,
  })

  await expect
    .element(page.getByText('Custom callout: Payment overdue', { exact: true }))
    .toBeVisible()
  // beacon-allow ui-design-tests: a callout has no ARIA role by default, so `data-slot` verifies the built-in Callout did not render
  expect(elementsBySlot('callout')).toEqual([])
})

test('an app overriding callout can delegate selected cases to builtinBlocks.callout', async () => {
  const BuiltinCalloutBlock = builtinBlocks.callout
  function CustomCalloutBlock(props: BlockProps<CalloutBlock>) {
    if (props.node.tone === 'danger') {
      return <aside role="alert">Urgent: {props.node.title}</aside>
    }
    return <BuiltinCalloutBlock {...props} />
  }

  const { Provider } = createBacklitTestProvider({
    blocks: { callout: CustomCalloutBlock },
  })

  await render(
    <Slot
      nodes={[
        { kind: 'callout', title: 'Card declined', tone: 'danger' },
        { kind: 'callout', title: 'Sync scheduled', tone: 'info' },
      ]}
    />,
    { wrapper: Provider }
  )

  await expect.element(page.getByRole('alert')).toHaveTextContent('Urgent: Card declined')
  await expect.element(page.getByText('Sync scheduled', { exact: true })).toBeVisible()
  // beacon-allow ui-design-tests: a callout has no ARIA role by default, and `data-slot` is its stable name (docs/packages.md)
  await expect
    .element(page.elementLocator(elementBySlot('callout')))
    .toHaveAttribute('data-tone', 'info')
})

// beacon-allow ui/testing.md: axe-core checks every state, but light-mode `success`, `warning`, and `danger` fail `color-contrast` on the shared `--tone-foreground` tokens in `design-system` (emerald-600, amber-600, rose-600), which are tracked under Discovered work
test.each(['neutral', 'info'] as const)(
  'a %s callout block rendered through Slot has no axe-core violations in light mode',
  async (tone) => {
    const { Provider } = createBacklitTestProvider()

    await render(
      <Slot
        nodes={[
          {
            kind: 'callout',
            title: 'Automatic tax calculation enabled',
            description: 'Regional tax rates now apply to all newly created invoices.',
            tone,
          },
        ]}
      />,
      { wrapper: Provider }
    )
    await expect
      .element(page.getByText('Automatic tax calculation enabled', { exact: true }))
      .toBeVisible()

    expect(await axeViolations()).toEqual([])
  }
)

test.each(['neutral', 'info', 'success', 'warning', 'danger'] as const)(
  'a %s callout block rendered through Slot has no axe-core violations in dark mode',
  async (tone) => {
    document.documentElement.classList.add('dark')
    onTestFinished(() => {
      document.documentElement.classList.remove('dark')
    })
    const { Provider } = createBacklitTestProvider()

    await render(
      <Slot
        nodes={[
          {
            kind: 'callout',
            title: 'Automatic tax calculation enabled',
            description: 'Regional tax rates now apply to all newly created invoices.',
            tone,
          },
        ]}
      />,
      { wrapper: Provider }
    )
    await expect
      .element(page.getByText('Automatic tax calculation enabled', { exact: true }))
      .toBeVisible()

    expect(await axeViolations()).toEqual([])
  }
)
