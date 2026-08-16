/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { parseSearchParams, stringifySearchParams } from '../src/search_params.ts'

test.group('parseSearchParams', () => {
  test('reads a field under a keyword and a zone field one level deeper', ({ assert }) => {
    assert.deepEqual(parseSearchParams('f[name]=virk&p[page]=2&f[orders][date-range]=aa..bb'), {
      f: { name: 'virk', orders: { 'date-range': 'aa..bb' } },
      p: { page: '2' },
    })
  })

  test('accepts a leading question mark, which new URL().search carries', ({ assert }) => {
    assert.deepEqual(parseSearchParams('?f[name]=virk'), { f: { name: 'virk' } })
  })

  test('reads a repeated key as an array in URL order, at both scopes', ({ assert }) => {
    assert.deepEqual(
      parseSearchParams('f[status]=a&f[status]=b&f[queue][status]=paid&f[queue][status]=pending'),
      {
        f: { status: ['a', 'b'], queue: { status: ['paid', 'pending'] } },
      }
    )
  })

  test('keeps the group and drops the scalar when one name is both', ({ assert }) => {
    assert.deepEqual(parseSearchParams('f[queue]=x&f[queue][status]=y'), {
      f: { queue: { status: 'y' } },
    })
  })

  test('keeps unknown keys and empty values', ({ assert }) => {
    assert.deepEqual(parseSearchParams('utm_source=mail&f[search]='), {
      utm_source: 'mail',
      f: { search: '' },
    })
  })

  test('parses an empty string and a bare question mark to an empty state', ({ assert }) => {
    assert.deepEqual(parseSearchParams(''), {})
    assert.deepEqual(parseSearchParams('?'), {})
  })
})

test.group('stringifySearchParams', () => {
  test('writes fields bracketed under keywords, arrays as repeated keys', ({ assert }) => {
    const text = stringifySearchParams({
      f: { status: 'active', queue: { status: ['paid', 'pending'], search: 'boots' } },
      p: { page: '2' },
    })

    assert.equal(
      decodeURIComponent(text),
      'f[status]=active&f[queue][status]=paid&f[queue][status]=pending&f[queue][search]=boots&p[page]=2'
    )
  })

  test('round-trips, except a one-member array comes back as a string', ({ assert }) => {
    const state = {
      f: { status: ['a', 'b'], queue: { search: 'boots' } },
      p: { page: '2', queue: { page: '5' } },
      s: { by: '-created,title' },
    }
    assert.deepEqual(parseSearchParams(stringifySearchParams(state)), state)

    // The URL cannot spell the difference between ['a'] and 'a'. The filter
    // kinds accept both, so nothing downstream can observe it.
    assert.deepEqual(parseSearchParams(stringifySearchParams({ f: { status: ['a'] } })), {
      f: { status: 'a' },
    })
  })
})
