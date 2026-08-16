/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test } from 'vitest'

import { dropDependentState } from '../src/search_state.ts'

describe('dropDependentState', () => {
  test('a view-scope write removes the dependent groups whole', () => {
    const next = dropDependentState(
      {
        f: { status: 'active' },
        p: { page: '4', orders: { page: '2' } },
        s: { by: '-created' },
      },
      undefined
    )

    expect(next).toEqual({ f: { status: 'active' }, s: { by: '-created' } })
  })

  test('a zone write removes only that zone\'s dependent sub-object', () => {
    const next = dropDependentState(
      {
        f: { orders: { status: 'paid' } },
        p: { page: '4', orders: { page: '2' }, activity: { page: '7' } },
      },
      'orders'
    )

    expect(next).toEqual({
      f: { orders: { status: 'paid' } },
      p: { page: '4', activity: { page: '7' } },
    })
  })

  test('removes a dependent group left empty by a zone write', () => {
    const next = dropDependentState({ p: { orders: { page: '2' } } }, 'orders')

    expect(next).toEqual({})
  })

  test('keeps sorting: a sort order is a preference, not a position', () => {
    const next = dropDependentState({ s: { by: '-created', orders: { by: 'name' } } }, 'orders')

    expect(next).toEqual({ s: { by: '-created', orders: { by: 'name' } } })
  })

  test('keeps unknown root keys in both boundaries', () => {
    const state = { utm_source: 'mail', p: { page: '2' } }

    expect(dropDependentState(state, undefined)).toEqual({ utm_source: 'mail' })
    expect(dropDependentState(state, 'orders')).toEqual(state)
  })
})
