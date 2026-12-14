/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { error, makeContext, readAll, refresh, streamOf, success } from './helpers/calls.ts'
import { FakeAdapter } from './helpers/adapter.ts'
import { FakeResolver } from './helpers/resolver.ts'
import { App, isStream, type Context } from '../src/main.ts'

test.group('App | mount', () => {
  test('run a call of the adapter through the mounted App', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const adapter = new FakeAdapter().route('view', 'invoices', 'index')

    new App(resolver).mount(adapter)
    const result = await adapter.call('view', 'invoices', 'index', makeContext())

    assert.deepEqual(result, success())
  })
})

test.group('App | resolve', () => {
  test('give an unknown address as not found and not public', async ({ assert }) => {
    const app = new App(new FakeResolver())

    assert.deepEqual(await app.resolve('view', { resource: 'invoices', view: 'index' }), {
      isFound: false,
      isPublic: false,
    })
    assert.deepEqual(await app.resolve('action', { resource: 'invoices', action: 'delete' }), {
      isFound: false,
      isPublic: false,
    })
  })

  test('give a public view as found and public, and not run it', async ({ assert }) => {
    let ran = false
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        call: async () => {
          ran = true
          return success()
        },
      }
    )

    const resolution = await new App(resolver).resolve('view', {
      resource: 'invoices',
      view: 'index',
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: true })
    assert.isFalse(ran)
  })

  test('give a private action as found and not public, and not run it', async ({ assert }) => {
    let ran = false
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      {
        isPublic: false,
        call: async () => {
          ran = true
          return refresh()
        },
      }
    )

    const resolution = await new App(resolver).resolve('action', {
      resource: 'invoices',
      action: 'delete',
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: false })
    assert.isFalse(ran)
  })
})

test.group('App | renderView', () => {
  test('give an error 404 with a message for an unknown view', async ({ assert }) => {
    const app = new App(new FakeResolver())

    const result = await app.renderView(makeContext(), { resource: 'invoices', view: 'index' })

    assert.deepEqual(result, error(404, 'Unknown view "invoices.index"'))
  })

  test('give an error 401 with a message for a private view with no user', async ({ assert }) => {
    let ran = false
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: false,
        call: async () => {
          ran = true
          return success()
        },
      }
    )

    const result = await new App(resolver).renderView(makeContext(), {
      resource: 'invoices',
      view: 'index',
    })

    assert.deepEqual(result, error(401, 'Sign in to see this view'))
    assert.isFalse(ran)
  })

  test('give the response of a private view when the context has a user', async ({ assert }) => {
    let received: Context | undefined
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: false,
        call: async (ctx) => {
          received = ctx
          return success()
        },
      }
    )
    const ctx = makeContext({ user: { id: 1 } })

    const result = await new App(resolver).renderView(ctx, {
      resource: 'invoices',
      view: 'index',
    })

    assert.deepEqual(result, success())
    assert.strictEqual(received, ctx)
  })

  test('give the response of a public view with no user', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )

    const result = await new App(resolver).renderView(makeContext(), {
      resource: 'invoices',
      view: 'index',
    })

    assert.deepEqual(result, success())
  })

  test('give the stream of a view that streams', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: () => streamOf(success(), success()) }
    )

    const result = await new App(resolver).renderView(makeContext(), {
      resource: 'invoices',
      view: 'index',
    })

    assert.isTrue(isStream(result))
    assert.deepEqual(await readAll(result), [success(), success()])
  })
})

test.group('App | invokeAction', () => {
  test('give an error 404 with a message for an unknown action', async ({ assert }) => {
    const app = new App(new FakeResolver())

    const result = await app.invokeAction(
      makeContext({ kind: 'action', name: 'delete' }),
      { resource: 'invoices', action: 'delete' },
      { id: 7 }
    )

    assert.deepEqual(result, error(404, 'Unknown action "invoices.delete"'))
  })

  test('give an error 401 with a message for a private action with no user', async ({ assert }) => {
    let ran = false
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      {
        isPublic: false,
        call: async () => {
          ran = true
          return refresh()
        },
      }
    )

    const result = await new App(resolver).invokeAction(
      makeContext({ kind: 'action', name: 'delete' }),
      { resource: 'invoices', action: 'delete' },
      { id: 7 }
    )

    assert.deepEqual(result, error(401, 'Sign in to run this action'))
    assert.isFalse(ran)
  })

  test('give the input and the context to the action', async ({ assert }) => {
    let received: { ctx: Context; input: unknown } | undefined
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      {
        isPublic: false,
        call: async (ctx, input) => {
          received = { ctx, input }
          return refresh()
        },
      }
    )
    const ctx = makeContext({ kind: 'action', name: 'delete', user: { id: 1 } })

    await new App(resolver).invokeAction(ctx, { resource: 'invoices', action: 'delete' }, { id: 7 })

    assert.deepEqual(received, { ctx, input: { id: 7 } })
  })

  test('give the response of a private action when the context has a user', async ({ assert }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      { isPublic: false, call: async () => refresh() }
    )

    const result = await new App(resolver).invokeAction(
      makeContext({ kind: 'action', name: 'delete', user: { id: 1 } }),
      { resource: 'invoices', action: 'delete' },
      { id: 7 }
    )

    assert.deepEqual(result, refresh())
  })

  test('give the stream of an action that streams', async ({ assert }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'import' },
      { isPublic: true, call: () => streamOf(success(), refresh()) }
    )

    const result = await new App(resolver).invokeAction(
      makeContext({ kind: 'action', name: 'import' }),
      { resource: 'invoices', action: 'import' },
      undefined
    )

    assert.isTrue(isStream(result))
    assert.deepEqual(await readAll(result), [success(), refresh()])
  })
})
