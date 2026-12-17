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
  test('make a GET request to https://example.com/', ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.instanceOf(http, HttpData)
    assert.equal(http.method, 'GET')
    assert.equal(http.url.href, 'https://example.com/')
  })

  test('make a request with no headers, no IP and no raw object', ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.deepEqual([...http.headers.entries()], [])
    assert.isUndefined(http.ip)
    assert.isUndefined(http.raw)
  })

  test('give undefined as the body', async ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.isUndefined(await http.body())
  })

  test('make new objects on each create', ({ assert }) => {
    const factory = new HttpDataFactory()

    const first = factory.create()
    const second = factory.create()

    assert.notStrictEqual(second, first)
    assert.notStrictEqual(second.url, first.url)
    assert.notStrictEqual(second.headers, first.headers)
  })
})

test.group('HttpDataFactory | cookies in memory', () => {
  test('give null for a cookie that is not set', ({ assert }) => {
    const http = new HttpDataFactory().create()

    assert.isNull(http.cookies.get('session'))
  })

  test('read back the value of a cookie that set wrote', ({ assert }) => {
    const http = new HttpDataFactory().create()

    http.cookies.set('theme', 'dark', { maxAge: 3600 })

    assert.equal(http.cookies.get('theme'), 'dark')
  })

  test('give null for a cookie that delete removed', ({ assert }) => {
    const http = new HttpDataFactory().create()
    http.cookies.set('theme', 'dark')

    http.cookies.delete('theme')

    assert.isNull(http.cookies.get('theme'))
  })

  test('keep the cookies of each request apart', ({ assert }) => {
    const factory = new HttpDataFactory()
    const first = factory.create()
    const second = factory.create()

    first.cookies.set('theme', 'dark')

    assert.isNull(second.cookies.get('theme'))
  })
})

test.group('HttpDataFactory | merge', () => {
  test('give the merged values in place of the defaults', ({ assert }) => {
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

  test('read the cookies of the merged adapter', ({ assert }) => {
    const cookies = new FakeCookiesAdapter({ session: 'abc' })

    const http = new HttpDataFactory().merge({ cookies }).create()

    assert.equal(http.cookies.get('session'), 'abc')
  })

  test('read the body of the merged bodyparser', async ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{"amount":10}', 'application/json')

    const http = new HttpDataFactory().merge({ bodyparser }).create()

    assert.deepEqual(await http.body(), { amount: 10 })
  })

  test('keep the keys of an earlier merge, and replace the same keys', ({ assert }) => {
    const http = new HttpDataFactory()
      .merge({ method: 'POST', ip: '203.0.113.7' })
      .merge({ method: 'PUT' })
      .create()

    assert.equal(http.method, 'PUT')
    assert.equal(http.ip, '203.0.113.7')
  })
})
