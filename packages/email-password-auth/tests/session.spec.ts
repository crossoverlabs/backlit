/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ADA, makeApp, makeHttp, now, sessionOf } from './helpers.ts'

const toLogin = {
  kind: 'redirect',
  status: 302,
  target: { kind: 'view', resource: 'auth', view: 'login' },
}

test.group('Session | authenticate', () => {
  test('set ctx.user from a valid session cookie', async ({ assert }) => {
    const app = makeApp()
    const { http, writes } = makeHttp(
      sessionOf(ADA, { issuedAt: now(), expiresAt: now() + 3600 * 24 * 7 })
    )

    const response = await app.renderView('dashboard', 'overview', [], { http })

    assert.equal(response.kind, 'success')
    assert.equal(response.kind === 'success' && response.node.title, 'ada@example.com')
    assert.deepEqual(writes, [])
  })

  test('redirect to the login page without a session cookie', async ({ assert }) => {
    const { http } = makeHttp()

    assert.deepEqual(await makeApp().renderView('dashboard', 'overview', [], { http }), toLogin)
  })

  test('refuse a session that had no request for maxAge', async ({ assert }) => {
    const { http } = makeHttp(sessionOf(ADA, { issuedAt: now() - 60, expiresAt: now() - 1 }))

    assert.deepEqual(await makeApp().renderView('dashboard', 'overview', [], { http }), toLogin)
  })

  test('refuse a session older than absoluteMaxAge, even when active', async ({ assert }) => {
    const app = makeApp({ session: { maxAge: '7d', absoluteMaxAge: '30d' } })
    const { http } = makeHttp(
      sessionOf(ADA, { issuedAt: now() - 3600 * 24 * 31, expiresAt: now() + 3600 })
    )

    assert.deepEqual(await app.renderView('dashboard', 'overview', [], { http }), toLogin)
  })

  test('refuse a malformed cookie', async ({ assert }) => {
    const { http } = makeHttp({ backlit_auth: 'not json' })

    assert.deepEqual(await makeApp().renderView('dashboard', 'overview', [], { http }), toLogin)
  })

  test('delete a session with an old token version', async ({ assert }) => {
    const { http, writes } = makeHttp(
      sessionOf({ ...ADA, version: 'v0' }, { issuedAt: now(), expiresAt: now() + 3600 })
    )

    assert.deepEqual(await makeApp().renderView('dashboard', 'overview', [], { http }), toLogin)
    assert.deepEqual(writes, [{ kind: 'delete', name: 'backlit_auth', options: { path: '/' } }])
  })

  test('renew a session when less than half of maxAge remains', async ({ assert }) => {
    const app = makeApp({ session: { maxAge: 3600 } })
    const issuedAt = now() - 3000
    const { http, writes } = makeHttp(sessionOf(ADA, { issuedAt, expiresAt: now() + 600 }))

    await app.renderView('dashboard', 'overview', [], { http })

    assert.lengthOf(writes, 1)
    const write = writes[0]!
    assert.equal(write.kind, 'set')
    const payload = JSON.parse(write.kind === 'set' ? write.value : '{}')
    assert.equal(payload.issuedAt, issuedAt)
    assert.closeTo(payload.expiresAt, now() + 3600, 2)
    assert.deepEqual(write.options, {
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      maxAge: 3600,
    })
  })

  test('give a request without HTTP no user', async ({ assert }) => {
    assert.deepEqual(await makeApp().renderView('dashboard', 'overview'), {
      kind: 'error',
      status: 401,
      code: 'E_UNAUTHENTICATED',
    })
  })
})
