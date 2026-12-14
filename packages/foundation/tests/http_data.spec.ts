/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { makeHttpRequest } from './helpers/http.ts'
import { HttpData } from '../src/main.ts'

test.group('HttpData | request', () => {
  test('give the method, the URL, the headers, the IP and the raw object of the adapter', ({
    assert,
  }) => {
    const { http, raw } = makeHttpRequest({ method: 'POST', contentType: 'application/json' })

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
    const { bodyparser } = makeHttpRequest({ body: '{"id":1}', contentType: 'application/json' })

    assert.equal(bodyparser.reads, 0)
  })

  test('read the body once, and give the same promise on each call', async ({ assert }) => {
    const { http, bodyparser } = makeHttpRequest({
      body: '{"id":1}',
      contentType: 'application/json',
    })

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

    const { http } = makeHttpRequest({ contentType: 'application/json' })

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

    const { http } = makeHttpRequest({ method: 'POST' })

    assert.equal(http.requestId, 'POST /backlit/views/invoices/index')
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

    const { http: post } = makeHttpRequest({ method: 'POST' })
    const { http: get } = makeHttpRequest({ method: 'GET' })
    void post.requestId
    void post.requestId
    void get.requestId

    assert.deepEqual(stack, ['POST', 'GET'])
  })
})
