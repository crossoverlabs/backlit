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
import { E_BODY_ALREADY_READ, E_HEADERS_SENT } from '../src/main.ts'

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
  test('read nothing until json or formdata is called', ({ assert }) => {
    const { bodyparser } = makeHttpRequest({ body: '{"id":1}', contentType: 'application/json' })

    assert.equal(bodyparser.reads, 0)
  })

  test('read the body as JSON once, and give the same value on each call', async ({ assert }) => {
    const { http, bodyparser } = makeHttpRequest({
      body: '{"id":1}',
      contentType: 'application/json',
    })

    assert.deepEqual(await http.json(), { id: 1 })
    assert.deepEqual(await http.json(), { id: 1 })
    assert.equal(bodyparser.reads, 1)
  })

  test('read the body as form data once, and give the same value on each call', async ({
    assert,
  }) => {
    const { http, bodyparser } = makeHttpRequest({
      body: 'id=1',
      contentType: 'application/x-www-form-urlencoded',
    })

    const first = await http.formdata()
    const second = await http.formdata()

    assert.equal(first.get('id'), '1')
    assert.strictEqual(second, first)
    assert.equal(bodyparser.reads, 1)
  })

  test('throw E_BODY_ALREADY_READ when formdata is called after json', async ({ assert }) => {
    const { http } = makeHttpRequest({ body: '{"id":1}', contentType: 'application/json' })

    await http.json()

    await assert.rejects(
      () => http.formdata(),
      E_BODY_ALREADY_READ,
      'The body of the request was already read as json. Read it with the same method again.'
    )
  })

  test('throw E_BODY_ALREADY_READ when json is called after formdata', async ({ assert }) => {
    const { http } = makeHttpRequest({
      body: 'id=1',
      contentType: 'application/x-www-form-urlencoded',
    })

    await http.formdata()

    await assert.rejects(
      () => http.json(),
      E_BODY_ALREADY_READ,
      'The body of the request was already read as formdata. Read it with the same method again.'
    )
  })
})

test.group('HttpData | cookies', () => {
  test('give the value of a cookie as the adapter reads it', ({ assert }) => {
    const { http } = makeHttpRequest({ cookies: { session: 'abc' } })

    assert.equal(http.cookies.get('session'), 'abc')
    assert.isUndefined(http.cookies.get('theme'))
  })

  test('pass only the options that the author gives to set', ({ assert }) => {
    const { http, cookies } = makeHttpRequest()

    http.cookies.set('theme', 'dark', { maxAge: 3600, sameSite: 'strict' })
    http.cookies.set('locale', 'en')

    assert.deepEqual(cookies.cookies.get('theme'), {
      value: 'dark',
      options: { maxAge: 3600, sameSite: 'strict' },
    })
    assert.deepEqual(cookies.cookies.get('locale'), { value: 'en', options: {} })
  })

  test('pass each of the seven options to set', ({ assert }) => {
    const { http, cookies } = makeHttpRequest()
    const options = {
      maxAge: 60,
      expires: new Date('2027-01-01T00:00:00.000Z'),
      path: '/admin',
      domain: 'example.com',
      secure: true,
      httpOnly: true,
      sameSite: 'lax' as const,
    }

    http.cookies.set('theme', 'dark', options)

    assert.deepEqual(cookies.cookies.get('theme'), { value: 'dark', options })
  })

  test('pass the path and the domain to delete', ({ assert }) => {
    const { http, cookies } = makeHttpRequest({ cookies: { session: 'abc' } })

    http.cookies.delete('session', { path: '/admin', domain: 'example.com' })

    assert.isUndefined(http.cookies.get('session'))
    assert.deepEqual(cookies.deleted.get('session'), { path: '/admin', domain: 'example.com' })
  })

  test('throw E_HEADERS_SENT when a cookie is set after the lock', ({ assert }) => {
    const { http, cookies } = makeHttpRequest()

    http.cookies.lock()

    assert.throws(() => http.cookies.set('theme', 'dark'), E_HEADERS_SENT)
    assert.isFalse(cookies.cookies.has('theme'))
  })

  test('throw E_HEADERS_SENT when a cookie is deleted after the lock', ({ assert }) => {
    const { http } = makeHttpRequest({ cookies: { session: 'abc' } })

    http.cookies.lock()

    assert.throws(() => http.cookies.delete('session'), E_HEADERS_SENT)
    assert.equal(http.cookies.get('session'), 'abc')
  })
})
