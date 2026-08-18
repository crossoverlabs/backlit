/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test } from 'vitest'

import { appliedSortOf, dropDependentState, nextSortValue, pageOf } from '../src/search_state.ts'

/** The dependent keywords a registered paginator gives the synchronizer. */
const dependents = new Set(['p'])

describe('dropDependentState', () => {
  test('a view-scope write removes the dependent groups whole', () => {
    const next = dropDependentState(
      {
        f: { status: 'active' },
        p: { page: '4', orders: { page: '2' } },
        s: { by: '-created' },
      },
      dependents,
      undefined
    )

    expect(next).toEqual({ f: { status: 'active' }, s: { by: '-created' } })
  })

  test("a zone write removes only that zone's dependent sub-object", () => {
    const next = dropDependentState(
      {
        f: { orders: { status: 'paid' } },
        p: { page: '4', orders: { page: '2' }, activity: { page: '7' } },
      },
      dependents,
      'orders'
    )

    expect(next).toEqual({
      f: { orders: { status: 'paid' } },
      p: { page: '4', activity: { page: '7' } },
    })
  })

  test('removes a dependent group left empty by a zone write', () => {
    const next = dropDependentState({ p: { orders: { page: '2' } } }, dependents, 'orders')

    expect(next).toEqual({})
  })

  test('keeps sorting: a sort order is a preference, not a position', () => {
    const next = dropDependentState(
      { s: { by: '-created', orders: { by: 'name' } } },
      dependents,
      'orders'
    )

    expect(next).toEqual({ s: { by: '-created', orders: { by: 'name' } } })
  })

  test('keeps unknown root keys in both boundaries', () => {
    const state = { utm_source: 'mail', p: { page: '2' } }

    expect(dropDependentState(state, dependents, undefined)).toEqual({ utm_source: 'mail' })
    expect(dropDependentState(state, dependents, 'orders')).toEqual(state)
  })

  test('removes nothing when no dependent keyword is registered', () => {
    const state = { p: { page: '2' }, s: { by: '-created' } }

    expect(dropDependentState(state, new Set(), undefined)).toEqual(state)
  })
})

describe('pageOf', () => {
  test('reads the page from the member scope', () => {
    expect(pageOf({ p: { page: '3' } }, 'p', undefined, 'page')).toBe(3)
    expect(pageOf({ p: { orders: { page: '5' } } }, 'p', 'orders', 'page')).toBe(5)
  })

  test.for([
    {},
    { p: { page: '' } },
    { p: { page: '0' } },
    { p: { page: 'x' } },
    { p: { page: '2.5' } },
  ])('anything but a whole number of one or more reads as page one: %o', (search) => {
    expect(pageOf(search, 'p', undefined, 'page')).toBe(1)
  })

  test('reads a renamed field', () => {
    expect(pageOf({ p: { customers_page: '2' } }, 'p', undefined, 'customers_page')).toBe(2)
  })
})

describe('appliedSortOf', () => {
  const columns = ['created', 'title']

  test('reads priority order, direction and scope', () => {
    expect(appliedSortOf({ s: { by: '-created,title' } }, 's', undefined, 'by', columns)).toEqual([
      { column: 'created', direction: 'desc' },
      { column: 'title', direction: 'asc' },
    ])
    expect(appliedSortOf({ s: { queue: { by: 'title' } } }, 's', 'queue', 'by', columns)).toEqual([
      { column: 'title', direction: 'asc' },
    ])
  })

  test('drops an undeclared column, an empty entry, and a repeated column', () => {
    expect(
      appliedSortOf({ s: { by: 'bogus,,-title,title' } }, 's', undefined, 'by', columns)
    ).toEqual([{ column: 'title', direction: 'desc' }])
  })

  test('an absent or empty value reads as unsorted', () => {
    expect(appliedSortOf({}, 's', undefined, 'by', columns)).toEqual([])
    expect(appliedSortOf({ s: { by: '' } }, 's', undefined, 'by', columns)).toEqual([])
  })
})

describe('nextSortValue', () => {
  test('a plain click replaces and cycles the clicked column', () => {
    expect(nextSortValue([], 'created', false)).toBe('created')
    expect(nextSortValue([{ column: 'created', direction: 'asc' }], 'created', false)).toBe(
      '-created'
    )
    expect(nextSortValue([{ column: 'created', direction: 'desc' }], 'created', false)).toBe('')
  })

  test('a plain click on another column drops the applied one', () => {
    expect(nextSortValue([{ column: 'created', direction: 'desc' }], 'title', false)).toBe('title')
  })

  test('an extending click adds a new column at the end', () => {
    expect(nextSortValue([{ column: 'created', direction: 'desc' }], 'title', true)).toBe(
      '-created,title'
    )
  })

  test('an extending click cycles a column in its place', () => {
    const applied = [
      { column: 'created', direction: 'asc' as const },
      { column: 'title', direction: 'asc' as const },
    ]

    expect(nextSortValue(applied, 'created', true)).toBe('-created,title')
    expect(nextSortValue(applied, 'title', true)).toBe('created,-title')
  })

  test('an extending click on a descending column removes it and keeps the rest', () => {
    expect(
      nextSortValue(
        [
          { column: 'created', direction: 'desc' },
          { column: 'title', direction: 'asc' },
        ],
        'created',
        true
      )
    ).toBe('title')
  })
})
