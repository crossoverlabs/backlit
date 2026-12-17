/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { HttpDataFactory } from '../../src/factories/main.ts'
import { HttpData } from '../../src/main.ts'
import { FakeBodyparserAdapter } from '../helpers/fake_bodyparser_adapter.ts'
import { FakeCookiesAdapter } from '../helpers/fake_cookies_adapter.ts'

test.group('HttpDataFactory | defaults', () => {
  test('default to GET and https://example.com/', ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.instanceOf(http, HttpData)
    assert.equal(http.method, 'GET')
    assert.equal(http.url.href, 'https://example.com/')
  })

  test('default to empty headers and leave the client IP address and raw request undefined', ({
    assert,
  }) => {
    const http = new HttpDataFactory().create()

    assert.deepEqual([...http.headers.entries()], [])
    assert.isUndefined(http.ip)
    assert.isUndefined(http.raw)
  })

  test('return undefined when reading the default request body', async ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.isUndefined(await http.body())
  })

  test('create independent instances on each call', ({ assert }) => {
    const factory = new HttpDataFactory()

    const first = factory.create()
    const second = factory.create()

    assert.notStrictEqual(second, first)
    assert.notStrictEqual(second.url, first.url)
    assert.notStrictEqual(second.headers, first.headers)
  })
})

test.group('HttpDataFactory | cookies in memory', () => {
  test('return null for an unset cookie', ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.isNull(http.cookies.get('session'))
  })

  test('return the stored cookie value', ({ assert }) => {
    const http = new HttpDataFactory().create()

    http.cookies.set('theme', 'dark', { maxAge: 3600 })

    assert.equal(http.cookies.get('theme'), 'dark')
  })

  test('return null after deleting a cookie', ({ assert }) => {
    const http = new HttpDataFactory().create()
    http.cookies.set('theme', 'dark')

    http.cookies.delete('theme')

    assert.isNull(http.cookies.get('theme'))
  })

  test('isolate cookies between requests', ({ assert }) => {
    const factory = new HttpDataFactory()
    const first = factory.create()
    const second = factory.create()

    first.cookies.set('theme', 'dark')

    assert.isNull(second.cookies.get('theme'))
  })
})

test.group('HttpDataFactory | merge', () => {
  test('override the defaults with the supplied values', ({ assert }) => {
    const raw = { framework: 'fake' }

    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        url: new URL('https://example.com/backlit/actions/invoices/delete'),
        headers: new Headers({ accept: 'application/json' }),
        ip: '203.0.113.7',
        raw,
      })
      .create()

    assert.equal(http.method, 'POST')
    assert.equal(http.url.pathname, '/backlit/actions/invoices/delete')
    assert.equal(http.headers.get('accept'), 'application/json')
    assert.equal(http.ip, '203.0.113.7')
    assert.strictEqual(http.raw, raw)
  })

  test('read cookies through the supplied adapter', ({ assert }) => {
    const cookies = new FakeCookiesAdapter({ session: 'abc' })

    const http = new HttpDataFactory().merge({ cookies }).create()

    assert.equal(http.cookies.get('session'), 'abc')
  })

  test('read the request body through the supplied parser', async ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{"amount":10}', 'application/json')

    const http = new HttpDataFactory().merge({ bodyparser }).create()

    assert.deepEqual(await http.body(), { amount: 10 })
  })

  test('replace only the keys supplied in the latest merge', ({ assert }) => {
    const http = new HttpDataFactory()
      .merge({ method: 'POST', ip: '203.0.113.7' })
      .merge({ method: 'PUT' })
      .create()

    assert.equal(http.method, 'PUT')
    assert.equal(http.ip, '203.0.113.7')
  })
})
