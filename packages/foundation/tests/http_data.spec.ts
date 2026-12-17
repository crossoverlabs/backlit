/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { FakeBodyparserAdapter } from './helpers/fake_bodyparser_adapter.ts'
import { HttpDataFactory } from '../src/factories/main.ts'
import { HttpData } from '../src/main.ts'

test.group('HttpData | request', () => {
  test('expose the request method, URL, headers, IP address and raw request', ({ assert }) => {
    const raw = { framework: 'fake' }
    const http = new HttpDataFactory()
      .merge({
        method: 'POST',
        url: new URL('https://example.com/backlit/views/invoices/index'),
        headers: new Headers({ 'content-type': 'application/json' }),
        ip: '203.0.113.7',
        raw,
      })
      .create()

    assert.equal(http.method, 'POST')
    assert.instanceOf(http.url, URL)
    assert.equal(http.url.pathname, '/backlit/views/invoices/index')
    assert.instanceOf(http.headers, Headers)
    assert.equal(http.headers.get('Content-Type'), 'application/json')
    assert.equal(http.ip, '203.0.113.7')
    assert.strictEqual(http.raw, raw)
  })
})

test.group('HttpData | body', () => {
  test('defer reading the request body until the first call to body()', ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{"id":1}', 'application/json')

    new HttpDataFactory().merge({ bodyparser }).create()

    assert.equal(bodyparser.parseAttemptCount, 0)
  })

  test('reuse the same promise for every call to body()', async ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{"id":1}', 'application/json')
    const http = new HttpDataFactory().merge({ bodyparser }).create()

    const first = http.body()
    const second = http.body()

    assert.strictEqual(second, first)
    assert.deepEqual(await first, { id: 1 })
    assert.equal(bodyparser.parseAttemptCount, 1)
  })
})

test.group('HttpData | macros', () => {
  test('bind a macro to the current HttpData instance', ({ assert, cleanup }) => {
    HttpData.macro('accepts', function (this: HttpData, type: string) {
      return this.headers.get('Content-Type') === type
    })
    cleanup(() => {
      Reflect.deleteProperty(HttpData.prototype, 'accepts')
    })

    const http = new HttpDataFactory()
      .merge({ headers: new Headers({ 'content-type': 'application/json' }) })
      .create()

    assert.isTrue(http.accepts('application/json'))
    assert.isFalse(http.accepts('text/html'))
  })

  test('read the request method and path from a custom getter', ({ assert, cleanup }) => {
    HttpData.getter('methodAndPath', function (this: HttpData) {
      return `${this.method} ${this.url.pathname}`
    })
    cleanup(() => {
      Reflect.deleteProperty(HttpData.prototype, 'methodAndPath')
    })

    const http = new HttpDataFactory().merge({ method: 'POST' }).create()

    assert.equal(http.methodAndPath, 'POST /')
  })

  test('compute a singleton getter once per request', ({ assert, cleanup }) => {
    const requestedMethods: string[] = []
    HttpData.getter(
      'requestId',
      function (this: HttpData) {
        requestedMethods.push(this.method)
        return 'request-1'
      },
      true
    )
    cleanup(() => {
      Reflect.deleteProperty(HttpData.prototype, 'requestId')
    })

    const post = new HttpDataFactory().merge({ method: 'POST' }).create()
    const get = new HttpDataFactory().merge({ method: 'GET' }).create()
    void post.requestId
    void post.requestId
    void get.requestId

    assert.deepEqual(requestedMethods, ['POST', 'GET'])
  })
})
