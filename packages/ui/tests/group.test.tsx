/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { CalloutNode, GroupNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** The group does not read the client. */
const client = {} as BacklitClientContract

function callout(text: string): CalloutNode {
  return { kind: 'callout', text }
}

function renderGroup(node: GroupNode): ReturnType<typeof render> {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('GroupBlock', () => {
  test('draws every child in document order', () => {
    renderGroup({ kind: 'group', slots: { content: [callout('First'), callout('Second')] } })

    const position = screen.getByText('First').compareDocumentPosition(screen.getByText('Second'))
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  test('uses equal responsive tracks without drawing a card', () => {
    const { container } = renderGroup({
      kind: 'group',
      slots: { content: [callout('First'), callout('Second')] },
    })
    const group = container.firstElementChild

    expect(group?.className).toContain('repeat(auto-fit')
    expect(group?.className).toContain('items-start')
    expect(group?.querySelector('[data-slot=card]')).toBeNull()
  })

  test('draws a nested group through the same block registry', () => {
    renderGroup({
      kind: 'group',
      slots: {
        content: [
          callout('Outer'),
          { kind: 'group', slots: { content: [callout('Inner one'), callout('Inner two')] } },
        ],
      },
    })

    expect(screen.getByText('Outer')).toBeInTheDocument()
    expect(screen.getByText('Inner one')).toBeInTheDocument()
    expect(screen.getByText('Inner two')).toBeInTheDocument()
  })
})
