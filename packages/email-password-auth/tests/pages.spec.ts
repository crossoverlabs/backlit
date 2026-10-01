/*
 * @backlit/email-password-auth
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { StandardSchemaV1 } from '@standard-schema/spec'
import { blocks, defineResource } from '@backlit/sdk'

import { ADA, makeApp, makeHttp } from './helpers.ts'
import type { LoginPayload } from '../src/types.ts'

/** A login payload as a form submits it. */
const credentials = (password: string): LoginPayload => ({ email: ADA.email, password })

test.group('Pages | login view', () => {
  test('serve the login view when the app has not mounted it', async ({ assert }) => {
    const { http } = makeHttp()

    assert.deepEqual(await makeApp().renderView('auth', 'login', [], { http }), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'view',
        resource: 'auth',
        name: 'login',
        title: 'Log in',
        slots: {
          content: [
            {
              kind: 'form',
              target: { resource: 'auth', action: 'login' },
              submit: { label: 'Log in' },
              slots: {
                content: [
                  {
                    kind: 'panel',
                    slots: {
                      content: [
                        {
                          kind: 'form-fields',
                          fields: [
                            { kind: 'text', name: 'email', label: 'Email', format: 'email' },
                            { kind: 'text', name: 'password', label: 'Password', format: 'secret' },
                          ],
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    })
  })

  test('serve the login view of the app when the app mounts it', async ({ assert }) => {
    const auth = defineResource('auth', [])
    auth
      .view('login')
      .public()
      .use((_, view) => {
        view.setTitle('Sign in to Raven')
        return blocks.callout('Ask your editor for an account.')
      })

    const app = makeApp({}, { auth: async () => ({ default: auth }) })
    const { http } = makeHttp()

    assert.deepEqual(await app.renderView('auth', 'login', [], { http }), {
      kind: 'success',
      status: 200,
      node: {
        kind: 'view',
        resource: 'auth',
        name: 'login',
        title: 'Sign in to Raven',
        slots: { content: [{ kind: 'callout', text: 'Ask your editor for an account.' }] },
      },
    })
  })
})

test.group('Pages | login action', () => {
  test('start a session and redirect after a correct login', async ({ assert }) => {
    const { http, writes } = makeHttp()

    const response = await makeApp().handleAction('auth', 'login', credentials('secret'), [], {
      http,
    })

    assert.deepEqual(response, {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'dashboard', view: 'overview' },
    })
    assert.lengthOf(writes, 1)
    const write = writes[0]!
    const payload = JSON.parse(write.kind === 'set' ? write.value : '{}')
    assert.deepInclude(payload, { userId: '1', tokenVersion: 'v1' })
  })

  test('refuse a wrong password and an unknown email with one message', async ({ assert }) => {
    const refused = {
      kind: 'error',
      status: 422,
      code: 'E_ACTION_FAILED',
      errors: [{ message: 'Email or password is not correct.' }],
    }
    const { http, writes } = makeHttp()
    const app = makeApp()

    assert.deepEqual(
      await app.handleAction('auth', 'login', credentials('wrong'), [], { http }),
      refused
    )
    assert.deepEqual(
      await app.handleAction(
        'auth',
        'login',
        { email: 'nobody@example.com', password: 'secret' },
        [],
        { http }
      ),
      refused
    )
    assert.deepEqual(writes, [])
  })

  test('report a missing email and password on their fields', async ({ assert }) => {
    const { http } = makeHttp()

    assert.deepEqual(await makeApp().handleAction('auth', 'login', {}, [], { http }), {
      kind: 'error',
      status: 422,
      code: 'E_ACTION_VALIDATION_FAILED',
      errors: [
        { path: 'email', message: 'Enter your email.' },
        { path: 'password', message: 'Enter your password.' },
      ],
    })
  })

  test('run the login action of the app, with ctx.emailPasswordAuth', async ({ assert }) => {
    const passThrough: StandardSchemaV1<LoginPayload, LoginPayload> = {
      '~standard': {
        version: 1,
        vendor: 'specs',
        validate: (value) => ({ value: value as LoginPayload }),
      },
    }

    const auth = defineResource('auth', [])
    auth
      .action('login', passThrough)
      .public()
      .use(async (ctx) => {
        const user = await ctx.emailPasswordAuth.verify(ctx.data.email, ctx.data.password)
        return ctx.notify(user === null ? 'refused' : `welcome ${user.email}`)
      })

    const app = makeApp({}, { auth: async () => ({ default: auth }) })
    const { http } = makeHttp()

    assert.deepEqual(await app.handleAction('auth', 'login', credentials('secret'), [], { http }), {
      kind: 'success',
      status: 200,
      notifications: [{ text: 'welcome ada@example.com' }],
    })
  })
})

test.group('Pages | logout action', () => {
  test('end the session and redirect to the login page', async ({ assert }) => {
    const { http, writes } = makeHttp()

    assert.deepEqual(await makeApp().handleAction('auth', 'logout', {}, [], { http }), {
      kind: 'redirect',
      status: 302,
      target: { kind: 'view', resource: 'auth', view: 'login' },
    })
    assert.deepEqual(writes, [{ kind: 'delete', name: 'backlit_auth', options: { path: '/' } }])
  })

  test('leave every other unmounted address to the kernel', async ({ assert }) => {
    const { http } = makeHttp()

    assert.deepEqual(await makeApp().renderView('auth', 'register', [], { http }), {
      kind: 'error',
      status: 404,
      code: 'E_RESOURCE_NOT_FOUND',
    })
  })
})
