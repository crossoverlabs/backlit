/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FormNode } from '@backlit/contract'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** A lookup client that answers every ask with the states of one country. */
function statesClient() {
  return {
    getLookup: vi.fn().mockResolvedValue({
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [
          { kind: 'text', name: 'code', label: '' },
          { kind: 'text', name: 'name', label: '' },
        ],
        data: [
          { code: 'CA', name: 'California' },
          { code: 'NY', name: 'New York' },
        ],
      },
    }),
  } as unknown as BacklitClientContract
}

/**
 * A form with a country text input and a state list that follows it
 * ([[0154]]): the state's lookup takes the country as its one arg.
 */
function dependentForm(initial?: Record<string, unknown>): FormNode {
  return {
    kind: 'form',
    target: { resource: 'orders', action: 'place' },
    ...(initial !== undefined && { initial }),
    slots: {
      content: [
        {
          kind: 'form-fields',
          fields: [
            { kind: 'text', name: 'country', label: 'Country' },
            {
              kind: 'ref',
              name: 'state',
              label: 'State',
              display: { kind: 'text', name: 'name', label: '' },
              inputVariant: {
                kind: 'options',
                lookup: {
                  kind: 'lookup',
                  resource: 'states',
                  name: 'byCountry',
                  args: [{ path: 'country' }],
                },
                value: 'code',
                label: 'name',
              },
            },
          ],
        },
      ],
    },
  }
}

function renderForm(node: FormNode, client: BacklitClientContract) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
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

describe('lookup args', () => {
  test('asks nothing until every arg holds a value, then sends the args', async () => {
    const client = statesClient()
    renderForm(dependentForm(), client)

    const state = screen.getByRole('combobox', { name: 'State' })
    expect(state).toHaveAttribute('data-disabled')
    expect(client.getLookup).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Country'), { target: { value: 'US' } })

    await waitFor(() =>
      expect(client.getLookup).toHaveBeenCalledWith('states', 'byCountry', '', ['US'])
    )
    await waitFor(() => expect(state).not.toHaveAttribute('data-disabled'))
  })

  test('fetches at mount for a filled arg, and clears the value when the arg changes', async () => {
    const client = statesClient()
    renderForm(dependentForm({ country: 'US', state: 'CA' }), client)

    await waitFor(() =>
      expect(client.getLookup).toHaveBeenCalledWith('states', 'byCountry', '', ['US'])
    )

    // The mount run keeps the initial value: the list shows its label.
    const state = screen.getByRole('combobox', { name: 'State' })
    await waitFor(() => expect(state).toHaveTextContent('California'))

    fireEvent.change(screen.getByLabelText('Country'), { target: { value: 'CA' } })

    await waitFor(() =>
      expect(client.getLookup).toHaveBeenCalledWith('states', 'byCountry', '', ['CA'])
    )
    await waitFor(() => expect(state).not.toHaveTextContent('California'))
  })
})
