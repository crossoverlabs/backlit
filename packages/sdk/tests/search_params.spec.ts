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
  test('reads a plain key as a root value and a bracket key as a zone value', ({ assert }) => {
    assert.deepEqual(parseSearchParams('status=active&queue[status]=paid'), {
      status: 'active',
      queue: { status: 'paid' },
    })
  })

  test('accepts a leading question mark, which new URL().search carries', ({ assert }) => {
    assert.deepEqual(parseSearchParams('?status=active'), { status: 'active' })
  })

  test('reads a repeated key as an array in URL order, at both levels', ({ assert }) => {
    assert.deepEqual(
      parseSearchParams('status=a&status=b&queue[status]=paid&queue[status]=pending'),
      {
        status: ['a', 'b'],
        queue: { status: ['paid', 'pending'] },
      }
    )
  })

  test('keeps the group and drops the scalar when one name is both', ({ assert }) => {
    assert.deepEqual(parseSearchParams('queue=x&queue[status]=y'), { queue: { status: 'y' } })
  })

  test('keeps unknown keys and empty values', ({ assert }) => {
    assert.deepEqual(parseSearchParams('utm_source=mail&search='), {
      utm_source: 'mail',
      search: '',
    })
  })

  test('parses an empty string and a bare question mark to an empty state', ({ assert }) => {
    assert.deepEqual(parseSearchParams(''), {})
    assert.deepEqual(parseSearchParams('?'), {})
  })
})

test.group('stringifySearchParams', () => {
  test('writes root values plain, zone values bracketed, arrays as repeated keys', ({ assert }) => {
    const text = stringifySearchParams({
      status: 'active',
      queue: { status: ['paid', 'pending'], search: 'boots' },
    })

    assert.equal(
      decodeURIComponent(text),
      'status=active&queue[status]=paid&queue[status]=pending&queue[search]=boots'
    )
  })

  test('round-trips, except a one-member array comes back as a string', ({ assert }) => {
    const state = { status: ['a', 'b'], queue: { search: 'boots' } }
    assert.deepEqual(parseSearchParams(stringifySearchParams(state)), state)

    // The URL cannot spell the difference between ['a'] and 'a'. The filter
    // kinds accept both, so nothing downstream can observe it.
    assert.deepEqual(parseSearchParams(stringifySearchParams({ status: ['a'] })), { status: 'a' })
  })
})
