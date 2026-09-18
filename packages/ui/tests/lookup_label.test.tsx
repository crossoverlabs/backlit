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

/** A form with one searched ref, seeded with the pair of a company. */
function companyForm(initial: Record<string, unknown>): FormNode {
  return {
    kind: 'form',
    target: { resource: 'orders', action: 'place' },
    clear: { label: 'Clear' },
    initial,
    slots: {
      content: [
        {
          kind: 'form-fields',
          fields: [
            {
              kind: 'ref',
              name: 'company',
              label: 'Company',
              display: { kind: 'text', name: 'name', label: '' },
              inputVariant: {
                kind: 'search',
                lookup: { kind: 'lookup', resource: 'companies', name: 'search' },
                value: 'id',
                label: 'name',
              },
            },
          ],
        },
      ],
    },
  }
}

const acme = { value: 'cus_42', label: 'Acme Corp' }
const globex = { value: 'cus_99', label: 'Globex' }

function renderForm(node: FormNode) {
  const client = {
    getLookup: vi.fn().mockResolvedValue({
      kind: 'success',
      status: 200,
      node: {
        kind: 'lookup',
        fields: [{ kind: 'text', name: 'name', label: '' }],
        data: [{ id: 'cus_99', name: 'Globex' }],
      },
    }),
    runAction: vi.fn(),
  } as unknown as BacklitClientContract
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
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

/** Opens the picker and takes the one record the lookup answers with. */
async function pickGlobex() {
  const input = screen.getByRole('combobox')
  fireEvent.focus(input)
  fireEvent.keyDown(input, { key: 'ArrowDown' })
  fireEvent.click(await screen.findByRole('option', { name: 'Globex' }))
  await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('Globex'))
}

describe('LookupSearchInput | the label follows the store', () => {
  test('shows the label of the initial pair', () => {
    renderForm(companyForm({ company: acme }))

    expect(screen.getByRole('combobox')).toHaveValue('Acme Corp')
  })

  test('goes back to the initial label when the form is cleared after a pick', async () => {
    renderForm(companyForm({ company: acme }))
    await pickGlobex()

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('Acme Corp'))
  })

  test('shows the label of the pair a new node carries', async () => {
    const { refresh } = renderForm(companyForm({ company: acme }))

    refresh(companyForm({ company: globex }))

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('Globex'))
  })

  test('keeps the label of a pick when a new node arrives', async () => {
    const { refresh } = renderForm(companyForm({ company: acme }))
    await pickGlobex()

    refresh(companyForm({ company: { value: 'cus_7', label: 'Initech' } }))

    // The pick is a dirty value, so the form keeps it, and the label with it.
    expect(screen.getByRole('combobox')).toHaveValue('Globex')
  })
})
