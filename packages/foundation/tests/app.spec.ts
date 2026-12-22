/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { appManifest } from './fixtures/manifest.ts'
import { refreshResponse, successResponse } from './fixtures/responses.ts'
import { collectStream } from './helpers/collect_stream.ts'
import { InMemoryAdapter } from './helpers/in_memory_adapter.ts'
import { ContextFactory, InMemoryResolver } from '../src/factories/main.ts'
import { App, HandlerExecutor, isStream, type Context } from '../src/main.ts'
import packageJson from '../package.json' with { type: 'json' }

test.group('App | mount', () => {
  test('let a mounted adapter call the app', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )
    const adapter = new InMemoryAdapter().route('view', 'invoices', 'index')

    new App(resolver).mount(adapter)
    const result = await adapter.call('view', 'invoices', 'index', new ContextFactory().create())

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
  })
})

test.group('App | resolve', () => {
  test('return null for an unknown {kind}')
    .with([{ kind: 'view' as const }, { kind: 'zone' as const }, { kind: 'action' as const }])
    .run(async ({ assert }, { kind }) => {
      const app = new App(new InMemoryResolver())

      const resolved = await app.resolve({ kind, resource: 'invoices', name: 'missing', args: [] })

      assert.isNull(resolved)
    })

  test('resolve a public view without running it', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: true,
        execute: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.isNotNull(resolved)
    assert.instanceOf(resolved, HandlerExecutor)
    assert.isTrue(resolved?.isPublic)
    assert.isFalse(hasHandlerRun)
  })

  test('resolve a private action without running it', async ({ assert }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'delete' },
      {
        isPublic: false,
        execute: async () => {
          hasHandlerRun = true
          return { ...refreshResponse }
        },
      }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'delete',
      args: [],
    })

    assert.isNotNull(resolved)
    assert.isFalse(resolved?.isPublic)
    assert.isFalse(hasHandlerRun)
  })

  test('preserve isPublic when resolving a known zone', async ({ assert }) => {
    const resolver = new InMemoryResolver().addZone(
      { resource: 'invoices', name: 'payments' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })

    assert.isNotNull(resolved)
    assert.isTrue(resolved?.isPublic)
  })

  test('resolve a handler as private unless isPublic is exactly true', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: 'false' as unknown as boolean,
        execute: async () => ({ ...successResponse }),
      }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.isNotNull(resolved)
    assert.isFalse(resolved?.isPublic)
  })
})

test.group('App | execute', () => {
  test('return 401 with a message for a private {kind} with no user')
    .with([
      { kind: 'view' as const, message: 'Sign in to see this view' },
      { kind: 'zone' as const, message: 'Sign in to see this zone' },
      { kind: 'action' as const, message: 'Sign in to run this action' },
    ])
    .run(async ({ assert }, { kind, message }) => {
      let hasHandlerRun = false
      const resolver = new InMemoryResolver().add(
        kind,
        { resource: 'invoices', name: 'index' },
        {
          isPublic: false,
          execute: async () => {
            hasHandlerRun = true
            return { ...successResponse }
          },
        }
      )

      const resolved = await new App(resolver).resolve({
        kind,
        resource: 'invoices',
        name: 'index',
        args: [],
      })
      const result = await resolved?.execute(new ContextFactory().merge({ kind }).create())

      assert.deepEqual(result, {
        backlit: packageJson.version,
        type: 'error',
        status: 401,
        message,
      })
      assert.isFalse(hasHandlerRun)
    })

  test('return 401 without running a handler unless isPublic is exactly true', async ({
    assert,
  }) => {
    let hasHandlerRun = false
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: 'false' as unknown as boolean,
        execute: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const result = await resolved?.execute(new ContextFactory().create())

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to see this view',
    })
    assert.isFalse(hasHandlerRun)
  })

  test('run a private handler when the context has a user', async ({ assert }) => {
    let received: Context | undefined
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      {
        isPublic: false,
        execute: async (ctx) => {
          received = ctx
          return { ...successResponse }
        },
      }
    )
    const ctx = new ContextFactory().merge({ user: { id: 1 } }).create()

    const resolved = await new App(resolver).resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const result = await resolved?.execute(ctx)

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
    assert.strictEqual(received, ctx)
  })

  test('run a public handler without a user', async ({ assert }) => {
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'index' },
      { isPublic: true, execute: async () => ({ ...successResponse }) }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const result = await resolved?.execute(new ContextFactory().create())

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
  })

  test('forward context and input to the handler without overwriting ctx.args', async ({
    assert,
  }) => {
    let received: { ctx: Context; args: string[]; input: unknown } | undefined
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'approve' },
      {
        isPublic: false,
        execute: async (ctx, input) => {
          received = { ctx, args: ctx.args, input }
          return { ...refreshResponse }
        },
      }
    )
    const ctx = new ContextFactory()
      .merge({ kind: 'action', name: 'approve', args: ['7'], user: { id: 1 } })
      .create()

    const resolved = await new App(resolver).resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })
    const result = await resolved?.execute(ctx, { note: 'Paid' })

    assert.deepEqual(result, { backlit: packageJson.version, type: 'refresh', status: 200 })
    assert.deepEqual(received, { ctx, args: ['7'], input: { note: 'Paid' } })
  })

  test('populate ctx.params when the resolved handler declares parameter names', async ({
    assert,
  }) => {
    let receivedParams: Record<string, string | undefined> | undefined
    const resolver = new InMemoryResolver().addView(
      { resource: 'invoices', name: 'show' },
      {
        isPublic: true,
        params: ['id'],
        execute: async (ctx) => {
          receivedParams = ctx.params
          return { ...successResponse }
        },
      }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['42'],
    })
    await resolved?.execute(new ContextFactory().create())

    assert.isNull(Object.getPrototypeOf(receivedParams))
    assert.equal(receivedParams?.id, '42')
  })

  test('return the stream from a handler', async ({ assert }) => {
    const resolver = new InMemoryResolver().addAction(
      { resource: 'invoices', name: 'import' },
      {
        isPublic: true,
        async *execute() {
          yield { ...successResponse }
          yield { ...refreshResponse }
        },
      }
    )

    const resolved = await new App(resolver).resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'import',
      args: [],
    })
    const result = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', name: 'import' }).create()
    )

    if (result === undefined || !isStream(result)) {
      return assert.fail('Expected a response stream')
    }
    assert.deepEqual(await collectStream(result), [
      { backlit: packageJson.version, type: 'success', status: 200 },
      { backlit: packageJson.version, type: 'refresh', status: 200 },
    ])
  })
})

test.group('App | getManifest', () => {
  test('return the configured manifest without calling the resolver', ({ assert }) => {
    let lookupCount = 0
    const resolver = {
      resolve: async () => {
        lookupCount += 1
        return null
      },
    }
    const app = new App(resolver, { manifest: appManifest })

    assert.deepEqual(app.getManifest(), appManifest)
    assert.equal(lookupCount, 0)
  })

  test('return null when the app has no manifest', ({ assert }) => {
    assert.isNull(new App(new InMemoryResolver()).getManifest())
  })
})

// beacon-allow server-design-tests: "Do not write a test for a getter" — getDefectReporter is the public integration surface on App for reading the optional onDefect callback (parallel to App.getManifest), so non-HTTP integrations depend on both its configured and undefined return states directly.
test.group('App | getDefectReporter', () => {
  test('return the configured defect reporter', ({ assert }) => {
    const onDefect = () => {}
    const app = new App(new InMemoryResolver(), { onDefect })

    assert.strictEqual(app.getDefectReporter(), onDefect)
  })

  test('return undefined when the app has no defect reporter', ({ assert }) => {
    assert.isUndefined(new App(new InMemoryResolver()).getDefectReporter())
  })
})
