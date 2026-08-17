/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DatalistNode, Field } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate, testSearchParams } from './harness.tsx'

/** The block reads nothing from the client; the provider needs one all the same. */
const client = {} as BacklitClientContract

const CUSTOMER_LINK = {
  kind: 'link' as const,
  resource: 'customers',
  view: 'detail',
}

/** The field a linked relation displays through ([[0130]]). */
const LINKED_NAME: Field = {
  kind: 'text',
  name: 'name',
  label: '',
  displayVariant: CUSTOMER_LINK,
}

/** The same display field with nothing linking it. */
const PLAIN_NAME: Field = { kind: 'text', name: 'name', label: '' }

/** Draws one field over one record, which is the smallest thing that renders a value. */
function renderField(field: Field, data: Record<string, unknown>): ReturnType<typeof render> {
  const node: DatalistNode = { kind: 'datalist', fields: [field], data }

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

describe('RefDisplay', () => {
  test('links through the display field, addressed by the resolved args', () => {
    renderField(
      {
        kind: 'ref',
        name: 'customer',
        label: 'Customer',
        display: LINKED_NAME,
      },
      { customer: { value: 'Ada Lovelace', args: [42] } }
    )

    const link = screen.getByRole('link', { name: 'Ada Lovelace' })
    expect(link).toHaveAttribute('href', '/customers/detail/42')
  })

  test('draws a run of links when the ref points at several', () => {
    renderField(
      {
        kind: 'ref',
        name: 'customer',
        label: 'Customers',
        display: LINKED_NAME,
        cardinality: 'many',
      },
      {
        customer: [
          { value: 'Ada Lovelace', args: [42] },
          { value: 'Grace Hopper', args: [7] },
        ],
      }
    )

    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute(
      'href',
      '/customers/detail/42'
    )
    expect(screen.getByRole('link', { name: 'Grace Hopper' })).toHaveAttribute(
      'href',
      '/customers/detail/7'
    )
  })

  test('draws plain text when an arg came through empty', () => {
    renderField(
      {
        kind: 'ref',
        name: 'customer',
        label: 'Customer',
        display: LINKED_NAME,
      },
      { customer: { value: 'Ada Lovelace', args: [''] } }
    )

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('HasDisplay', () => {
  test('draws the records pointing back as text when nothing links them', () => {
    renderField(
      { kind: 'has', name: 'orders', label: 'Orders', display: PLAIN_NAME, cardinality: 'many' },
      { orders: ['A-1042', 'A-1043'] }
    )

    expect(screen.getByText(/A-1042/)).toBeInTheDocument()
    expect(screen.getByText(/A-1043/)).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  test('draws each record as a link when the display field links somewhere', () => {
    renderField(
      {
        kind: 'has',
        name: 'orders',
        label: 'Orders',
        display: LINKED_NAME,
        cardinality: 'many',
      },
      { orders: [{ value: 'A-1042', args: [1] }] }
    )

    expect(screen.getByRole('link', { name: 'A-1042' })).toHaveAttribute(
      'href',
      '/customers/detail/1'
    )
  })
})
