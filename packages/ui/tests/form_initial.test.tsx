/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FormNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A form of two text fields, with the initial values a response carried. */
function formNode(initial: Record<string, unknown>): FormNode {
  return {
    kind: 'form',
    target: { resource: 'settings', action: 'save' },
    initial,
    slots: {
      content: [
        {
          kind: 'form-fields',
          fields: [
            { kind: 'text', name: 'name', label: 'Name' },
            { kind: 'text', name: 'email', label: 'Email' },
          ],
        },
      ],
    },
  }
}

/**
 * Renders a form the way a page does, and returns a way to hand the same
 * instance a new node, which is what a refresh of the page or the zone does.
 */
function renderForm(node: FormNode, runAction = vi.fn()) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const client = { runAction } as unknown as BacklitClientContract
  const tree = (current: FormNode) => (
    <QueryClientProvider client={queryClient}>
      <BacklitProvider
        client={client}
        link={testLink}
        navigate={testNavigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={current} />
      </BacklitProvider>
    </QueryClientProvider>
  )
  const { rerender } = render(tree(node))

  return { refresh: (next: FormNode) => rerender(tree(next)) }
}

describe('FormBlock | new initial values', () => {
  test('shows the initial values of a new node', async () => {
    const { refresh } = renderForm(formNode({ name: 'Virk', email: 'Virk@Example.com' }))
    expect(screen.getByLabelText('Email')).toHaveValue('Virk@Example.com')

    refresh(formNode({ name: 'Virk', email: 'virk@example.com' }))

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue('virk@example.com'))
  })

  test('keeps a value the person is editing, and updates the rest', async () => {
    const { refresh } = renderForm(formNode({ name: 'Virk', email: 'old@example.com' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Harminder' } })

    refresh(formNode({ name: 'Virk', email: 'new@example.com' }))

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue('new@example.com'))
    expect(screen.getByLabelText('Name')).toHaveValue('Harminder')
  })

  test('shows what the server saved, after a submit and a refresh', async () => {
    const runAction = vi.fn().mockResolvedValue({ kind: 'refresh', status: 200 })
    const { refresh } = renderForm(formNode({ name: 'Virk', email: '' }), runAction)

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'Virk@Example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(runAction).toHaveBeenCalledOnce())

    // The refetch answers with the address as the server normalised it.
    refresh(formNode({ name: 'Virk', email: 'virk@example.com' }))

    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveValue('virk@example.com'))
  })
})
