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
  test('give the value of a cookie as the adapter reads it', ({ assert }) => {
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    assert.equal(jar.get('session'), 'abc')
  })

  test('give null for a cookie that is not set', ({ assert }) => {
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    assert.isNull(jar.get('theme'))
  })

  test('give the value of a cookie from getOrFail', ({ assert }) => {
    const jar = new CookieJar(new FakeCookiesAdapter({ session: 'abc' }))

    assert.equal(jar.getOrFail('session'), 'abc')
  })

  test('throw E_MISSING_COOKIE from getOrFail for a cookie that is not set', ({ assert }) => {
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

  test('pass only the options that the author gives to set', ({ assert }) => {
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

  test('pass each of the seven options to set', ({ assert }) => {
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

  test('pass the path and the domain to delete', ({ assert }) => {
    const cookies = new FakeCookiesAdapter({ session: 'abc' })
    const jar = new CookieJar(cookies)

    jar.delete('session', { path: '/admin', domain: 'example.com' })

    assert.isNull(jar.get('session'))
    assert.deepEqual(cookies.deleted.get('session'), { path: '/admin', domain: 'example.com' })
  })

  test('pass empty options to delete when the author gives none', ({ assert }) => {
    const cookies = new FakeCookiesAdapter({ session: 'abc' })
    const jar = new CookieJar(cookies)

    jar.delete('session')

    assert.deepEqual(cookies.deleted.get('session'), {})
  })
})
