/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CalloutNode, PanelNode, SectionNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { elementFor, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** Neither block reads the client; the provider needs one all the same. */
const client = {} as BacklitClientContract

/** A tick standing in for an application's icon set. */
const icons = { truck: () => <svg data-testid="truck-icon" /> }

function renderNode(node: CalloutNode | PanelNode | SectionNode): ReturnType<typeof render> {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BacklitProvider
        client={client}
        icons={icons}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

function calloutNode(node: Partial<CalloutNode> = {}): CalloutNode {
  return { kind: 'callout', text: 'This order has already shipped.', ...node }
}

describe('CalloutBlock', () => {
  test('draws what the notice says', () => {
    renderNode(calloutNode())

    expect(screen.getByText('This order has already shipped.')).toBeInTheDocument()
  })

  test('draws the line above the text when it has one', () => {
    renderNode(calloutNode({ title: 'Shipped' }))

    expect(screen.getByText('Shipped')).toBeInTheDocument()
    expect(screen.getByText('This order has already shipped.')).toBeInTheDocument()
  })

  test('draws no title when the notice has none', () => {
    renderNode(calloutNode())

    expect(screen.queryByText('Shipped')).not.toBeInTheDocument()
  })

  test('draws the icon its token names', () => {
    renderNode(calloutNode({ icon: 'truck' }))

    expect(screen.getByTestId('truck-icon')).toBeInTheDocument()
  })

  test('draws no icon for a token the registry does not have', () => {
    renderNode(calloutNode({ icon: 'nonesuch' }))

    expect(screen.queryByTestId('truck-icon')).not.toBeInTheDocument()
    expect(screen.getByText('This order has already shipped.')).toBeInTheDocument()
  })

  test('shows how seriously to take it without the payload naming a colour', () => {
    const { container } = renderNode(calloutNode({ tone: 'warning' }))
    const alert = container.querySelector('[data-slot=alert]')

    expect(alert?.className).toContain('warning')
  })

  test('reads as neutral when the notice declares no tone', () => {
    const { container } = renderNode(calloutNode())
    const alert = container.querySelector('[data-slot=alert]')

    expect(alert?.className).not.toContain('warning')
    expect(alert?.className).not.toContain('destructive')
  })
})

describe('SectionBlock | aside', () => {
  const band = (aside?: SectionNode['slots']['aside']): SectionNode => ({
    kind: 'section',
    title: 'Basket',
    slots: {
      content: [calloutNode({ text: 'In the band' })],
      ...(aside && { aside }),
    },
  })

  test('draws what sits beside the band as well as the band', () => {
    renderNode(band([calloutNode({ text: 'Beside the band' })]))

    expect(screen.getByText('In the band')).toBeInTheDocument()
    expect(screen.getByText('Beside the band')).toBeInTheDocument()
  })

  test('draws the band at full width when nothing sits beside it', () => {
    const { container } = renderNode(band())
    const regions = container.querySelector('section > div')

    expect(regions?.className).not.toContain('grid-cols')
    expect(screen.getByText('In the band')).toBeInTheDocument()
  })

  test('sets the two regions side by side when something does', () => {
    const { container } = renderNode(band([calloutNode({ text: 'Beside the band' })]))
    const regions = container.querySelector('section > div')

    expect(regions?.className).toContain('grid-cols')
  })

  test('keeps the band ahead of what sits beside it in reading order', () => {
    renderNode(band([calloutNode({ text: 'Beside the band' })]))

    const position = screen
      .getByText('In the band')
      .compareDocumentPosition(screen.getByText('Beside the band'))

    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('PanelBlock | header and footer', () => {
  function panelNode(node: Partial<PanelNode> = {}): PanelNode {
    return { kind: 'panel', slots: { content: [calloutNode({ text: 'Inside' })] }, ...node }
  }

  test('draws neither a header nor a closing line when the panel has neither', () => {
    const { container } = renderNode(panelNode())

    expect(container.querySelector('[data-slot=card-frame-header]')).toBeNull()
    expect(container.querySelector('[data-slot=card-frame-footer]')).toBeNull()
    expect(screen.getByText('Inside')).toBeInTheDocument()
  })

  test('draws the title, the quieter line under it, and the badge', () => {
    renderNode(
      panelNode({
        title: 'Payout',
        description: 'Paid every Friday',
        badge: 'Draft',
        badgeTone: 'warning',
      })
    )

    expect(screen.getByText('Payout')).toBeInTheDocument()
    expect(screen.getByText('Paid every Friday')).toBeInTheDocument()
    expect(screen.getByText('Draft')).toBeInTheDocument()
  })

  test('shows a badge tone without the payload naming a colour', () => {
    // The variant is read through the badge's own hook rather than the class
    // string: every badge carries `aria-invalid:border-destructive` in its base
    // classes, so searching the string for a colour name answers for any badge.
    const toned = renderNode(panelNode({ title: 'Payout', badge: 'Draft', badgeTone: 'danger' }))
    expect(screen.getByText('Draft').className).toContain('cn-badge-variant-destructive')
    toned.unmount()

    // A badge declaring no tone reads as plain standing, not as bad news.
    renderNode(panelNode({ title: 'Payout', badge: 'Draft' }))
    expect(screen.getByText('Draft').className).toContain('cn-badge-variant-secondary')
    expect(screen.getByText('Draft').className).not.toContain('cn-badge-variant-destructive')
  })

  test('draws the icon a title names, and none for a name the registry lacks', () => {
    const known = renderNode(panelNode({ title: 'Payout', titleIcon: 'truck' }))
    expect(screen.getByTestId('truck-icon')).toBeInTheDocument()
    known.unmount()

    renderNode(panelNode({ title: 'Payout', titleIcon: 'nonesuch' }))
    expect(screen.queryByTestId('truck-icon')).not.toBeInTheDocument()
    expect(screen.getByText('Payout')).toBeInTheDocument()
  })

  test('draws the footnote under everything the panel holds', () => {
    const { container } = renderNode(
      panelNode({ footnote: 'Rates are estimated', footnoteIcon: 'truck' })
    )

    expect(screen.getByText('Rates are estimated')).toBeInTheDocument()
    expect(screen.getByTestId('truck-icon')).toBeInTheDocument()

    const position = screen
      .getByText('Inside')
      .compareDocumentPosition(elementFor(container, '[data-slot=card-footer]'))
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
