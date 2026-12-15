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
  test('give the method, the URL, the headers, the IP and the raw object of the adapter', ({
    assert,
  }) => {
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
  test('read nothing until body is called', ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{"id":1}', 'application/json')

    new HttpDataFactory().merge({ bodyparser }).create()

    assert.equal(bodyparser.reads, 0)
  })

  test('read the body once, and give the same promise on each call', async ({ assert }) => {
    const bodyparser = new FakeBodyparserAdapter('{"id":1}', 'application/json')
    const http = new HttpDataFactory().merge({ bodyparser }).create()

    const first = http.body()
    const second = http.body()

    assert.strictEqual(second, first)
    assert.deepEqual(await first, { id: 1 })
    assert.equal(bodyparser.reads, 1)
  })
})

test.group('HttpData | macros', () => {
  test('call a method that a package adds with macro, with ctx.http as this', ({
    assert,
    cleanup,
  }) => {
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

  test('give the value of a getter that a package adds', ({ assert, cleanup }) => {
    HttpData.getter('requestId', function (this: HttpData) {
      return `${this.method} ${this.url.pathname}`
    })
    cleanup(() => {
      Reflect.deleteProperty(HttpData.prototype, 'requestId')
    })

    const http = new HttpDataFactory().merge({ method: 'POST' }).create()

    assert.equal(http.requestId, 'POST /')
  })

  test('compute a singleton getter one time for each call', ({ assert, cleanup }) => {
    const stack: string[] = []
    HttpData.getter(
      'requestId',
      function (this: HttpData) {
        stack.push(this.method)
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

    assert.deepEqual(stack, ['POST', 'GET'])
  })
})
