/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { InvalidArgumentsException } from '@poppinss/exception'
import type { Manifest } from '@usebacklit/protocol'

import { error, makeManifest, readAll, refresh, streamOf, success } from './helpers/calls.ts'
import { FakeAdapter } from './helpers/fake_adapter.ts'
import { FakeResolver } from './helpers/fake_resolver.ts'
import { ContextFactory } from '../src/factories/main.ts'
import { App, isStream, type Context } from '../src/main.ts'
import type { AppOptions, Handler, Resolver, ViewAddress } from '../src/types.ts'

test.group('App | mount', () => {
  test('run a call of the adapter through the mounted App', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const adapter = new FakeAdapter().route('view', 'invoices', 'index')

    new App(resolver).mount(adapter)
    const result = await adapter.call('view', 'invoices', 'index', new ContextFactory().create())

    assert.deepEqual(result, success())
  })
})

test.group('App | resolve', () => {
  test('give an unknown address as not found and not public', async ({ assert }) => {
    const app = new App(new FakeResolver())

    assert.deepEqual(await app.resolve('view', { resource: 'invoices', view: 'index', args: [] }), {
      isFound: false,
      isPublic: false,
    })
    assert.deepEqual(
      await app.resolve('action', { resource: 'invoices', action: 'delete', args: [] }),
      {
        isFound: false,
        isPublic: false,
      }
    )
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
      args: [],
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
      args: [],
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: false })
    assert.isFalse(ran)
  })
})

test.group('App | renderView', () => {
  test('give an error 404 with a message for an unknown view', async ({ assert }) => {
    const app = new App(new FakeResolver())

    const result = await app.renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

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

    const result = await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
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
    const ctx = new ContextFactory().merge({ user: { id: 1 } }).create()

    const result = await new App(resolver).renderView(ctx, {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(result, success())
    assert.strictEqual(received, ctx)
  })

  test('give the response of a public view with no user', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )

    const result = await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(result, success())
  })

  test('give the stream of a view that streams', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: () => streamOf(success(), success()) }
    )

    const result = await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.isTrue(isStream(result))
    assert.deepEqual(await readAll(result), [success(), success()])
  })
})

test.group('App | invokeAction', () => {
  test('give an error 404 with a message for an unknown action', async ({ assert }) => {
    const app = new App(new FakeResolver())

    const result = await app.invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'delete' }).create(),
      { resource: 'invoices', action: 'delete', args: [] },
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
      new ContextFactory().merge({ kind: 'action', name: 'delete' }).create(),
      { resource: 'invoices', action: 'delete', args: [] },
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
    const ctx = new ContextFactory()
      .merge({ kind: 'action', name: 'delete', user: { id: 1 } })
      .create()

    await new App(resolver).invokeAction(
      ctx,
      { resource: 'invoices', action: 'delete', args: [] },
      { id: 7 }
    )

    assert.deepEqual(received, { ctx, input: { id: 7 } })
  })

  test('give the response of a private action when the context has a user', async ({ assert }) => {
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      { isPublic: false, call: async () => refresh() }
    )

    const result = await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'delete', user: { id: 1 } }).create(),
      { resource: 'invoices', action: 'delete', args: [] },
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
      new ContextFactory().merge({ kind: 'action', name: 'import' }).create(),
      { resource: 'invoices', action: 'import', args: [] },
      undefined
    )

    assert.isTrue(isStream(result))
    assert.deepEqual(await readAll(result), [success(), refresh()])
  })
})

test.group('App | args', () => {
  test('give a {kind} with {count} args as not found and not public')
    .with([
      { kind: 'view' as const, count: 'no', args: [] },
      { kind: 'zone' as const, count: 'two', args: ['7', '8'] },
      { kind: 'action' as const, count: 'two', args: ['7', '8'] },
    ])
    .run(async ({ assert }, { kind, args }) => {
      const handler = { isPublic: true, params: ['id'], call: async () => success() }
      const app = new App(
        new FakeResolver()
          .addView({ resource: 'invoices', view: 'show' }, handler)
          .addZone({ resource: 'invoices', zone: 'show' }, handler)
          .addAction({ resource: 'invoices', action: 'show' }, handler)
      )

      const resolution =
        kind === 'view'
          ? await app.resolve('view', { resource: 'invoices', view: 'show', args })
          : kind === 'zone'
            ? await app.resolve('zone', { resource: 'invoices', zone: 'show', args })
            : await app.resolve('action', { resource: 'invoices', action: 'show', args })

      assert.deepEqual(resolution, { isFound: false, isPublic: false })
    })

  test('give an error 404 for a view with {count} args, and not run it')
    .with([
      { count: 'no', args: [] },
      { count: 'two', args: ['7', '8'] },
    ])
    .run(async ({ assert }, { args }) => {
      let ran = false
      const resolver = new FakeResolver().addView(
        { resource: 'invoices', view: 'show' },
        {
          isPublic: true,
          params: ['id'],
          call: async () => {
            ran = true
            return success()
          },
        }
      )

      const result = await new App(resolver).renderView(new ContextFactory().create(), {
        resource: 'invoices',
        view: 'show',
        args,
      })

      assert.deepEqual(result, error(404, 'Unknown view "invoices.show"'))
      assert.isFalse(ran)
    })

  test('give an error 404 for an action with another count of args, and not run it', async ({
    assert,
  }) => {
    let ran = false
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async () => {
          ran = true
          return refresh()
        },
      }
    )

    const result = await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'approve' }).create(),
      { resource: 'invoices', action: 'approve', args: [] },
      { note: 'Paid' }
    )

    assert.deepEqual(result, error(404, 'Unknown action "invoices.approve"'))
    assert.isFalse(ran)
  })

  test('set ctx.args and ctx.params by name before the view runs', async ({ assert }) => {
    const seen: { args: string[]; params: Record<string, string> }[] = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'line' },
      {
        isPublic: true,
        params: ['id', 'line'],
        call: async (ctx) => {
          seen.push({ args: ctx.args, params: ctx.params })
          return success()
        },
      }
    )

    await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'line',
      args: ['7', '2'],
    })

    assert.deepEqual(seen, [{ args: ['7', '2'], params: { id: '7', line: '2' } }])
  })

  test('set ctx.params of an action before it runs with its input', async ({ assert }) => {
    const seen: { params: Record<string, string>; input: unknown }[] = []
    const resolver = new FakeResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx, input) => {
          seen.push({ params: ctx.params, input })
          return refresh()
        },
      }
    )

    await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'approve' }).create(),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      { note: 'Paid' }
    )

    assert.deepEqual(seen, [{ params: { id: '7' }, input: { note: 'Paid' } }])
  })
})

test.group('App | renderZone', () => {
  test('give a known zone as found, with its isPublic', async ({ assert }) => {
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => success() }
    )

    const resolution = await new App(resolver).resolve('zone', {
      resource: 'invoices',
      zone: 'payments',
      args: ['7'],
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: true })
  })

  test('give an error 404 with a message for an unknown zone', async ({ assert }) => {
    const app = new App(new FakeResolver())

    const result = await app.renderZone(
      new ContextFactory().merge({ kind: 'zone', name: 'payments' }).create(),
      {
        resource: 'invoices',
        zone: 'payments',
        args: [],
      }
    )

    assert.deepEqual(result, error(404, 'Unknown zone "invoices.payments"'))
  })

  test('give an error 404 for a zone with another count of args', async ({ assert }) => {
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => success() }
    )

    const result = await new App(resolver).renderZone(
      new ContextFactory().merge({ kind: 'zone', name: 'payments' }).create(),
      { resource: 'invoices', zone: 'payments', args: ['7', '8'] }
    )

    assert.deepEqual(result, error(404, 'Unknown zone "invoices.payments"'))
  })

  test('give an error 401 with a message for a private zone with no user', async ({ assert }) => {
    let ran = false
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: false,
        params: ['id'],
        call: async () => {
          ran = true
          return success()
        },
      }
    )

    const result = await new App(resolver).renderZone(
      new ContextFactory().merge({ kind: 'zone', name: 'payments' }).create(),
      { resource: 'invoices', zone: 'payments', args: ['7'] }
    )

    assert.deepEqual(result, error(401, 'Sign in to see this zone'))
    assert.isFalse(ran)
  })

  test('give the response of a zone with its params and no input', async ({ assert }) => {
    const seen: { ctx: Context; input: unknown }[] = []
    const resolver = new FakeResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: false,
        params: ['id'],
        call: async (ctx, input) => {
          seen.push({ ctx, input })
          return success()
        },
      }
    )
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', name: 'payments', user: { id: 1 } })
      .create()

    const result = await new App(resolver).renderZone(ctx, {
      resource: 'invoices',
      zone: 'payments',
      args: ['7'],
    })

    assert.deepEqual(result, success())
    assert.strictEqual(seen[0]?.ctx, ctx)
    assert.deepEqual(seen[0]?.ctx.params, { id: '7' })
    assert.isUndefined(seen[0]?.input)
  })
})

test.group('App | getManifest', () => {
  test('give the manifest of the options, with no call to the resolver', ({ assert }) => {
    const manifest = makeManifest()
    const resolver = new FakeResolver()
    const app = new App(resolver, { manifest })

    assert.deepEqual(app.getManifest(), manifest)
    assert.equal(resolver.lookupCount, 0)
  })

  test('give the release version of the packages in backlit', ({ assert }) => {
    const app = new App(new FakeResolver(), { manifest: { ...makeManifest(), backlit: '0.0.1' } })

    assert.deepEqual(app.getManifest(), makeManifest())
  })

  test('give null when the app has no manifest', ({ assert }) => {
    assert.isNull(new App(new FakeResolver()).getManifest())
  })

  test('throw when the manifest is {label}')
    .with([
      { label: 'a string', manifest: 'Acme' },
      { label: 'a list', manifest: [makeManifest()] },
      { label: 'null', manifest: null },
    ])
    .run(({ assert }, { manifest }) => {
      assert.throws(
        () => new App(new FakeResolver(), { manifest: manifest as unknown as Manifest }),
        'Invalid App options. The "manifest" option must be an object'
      )
    })

  test('throw when JSON cannot carry the manifest, as with {label}')
    .with([
      {
        label: 'a circular value',
        makeManifest: () => {
          const manifest: Manifest & { self?: unknown } = makeManifest()
          manifest.self = manifest
          return manifest
        },
      },
      {
        label: 'a BigInt',
        makeManifest: (): Manifest & { count: bigint } => ({ ...makeManifest(), count: 1n }),
      },
    ])
    .run(({ assert }, row) => {
      assert.throws(
        () => new App(new FakeResolver(), { manifest: row.makeManifest() }),
        'Invalid App options. JSON cannot carry the "manifest" option'
      )
    })

  test('throw the error of a toJSON of the manifest as it is', ({ assert }) => {
    const failure = new Error('The title failed to load')
    const manifest: Manifest & { toJSON: () => never } = {
      ...makeManifest(),
      toJSON: () => {
        throw failure
      },
    }

    let thrown: unknown
    try {
      new App(new FakeResolver(), { manifest })
    } catch (caught) {
      thrown = caught
    }

    assert.strictEqual(thrown, failure)
  })

  test('throw when the options are not an object', ({ assert }) => {
    assert.throws(
      () => new App(new FakeResolver(), null as unknown as AppOptions),
      'Invalid App options. The options must be an object'
    )
  })
})

test.group('App | input of an integration with no types', () => {
  test('give a handler with an isPublic that is not true as private', async ({ assert }) => {
    let ran = false
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: 'false' as unknown as boolean,
        call: async () => {
          ran = true
          return success()
        },
      }
    )
    const app = new App(resolver)

    assert.deepEqual(await app.resolve('view', { resource: 'invoices', view: 'index', args: [] }), {
      isFound: true,
      isPublic: false,
    })
    assert.deepEqual(
      await app.renderView(new ContextFactory().create(), {
        resource: 'invoices',
        view: 'index',
        args: [],
      }),
      error(401, 'Sign in to see this view')
    )
    assert.isFalse(ran)
  })

  test('run an address with no args as an address with no args', async ({ assert }) => {
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, call: async () => success() }
    )
    const address = { resource: 'invoices', view: 'index' } as ViewAddress

    assert.deepEqual(
      await new App(resolver).renderView(new ContextFactory().create(), address),
      success()
    )
  })

  test('run a handler with no params as a handler with no params', async ({ assert }) => {
    const handler = { isPublic: true, call: async () => success() } as unknown as Handler
    const resolver: Resolver = {
      view: async () => handler,
      zone: async () => null,
      action: async () => null,
    }

    assert.deepEqual(
      await new App(resolver).renderView(new ContextFactory().create(), {
        resource: 'invoices',
        view: 'index',
        args: [],
      }),
      success()
    )
  })
})

test.group('App | params', () => {
  test('give undefined for a name that the handler does not declare', async ({ assert }) => {
    const seen: unknown[] = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'show' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx) => {
          seen.push(ctx.params.constructor, ctx.params.toString)
          return success()
        },
      }
    )

    await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'show',
      args: ['7'],
    })

    assert.deepEqual(seen, [undefined, undefined])
  })

  test('keep the value of a param named __proto__', async ({ assert }) => {
    const seen: unknown[] = []
    const resolver = new FakeResolver().addView(
      { resource: 'invoices', view: 'show' },
      {
        isPublic: true,
        params: ['__proto__'],
        call: async (ctx) => {
          seen.push(...Object.entries(ctx.params))
          return success()
        },
      }
    )

    await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'show',
      args: ['7'],
    })

    assert.deepEqual(seen, [['__proto__', '7']])
  })
})

test.group('App | arguments', () => {
  test('throw when resolver is null', ({ assert }) => {
    assert.plan(2)
    try {
      new App(null as unknown as Resolver)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })

  test('throw when resolver is not an object', ({ assert }) => {
    assert.plan(2)
    try {
      new App('resolver' as unknown as Resolver)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })

  test('throw when resolver is an array', ({ assert }) => {
    assert.plan(2)
    try {
      new App([] as unknown as Resolver)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })

  test('throw when resolver.view is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      new App({
        view: 'index',
        zone: async () => null,
        action: async () => null,
      } as unknown as Resolver)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })

  test('throw when resolver.zone is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      new App({
        view: async () => null,
        zone: undefined,
        action: async () => null,
      } as unknown as Resolver)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })

  test('throw when resolver.action is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      new App({
        view: async () => null,
        zone: async () => null,
      } as unknown as Resolver)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })

  test('check resolver before options', ({ assert }) => {
    assert.plan(2)
    try {
      new App(null as unknown as Resolver, null as unknown as AppOptions)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The "resolver" argument must have the methods "view", "zone" and "action"'
      )
    }
  })
})
