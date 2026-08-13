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
  test('reads a plain key as a root value and a bracket key as a zone value', () => {
    expect(parseSearchParams('status=active&queue[status]=paid')).toEqual({
      status: 'active',
      queue: { status: 'paid' },
    })
  })

  test('accepts a leading question mark, which location.search carries', () => {
    expect(parseSearchParams('?status=active')).toEqual({ status: 'active' })
  })

  test('reads a repeated key as an array in URL order, at both levels', () => {
    expect(parseSearchParams('status=a&status=b&queue[status]=paid&queue[status]=pending')).toEqual(
      {
        status: ['a', 'b'],
        queue: { status: ['paid', 'pending'] },
      }
    )
  })

  test('reads a key that appears once as a string, never a one-member array', () => {
    expect(parseSearchParams('status=a')).toEqual({ status: 'a' })
  })

  test('keeps an empty value as an empty string', () => {
    expect(parseSearchParams('search=')).toEqual({ search: '' })
  })

  test('keeps the group and drops the scalar when one name is both', () => {
    expect(parseSearchParams('queue=x&queue[status]=y')).toEqual({ queue: { status: 'y' } })
  })

  test('passes a deeper key through as a nested object', () => {
    // An invalid state: it cannot appear on its own, and the server-side
    // filters ignore it. Parsing is spelling, not validation.
    expect(parseSearchParams('a[b][c]=x')).toEqual({ a: { b: { c: 'x' } } })
  })

  test('keeps unknown keys', () => {
    expect(parseSearchParams('utm_source=mail&status=active')).toEqual({
      utm_source: 'mail',
      status: 'active',
    })
  })

  test('parses an empty string and a bare question mark to an empty state', () => {
    expect(parseSearchParams('')).toEqual({})
    expect(parseSearchParams('?')).toEqual({})
  })
})

describe('stringifySearchParams', () => {
  test('writes root values plain, zone values bracketed, arrays as repeated keys', () => {
    const text = stringifySearchParams({
      status: 'active',
      queue: { status: ['paid', 'pending'], search: 'boots' },
    })

    expect(decodeURIComponent(text)).toBe(
      'status=active&queue[status]=paid&queue[status]=pending&queue[search]=boots'
    )
  })

  test('writes an empty state as an empty string', () => {
    expect(stringifySearchParams({})).toBe('')
  })

  test('round-trips, except a one-member array comes back as a string', () => {
    const state = { status: ['a', 'b'], queue: { search: 'boots' } }
    expect(parseSearchParams(stringifySearchParams(state))).toEqual(state)

    // The URL cannot spell the difference between ['a'] and 'a'. The filter
    // kinds accept both, so nothing downstream can observe it.
    expect(parseSearchParams(stringifySearchParams({ status: ['a'] }))).toEqual({ status: 'a' })
  })
})
