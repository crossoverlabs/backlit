/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { describe, expect, test } from 'vitest'

import { parseSearchParams, stringifySearchParams } from '../src/search_params.ts'

describe('parseSearchParams', () => {
  test('reads a field under a keyword and a zone field one level deeper', () => {
    expect(parseSearchParams('f[name]=virk&p[page]=2&f[orders][date-range]=aa..bb')).toEqual({
      f: { name: 'virk', orders: { 'date-range': 'aa..bb' } },
      p: { page: '2' },
    })
  })

  test('accepts a leading question mark, which location.search carries', () => {
    expect(parseSearchParams('?f[name]=virk')).toEqual({ f: { name: 'virk' } })
  })

  test('reads a repeated key as an array in URL order, at both scopes', () => {
    expect(
      parseSearchParams('f[status]=a&f[status]=b&f[queue][status]=paid&f[queue][status]=pending')
    ).toEqual({
      f: { status: ['a', 'b'], queue: { status: ['paid', 'pending'] } },
    })
  })

  test('reads a key that appears once as a string, never a one-member array', () => {
    expect(parseSearchParams('f[status]=a')).toEqual({ f: { status: 'a' } })
  })

  test('keeps the group and drops the scalar when one name is both', () => {
    expect(parseSearchParams('f[queue]=x&f[queue][status]=y')).toEqual({
      f: { queue: { status: 'y' } },
    })
  })

  test('passes a deeper key through as a nested object', () => {
    // An invalid state: three levels is the deepest the grammar reaches
    // ([[0124]]), and the server-side atoms ignore what sits below. Parsing
    // is spelling, not validation.
    expect(parseSearchParams('f[a][b][c]=x')).toEqual({ f: { a: { b: { c: 'x' } } } })
  })

  test('keeps unknown keys and empty values', () => {
    expect(parseSearchParams('utm_source=mail&f[search]=')).toEqual({
      utm_source: 'mail',
      f: { search: '' },
    })
  })

  test('parses an empty string and a bare question mark to an empty state', () => {
    expect(parseSearchParams('')).toEqual({})
    expect(parseSearchParams('?')).toEqual({})
  })
})

describe('stringifySearchParams', () => {
  test('writes fields bracketed under keywords, arrays as repeated keys', () => {
    const text = stringifySearchParams({
      f: { status: 'active', queue: { status: ['paid', 'pending'], search: 'boots' } },
      p: { page: '2' },
    })

    expect(decodeURIComponent(text)).toBe(
      'f[status]=active&f[queue][status]=paid&f[queue][status]=pending&f[queue][search]=boots&p[page]=2'
    )
  })

  test('writes an empty state as an empty string', () => {
    expect(stringifySearchParams({})).toBe('')
  })

  test('round-trips, except a one-member array comes back as a string', () => {
    const state = {
      f: { status: ['a', 'b'], queue: { search: 'boots' } },
      p: { page: '2', queue: { page: '5' } },
      s: { by: '-created,title' },
    }
    expect(parseSearchParams(stringifySearchParams(state))).toEqual(state)

    // The URL cannot spell the difference between ['a'] and 'a'. The filter
    // kinds accept both, so nothing downstream can observe it.
    expect(parseSearchParams(stringifySearchParams({ f: { status: ['a'] } }))).toEqual({
      f: { status: 'a' },
    })
  })
})
