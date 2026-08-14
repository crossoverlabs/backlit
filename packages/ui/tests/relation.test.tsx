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
  argsKeys: ['id'],
}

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
  test('links to the record it points at, addressed by the args the target derives', () => {
    renderField(
      {
        kind: 'ref',
        name: 'customer',
        label: 'Customer',
        displayKey: 'name',
        displayVariant: CUSTOMER_LINK,
      },
      { customer: { name: 'Ada Lovelace', id: 42 } }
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
        displayKey: 'name',
        displayVariant: CUSTOMER_LINK,
        cardinality: 'many',
      },
      {
        customer: [
          { name: 'Ada Lovelace', id: 42 },
          { name: 'Grace Hopper', id: 7 },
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

  test('draws plain text when a param value came through empty', () => {
    renderField(
      {
        kind: 'ref',
        name: 'customer',
        label: 'Customer',
        displayKey: 'name',
        displayVariant: CUSTOMER_LINK,
      },
      { customer: { name: 'Ada Lovelace', id: null } }
    )

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('HasDisplay', () => {
  test('draws the records pointing back as text when nothing links them', () => {
    renderField(
      { kind: 'has', name: 'orders', label: 'Orders', displayKey: 'name', cardinality: 'many' },
      {
        orders: [
          { name: 'A-1042', id: 1 },
          { name: 'A-1043', id: 2 },
        ],
      }
    )

    expect(screen.getByText(/A-1042/)).toBeInTheDocument()
    expect(screen.getByText(/A-1043/)).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  test('draws each record as a link when the display variant targets a view', () => {
    renderField(
      {
        kind: 'has',
        name: 'orders',
        label: 'Orders',
        displayKey: 'name',
        displayVariant: CUSTOMER_LINK,
        cardinality: 'many',
      },
      { orders: [{ name: 'A-1042', id: 1 }] }
    )

    expect(screen.getByRole('link', { name: 'A-1042' })).toHaveAttribute(
      'href',
      '/customers/detail/1'
    )
  })
})
