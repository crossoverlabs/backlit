/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DatalistNode, Field } from '@backlit/contract'
import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'

import { BacklitNode } from '../src/node.tsx'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract } from '../src/types.ts'
import { testLink, testNavigate } from './harness.tsx'

/** The block reads nothing from the client; the provider needs one all the same. */
const client = {} as BacklitClientContract

const target = {
  resource: 'customers',
  view: 'detail',
  displayKey: 'name',
  linkIdentifier: 'id',
}

/** Draws one field over one record, which is the smallest thing that renders a value. */
function renderField(field: Field, data: Record<string, unknown>): ReturnType<typeof render> {
  const node: DatalistNode = { kind: 'datalist', meta: { fields: [field] }, data }

  return render(
    <BacklitProvider client={client} link={testLink} navigate={testNavigate}>
      <BacklitNode node={node} />
    </BacklitProvider>
  )
}

describe('RefDisplay', () => {
  test('links to the row it points at, addressed by the identifier it carries', () => {
    renderField(
      { kind: 'ref', key: 'customer', label: 'Customer', target },
      { customer: { name: 'Ada Lovelace', id: 42 } }
    )

    const link = screen.getByRole('link', { name: 'Ada Lovelace' })
    expect(link).toHaveAttribute('href', '/customers/detail/42')
  })

  test('draws a run of links when the ref points at several', () => {
    renderField(
      { kind: 'ref', key: 'customer', label: 'Customers', target, cardinality: 'many' },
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

  test('draws plain text when the identifier came through empty', () => {
    renderField(
      { kind: 'ref', key: 'customer', label: 'Customer', target },
      { customer: { name: 'Ada Lovelace', id: null } }
    )

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('HasDisplay', () => {
  test('draws the records pointing back as text, not as links', () => {
    renderField(
      { kind: 'has', key: 'orders', label: 'Orders', target, cardinality: 'many' },
      {
        orders: [
          { name: 'A-1042', id: 1 },
          { name: 'A-1043', id: 2 },
        ],
      }
    )

    expect(screen.getByText('A-1042, A-1043')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
