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

import { appManifest } from './fixtures/manifest.ts'
import { refreshResponse, successResponse } from './fixtures/responses.ts'
import { collectStream } from './helpers/collect_stream.ts'
import { InMemoryAdapter } from './helpers/in_memory_adapter.ts'
import { ContextFactory, InMemoryResolver } from '../src/factories/main.ts'
import { App, isStream, type Context } from '../src/main.ts'
import type { AppOptions, Handler, ResolverContract, ViewAddress } from '../src/types.ts'
import packageJson from '../package.json' with { type: 'json' }

test.group('App | mount', () => {
  test('let a mounted adapter call the app', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
    )
    const adapter = new InMemoryAdapter().route('view', 'invoices', 'index')

    new App(resolver).mount(adapter)
    const result = await adapter.call('view', 'invoices', 'index', new ContextFactory().create())

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
  })
})

test.group('App | resolve', () => {
  test('mark an unknown address as missing and private', async ({ assert }) => {
    const app = new App(new InMemoryResolver())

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

  test('resolve a public view without running it', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        call: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )

    const resolution = await new App(resolver).resolve('view', {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: true })
    assert.isFalse(hasHandlerRun)
  })

  test('resolve a private action without running it', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      {
        isPublic: false,
        params: [],
        call: async () => {
          hasHandlerRun = true
          return { ...refreshResponse }
        },
      }
    )

    const resolution = await new App(resolver).resolve('action', {
      resource: 'invoices',
      action: 'delete',
      args: [],
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: false })
    assert.isFalse(hasHandlerRun)
  })
})

test.group('App | renderView', () => {
  test('return 404 with a message for an unknown view', async ({ assert }) => {
    const app = new App(new InMemoryResolver())

    const result = await app.renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Unknown view "invoices.index"',
    })
  })

  test('return 401 with a message for a private view with no user', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: false,
        params: [],
        call: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )

    const result = await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to see this view',
    })
    assert.isFalse(hasHandlerRun)
  })

  test('run a private view when the context has a user', async ({ assert }) => {
    let received: Context | undefined
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: false,
        params: [],
        call: async (ctx) => {
          received = ctx
          return { ...successResponse }
        },
      }
    )
    const ctx = new ContextFactory().merge({ user: { id: 1 } }).create()

    const result = await new App(resolver).renderView(ctx, {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
    assert.strictEqual(received, ctx)
  })

  test('run a public view without a user', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
    )

    const result = await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
  })

  test('return the stream from a view', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
          yield { ...successResponse }
        },
      }
    )

    const result = await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    if (!isStream(result)) {
      return assert.fail('Expected a response stream')
    }
    assert.deepEqual(await collectStream(result), [
      { backlit: packageJson.version, type: 'success', status: 200 },
      { backlit: packageJson.version, type: 'success', status: 200 },
    ])
  })
})

test.group('App | invokeAction', () => {
  test('return 404 with a message for an unknown action', async ({ assert }) => {
    const app = new App(new InMemoryResolver())

    const result = await app.invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'delete' }).create(),
      { resource: 'invoices', action: 'delete', args: [] },
      { id: 7 }
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Unknown action "invoices.delete"',
    })
  })

  test('return 401 with a message for a private action with no user', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      {
        isPublic: false,
        params: [],
        call: async () => {
          hasHandlerRun = true
          return { ...refreshResponse }
        },
      }
    )

    const result = await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'delete' }).create(),
      { resource: 'invoices', action: 'delete', args: [] },
      { id: 7 }
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to run this action',
    })
    assert.isFalse(hasHandlerRun)
  })

  test('pass the input and context to the action', async ({ assert }) => {
    let received: { ctx: Context; input: unknown } | undefined
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      {
        isPublic: false,
        params: [],
        call: async (ctx, input) => {
          received = { ctx, input }
          return { ...refreshResponse }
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

  test('run a private action when the context has a user', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'delete' },
      { isPublic: false, params: [], call: async () => ({ ...refreshResponse }) }
    )

    const result = await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'delete', user: { id: 1 } }).create(),
      { resource: 'invoices', action: 'delete', args: [] },
      { id: 7 }
    )

    assert.deepEqual(result, { backlit: packageJson.version, type: 'refresh', status: 200 })
  })

  test('return the stream from an action', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'import' },
      {
        isPublic: true,
        params: [],
        async *call() {
          yield { ...successResponse }
          yield { ...refreshResponse }
        },
      }
    )

    const result = await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'import' }).create(),
      { resource: 'invoices', action: 'import', args: [] },
      undefined
    )

    if (!isStream(result)) {
      return assert.fail('Expected a response stream')
    }
    assert.deepEqual(await collectStream(result), [
      { backlit: packageJson.version, type: 'success', status: 200 },
      { backlit: packageJson.version, type: 'refresh', status: 200 },
    ])
  })
})

test.group('App | args', () => {
  test('mark a {kind} with {count} args as missing and private')
    .with([
      { kind: 'view' as const, count: 'no', args: [] },
      { kind: 'zone' as const, count: 'two', args: ['7', '8'] },
      { kind: 'action' as const, count: 'two', args: ['7', '8'] },
    ])
    .run(async ({ assert }, { kind, args }) => {
      const handler = { isPublic: true, params: ['id'], call: async () => ({ ...successResponse }) }
      const app = new App(
        new InMemoryResolver()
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

  test('return 404 without running a view with {count} args')
    .with([
      { count: 'no', args: [] },
      { count: 'two', args: ['7', '8'] },
    ])
    .run(async ({ assert }, { args }) => {
      let hasHandlerRun = false
      const resolver = new InMemoryResolver().addView(
        { resource: 'invoices', view: 'show' },
        {
          isPublic: true,
          params: ['id'],
          call: async () => {
            hasHandlerRun = true
            return { ...successResponse }
          },
        }
      )

      const result = await new App(resolver).renderView(new ContextFactory().create(), {
        resource: 'invoices',
        view: 'show',
        args,
      })

      assert.deepEqual(result, {
        backlit: packageJson.version,
        type: 'error',
        status: 404,
        message: 'Unknown view "invoices.show"',
      })
      assert.isFalse(hasHandlerRun)
    })

  test('return 404 without running an action with the wrong argument count', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async () => {
          hasHandlerRun = true
          return { ...refreshResponse }
        },
      }
    )

    const result = await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'approve' }).create(),
      { resource: 'invoices', action: 'approve', args: [] },
      { note: 'Paid' }
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Unknown action "invoices.approve"',
    })
    assert.isFalse(hasHandlerRun)
  })

  test('expose view arguments in order through ctx.args and by name through ctx.params', async ({
    assert,
  }) => {
    const handlerCalls: { args: string[]; params: Record<string, string> }[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'line' },
      {
        isPublic: true,
        params: ['id', 'line'],
        call: async (ctx) => {
          handlerCalls.push({ args: ctx.args, params: ctx.params })
          return { ...successResponse }
        },
      }
    )

    await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'line',
      args: ['7', '2'],
    })

    assert.deepEqual(handlerCalls, [{ args: ['7', '2'], params: { id: '7', line: '2' } }])
  })

  test('pass named parameters and input to the action', async ({ assert }) => {
    const handlerCalls: { params: Record<string, string>; input: unknown }[] = []
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', action: 'approve' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx, input) => {
          handlerCalls.push({ params: ctx.params, input })
          return { ...refreshResponse }
        },
      }
    )

    await new App(resolver).invokeAction(
      new ContextFactory().merge({ kind: 'action', name: 'approve' }).create(),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      { note: 'Paid' }
    )

    assert.deepEqual(handlerCalls, [{ params: { id: '7' }, input: { note: 'Paid' } }])
  })
})

test.group('App | renderZone', () => {
  test('preserve isPublic when resolving a known zone', async ({ assert }) => {
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => ({ ...successResponse }) }
    )

    const resolution = await new App(resolver).resolve('zone', {
      resource: 'invoices',
      zone: 'payments',
      args: ['7'],
    })

    assert.deepEqual(resolution, { isFound: true, isPublic: true })
  })

  test('return 404 with a message for an unknown zone', async ({ assert }) => {
    const app = new App(new InMemoryResolver())

    const result = await app.renderZone(
      new ContextFactory().merge({ kind: 'zone', name: 'payments' }).create(),
      {
        resource: 'invoices',
        zone: 'payments',
        args: [],
      }
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Unknown zone "invoices.payments"',
    })
  })

  test('return 404 for a zone with the wrong argument count', async ({ assert }) => {
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      { isPublic: true, params: ['id'], call: async () => ({ ...successResponse }) }
    )

    const result = await new App(resolver).renderZone(
      new ContextFactory().merge({ kind: 'zone', name: 'payments' }).create(),
      { resource: 'invoices', zone: 'payments', args: ['7', '8'] }
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Unknown zone "invoices.payments"',
    })
  })

  test('return 401 with a message for a private zone with no user', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: false,
        params: ['id'],
        call: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )

    const result = await new App(resolver).renderZone(
      new ContextFactory().merge({ kind: 'zone', name: 'payments' }).create(),
      { resource: 'invoices', zone: 'payments', args: ['7'] }
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to see this zone',
    })
    assert.isFalse(hasHandlerRun)
  })

  test('pass named parameters to the zone and leave its input undefined', async ({ assert }) => {
    const handlerCalls: { ctx: Context; input: unknown }[] = []
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', zone: 'payments' },
      {
        isPublic: false,
        params: ['id'],
        call: async (ctx, input) => {
          handlerCalls.push({ ctx, input })
          return { ...successResponse }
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

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
    assert.strictEqual(handlerCalls[0]?.ctx, ctx)
    assert.deepEqual(handlerCalls[0]?.ctx.params, { id: '7' })
    assert.isUndefined(handlerCalls[0]?.input)
  })
})

test.group('App | getManifest', () => {
  test('return the configured manifest without calling the resolver', ({ assert }) => {
    const resolver = new InMemoryResolver()
    const app = new App(resolver, { manifest: appManifest })

    assert.deepEqual(app.getManifest(), appManifest)
    assert.equal(resolver.lookupCount, 0)
  })

  test('expose the package version in backlit', ({ assert }) => {
    const app = new App(new InMemoryResolver(), { manifest: { ...appManifest, backlit: '0.0.1' } })

    assert.deepEqual(app.getManifest(), appManifest)
  })

  test('return null when the app has no manifest', ({ assert }) => {
    assert.isNull(new App(new InMemoryResolver()).getManifest())
  })

  test('throw when the manifest is {label}')
    .with([
      { label: 'a string', manifest: 'Acme' },
      { label: 'a list', manifest: [appManifest] },
      { label: 'null', manifest: null },
    ])
    .run(({ assert }, { manifest }) => {
      assert.throws(
        () => new App(new InMemoryResolver(), { manifest: manifest as unknown as Manifest }),
        'Invalid App options. The "manifest" option must be an object'
      )
    })

  test('reject a manifest containing {label} during JSON serialization')
    .with([
      {
        label: 'a circular value',
        makeManifest: () => {
          const manifest: Manifest & { self?: unknown } = { ...appManifest }
          manifest.self = manifest
          return manifest
        },
      },
      {
        label: 'a BigInt',
        makeManifest: (): Manifest & { count: bigint } => ({ ...appManifest, count: 1n }),
      },
    ])
    .run(({ assert }, row) => {
      assert.throws(
        () => new App(new InMemoryResolver(), { manifest: row.makeManifest() }),
        'Invalid App options. The "manifest" option must be JSON-serializable'
      )
    })

  test('propagate the original error thrown by the manifest’s toJSON method', ({ assert }) => {
    const failure = new Error('The title failed to load')
    const manifest: Manifest & { toJSON: () => never } = {
      ...appManifest,
      toJSON: () => {
        throw failure
      },
    }

    let thrown: unknown
    try {
      new App(new InMemoryResolver(), { manifest })
    } catch (caught) {
      thrown = caught
    }

    assert.strictEqual(thrown, failure)
  })

  test('throw when the options are not an object', ({ assert }) => {
    assert.throws(
      () => new App(new InMemoryResolver(), null as unknown as AppOptions),
      'Invalid App options. The options must be an object'
    )
  })
})

test.group('App | handlers and addresses from untyped callers', () => {
  test('treat a handler as private unless isPublic is exactly true', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      {
        isPublic: 'false' as unknown as boolean,
        params: [],
        call: async () => {
          hasHandlerRun = true
          return { ...successResponse }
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
      {
        backlit: packageJson.version,
        type: 'error',
        status: 401,
        message: 'Sign in to see this view',
      }
    )
    assert.isFalse(hasHandlerRun)
  })

  test('treat omitted address args as an empty list', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'index' },
      { isPublic: true, params: [], call: async () => ({ ...successResponse }) }
    )
    const address = { resource: 'invoices', view: 'index' } as ViewAddress

    assert.deepEqual(await new App(resolver).renderView(new ContextFactory().create(), address), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('allow a handler to omit its parameter list', async ({ assert }) => {
    const handler = {
      isPublic: true,
      call: async () => ({ ...successResponse }),
    } as unknown as Handler
    const resolver: ResolverContract = {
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
      { backlit: packageJson.version, type: 'success', status: 200 }
    )
  })
})

test.group('App | params', () => {
  test('return undefined for undeclared parameters', async ({ assert }) => {
    const inheritedValues: unknown[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'show' },
      {
        isPublic: true,
        params: ['id'],
        call: async (ctx) => {
          inheritedValues.push(ctx.params.constructor, ctx.params.toString)
          return { ...successResponse }
        },
      }
    )

    await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'show',
      args: ['7'],
    })

    assert.deepEqual(inheritedValues, [undefined, undefined])
  })

  test('preserve the value of a parameter named __proto__', async ({ assert }) => {
    const paramEntries: unknown[] = []
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', view: 'show' },
      {
        isPublic: true,
        params: ['__proto__'],
        call: async (ctx) => {
          paramEntries.push(...Object.entries(ctx.params))
          return { ...successResponse }
        },
      }
    )

    await new App(resolver).renderView(new ContextFactory().create(), {
      resource: 'invoices',
      view: 'show',
      args: ['7'],
    })

    assert.deepEqual(paramEntries, [['__proto__', '7']])
  })
})

test.group('App | arguments', () => {
  test('throw when resolver is null', ({ assert }) => {
    assert.plan(2)
    try {
      new App(null as unknown as ResolverContract)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
      )
    }
  })

  test('throw when resolver is not an object', ({ assert }) => {
    assert.plan(2)
    try {
      new App('resolver' as unknown as ResolverContract)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
      )
    }
  })

  test('throw when resolver is an array', ({ assert }) => {
    assert.plan(2)
    try {
      new App([] as unknown as ResolverContract)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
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
      } as unknown as ResolverContract)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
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
      } as unknown as ResolverContract)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
      )
    }
  })

  test('throw when resolver.action is not a function', ({ assert }) => {
    assert.plan(2)
    try {
      new App({
        view: async () => null,
        zone: async () => null,
      } as unknown as ResolverContract)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
      )
    }
  })

  test('validate the resolver before the app options', ({ assert }) => {
    assert.plan(2)
    try {
      new App(null as unknown as ResolverContract, null as unknown as AppOptions)
    } catch (failure) {
      assert.instanceOf(failure, InvalidArgumentsException)
      assert.equal(
        (failure as Error).message,
        'Invalid App arguments. The resolver must implement view(), zone() and action()'
      )
    }
  })
})
