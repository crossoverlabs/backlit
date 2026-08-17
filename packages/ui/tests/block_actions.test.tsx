/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { PanelNode, SectionNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { testLink, testSearchParams } from './harness.tsx'

/** Neither block reads the client; the provider needs one all the same. */
const client = {} as BacklitClientContract

/** A tick standing in for an application's icon set. */
const icons = { pencil: () => <svg data-testid="pencil-icon" /> }

function renderNode(
  node: PanelNode | SectionNode,
  navigate: NavigateFunction
): ReturnType<typeof render> {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BacklitProvider
        client={client}
        icons={icons}
        link={testLink}
        navigate={navigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('BlockActions', () => {
  test('draws a panel action and navigates to its complete target', () => {
    const navigate = vi.fn()

    renderNode(
      {
        kind: 'panel',
        title: 'Details',
        actions: [
          {
            kind: 'link',
            resource: 'products',
            view: 'edit',
            args: ['7'],
            text: 'Edit product',
            icon: 'pencil',
          },
        ],
        slots: { content: [] },
      },
      navigate
    )

    expect(screen.getByTestId('pencil-icon')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Edit product/ }))

    expect(navigate).toHaveBeenCalledWith({ resource: 'products', view: 'edit', args: ['7'] })
  })

  test('draws a section action beside the heading', () => {
    const navigate = vi.fn()

    renderNode(
      {
        kind: 'section',
        title: 'Catalog',
        actions: [{ kind: 'link', resource: 'products', view: 'create', text: 'New product' }],
        slots: { content: [] },
      },
      navigate
    )

    fireEvent.click(screen.getByRole('button', { name: 'New product' }))

    expect(navigate).toHaveBeenCalledWith({ resource: 'products', view: 'create' })
  })
})
