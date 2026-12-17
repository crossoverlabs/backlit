/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { FakeCookiesAdapter } from './helpers/fake_cookies_adapter.ts'
import { CookieJar, errors } from '../src/main.ts'

test.group('CookieJar', () => {
  test('return the cookie value supplied by the adapter', ({ assert }) => {
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    assert.equal(jar.get('session'), 'abc')
  })

  test('return null for a missing cookie', ({ assert }) => {
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    assert.isNull(jar.get('theme'))
  })

  test('return the stored cookie value from getOrFail', ({ assert }) => {
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    assert.equal(jar.getOrFail('session'), 'abc')
  })

  test('throw E_MISSING_COOKIE when getOrFail cannot find the cookie', ({ assert }) => {
    assert.plan(3)
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    try {
      jar.getOrFail('theme')
    } catch (error) {
      assert.instanceOf(error, errors.E_MISSING_COOKIE)
      assert.equal((error as InstanceType<typeof errors.E_MISSING_COOKIE>).code, 'E_MISSING_COOKIE')
      assert.equal((error as Error).message, 'Missing cookie "theme"')
    }
  })

  test('forward only the options supplied to set', ({ assert }) => {
    const cookies = new FakeCookiesAdapter()
    const jar = new CookieJar(cookies)

    jar.set('theme', 'dark', { maxAge: 3600, sameSite: 'strict' })
    jar.set('locale', 'en')

    assert.deepEqual(cookies.cookies.get('theme'), {
      value: 'dark',
      options: { maxAge: 3600, sameSite: 'strict' },
    })
    assert.deepEqual(cookies.cookies.get('locale'), { value: 'en', options: {} })
  })

  test('forward all seven cookie options to the adapter', ({ assert }) => {
    const cookies = new FakeCookiesAdapter()
    const jar = new CookieJar(cookies)
    const options = {
      maxAge: 60,
      expires: new Date('2027-01-01T00:00:00.000Z'),
      path: '/admin',
      domain: 'example.com',
      secure: true,
      httpOnly: true,
      sameSite: 'lax' as const,
    }

    jar.set('theme', 'dark', options)

    assert.deepEqual(cookies.cookies.get('theme'), { value: 'dark', options })
  })

  test('forward the path and domain when deleting a cookie', ({ assert }) => {
    const cookies = new FakeCookiesAdapter({ session: 'abc' })
    const jar = new CookieJar(cookies)

    jar.delete('session', { path: '/admin', domain: 'example.com' })

    assert.isNull(jar.get('session'))
    assert.deepEqual(cookies.deleted.get('session'), { path: '/admin', domain: 'example.com' })
  })

  test('pass an empty options object when delete receives only a cookie name', ({ assert }) => {
    const cookies = new FakeCookiesAdapter({ session: 'abc' })
    const jar = new CookieJar(cookies)

    jar.delete('session')

    assert.deepEqual(cookies.deleted.get('session'), {})
  })
})
