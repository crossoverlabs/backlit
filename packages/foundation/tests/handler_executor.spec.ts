/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import { test } from '@japa/runner'

import { refreshResponse, successResponse } from './fixtures/responses.ts'
import { ContextFactory, HttpDataFactory } from '../src/factories/main.ts'
import {
  Context,
  HandlerExecutor,
  isStream,
  UnauthorizedException,
  ZonesReference,
} from '../src/main.ts'
import packageJson from '../package.json' with { type: 'json' }

test.group('HandlerExecutor | constructor', () => {
  test('coerce isPublic to false unless it is strictly true', ({ assert }) => {
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: [] },
      {
        isPublic: 'false' as unknown as boolean,
        execute: async () => ({ ...successResponse }),
      }
    )

    assert.isFalse(executor.isPublic)
  })

  test('expose frozen params when the handler declares parameter names', ({ assert }) => {
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: ['42', '2026'] },
      {
        isPublic: true,
        params: ['id', 'year'],
        execute: async () => ({ ...successResponse }),
      }
    )

    assert.deepEqual(executor.params, ['id', 'year'])
    assert.isTrue(Object.isFrozen(executor.params))
  })

  test('leave params undefined when the handler omits parameter names', ({ assert }) => {
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'index', args: [] },
      {
        isPublic: true,
        execute: async () => ({ ...successResponse }),
      }
    )

    assert.isUndefined(executor.params)
  })

  test('throw InvalidArgumentsException when args count does not match params count ({label})')
    .with([
      {
        label: 'too few arguments',
        args: ['42'],
        expectedMessage: 'The zone "invoices.payments" expects 2 argument(s), received 1',
      },
      {
        label: 'too many arguments',
        args: ['42', '2026', 'extra'],
        expectedMessage: 'The zone "invoices.payments" expects 2 argument(s), received 3',
      },
    ])
    .run(({ assert }, { args, expectedMessage }) => {
      assert.throws(
        () =>
          new HandlerExecutor(
            { kind: 'zone', resource: 'invoices', name: 'payments', args },
            {
              isPublic: true,
              params: ['id', 'year'],
              execute: async () => ({ ...successResponse }),
            }
          ),
        InvalidArgumentsException,
        expectedMessage
      )
    })

  test('keep internal args and params isolated from input array mutations', async ({ assert }) => {
    const args = ['42']
    const params = ['id']
    let capturedParams: Record<string, string | undefined> | undefined
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args },
      {
        isPublic: true,
        params,
        execute: async (ctx) => {
          capturedParams = ctx.params
          return { ...successResponse }
        },
      }
    )

    args.push('extra')
    params.push('other')

    const ctx = executor.createContext()
    await executor.execute(ctx)

    assert.deepEqual(ctx.args, ['42'])
    assert.deepEqual(executor.params, ['id'])
    assert.deepEqual(capturedParams, Object.assign(Object.create(null), { id: '42' }))
  })
})

test.group('HandlerExecutor | createContext', () => {
  test('build a root Context from the handler address, visibility and options', ({ assert }) => {
    const http = new HttpDataFactory().create()
    const user = { id: 7 }
    const onDefect = () => {}
    const sourceZone = { resource: 'invoices', zone: 'totals', args: ['42'] }
    const executor = new HandlerExecutor(
      { kind: 'action', resource: 'invoices', name: 'approve', args: ['42'] },
      {
        isPublic: true,
        params: ['id'],
        execute: async () => ({ ...refreshResponse }),
      }
    )

    const ctx = executor.createContext({ http, user, onDefect, sourceZone })

    assert.instanceOf(ctx, Context)
    assert.equal(ctx.kind, 'action')
    assert.equal(ctx.resource, 'invoices')
    assert.equal(ctx.name, 'approve')
    assert.deepEqual(ctx.args, ['42'])
    assert.isTrue(ctx.isPublic)
    assert.strictEqual(ctx.http, http)
    assert.strictEqual(ctx.user, user)
    assert.strictEqual(ctx.onDefect, onDefect)
    assert.strictEqual(ctx.sourceZone, sourceZone)
    assert.deepEqual(Object.keys(ctx.params), [])
    assert.isNull(Object.getPrototypeOf(ctx.params))
    assert.instanceOf(ctx.zonesReference, ZonesReference)
    assert.deepEqual(ctx.zonesReference.toArray(), [])
  })

  test('forward embedId, state and embedStates to the created Context', ({ assert }) => {
    const state = Object.assign(Object.create(null), { currency: 'USD' })
    const embedStates = Object.assign(Object.create(null), { totals: state })
    const executor = new HandlerExecutor(
      { kind: 'zone', resource: 'invoices', name: 'totals', args: ['42'] },
      {
        isPublic: true,
        params: ['id'],
        execute: async () => ({ ...successResponse }),
      }
    )

    const ctx = executor.createContext({ embedId: 'totals', state, embedStates })

    assert.equal(ctx.embedId, 'totals')
    assert.strictEqual(ctx.state, state)
    assert.strictEqual(ctx.embedStates, embedStates)
  })

  test('isolate returned ctx.args from internal handler args', async ({ assert }) => {
    let capturedParams: Record<string, string | undefined> | undefined
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: ['42'] },
      {
        isPublic: true,
        params: ['id'],
        execute: async (ctx) => {
          capturedParams = ctx.params
          return { ...successResponse }
        },
      }
    )

    const firstCtx = executor.createContext()
    firstCtx.args[0] = 'tampered'
    firstCtx.args.push('extra')

    const secondCtx = executor.createContext()
    await executor.execute(firstCtx)

    assert.deepEqual(secondCtx.args, ['42'])
    assert.deepEqual(capturedParams, Object.assign(Object.create(null), { id: '42' }))
  })
})

test.group('HandlerExecutor | execute', () => {
  test('throw UnauthorizedException with a kind-specific message for a private {kind} with no user')
    .with([
      { kind: 'view' as const, message: 'Sign in to see this view' },
      { kind: 'zone' as const, message: 'Sign in to see this zone' },
      { kind: 'action' as const, message: 'Sign in to run this action' },
    ])
    .run(async ({ assert }, { kind, message }) => {
      assert.plan(4)
      let hasHandlerRun = false
      const executor = new HandlerExecutor(
        { kind, resource: 'invoices', name: 'show', args: [] },
        {
          isPublic: false,
          execute: async () => {
            hasHandlerRun = true
            return { ...successResponse }
          },
        }
      )

      try {
        await executor.execute(new ContextFactory().merge({ kind }).create())
      } catch (error) {
        assert.instanceOf(error, UnauthorizedException)
        assert.equal((error as UnauthorizedException).status, 401)
        assert.equal((error as UnauthorizedException).message, message)
      }
      assert.isFalse(hasHandlerRun)
    })

  test('throw UnauthorizedException without running a handler unless isPublic is exactly true', async ({
    assert,
  }) => {
    assert.plan(4)
    let hasHandlerRun = false
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: [] },
      {
        isPublic: 'false' as unknown as boolean,
        execute: async () => {
          hasHandlerRun = true
          return { ...successResponse }
        },
      }
    )

    try {
      await executor.execute(new ContextFactory().create())
    } catch (error) {
      assert.instanceOf(error, UnauthorizedException)
      assert.equal((error as UnauthorizedException).status, 401)
      assert.equal((error as UnauthorizedException).message, 'Sign in to see this view')
    }
    assert.isFalse(hasHandlerRun)
  })

  test('run a private handler when ctx.user is present', async ({ assert }) => {
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: [] },
      {
        isPublic: false,
        execute: async () => ({ ...successResponse }),
      }
    )
    const ctx = new ContextFactory().merge({ user: { id: 1 } }).create()

    const result = await executor.execute(ctx)

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
  })

  test('run a public handler without a user', async ({ assert }) => {
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: [] },
      {
        isPublic: true,
        execute: async () => ({ ...successResponse }),
      }
    )

    const result = await executor.execute(new ContextFactory().create())

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
  })

  test('populate a null-prototype ctx.params map without overwriting ctx.args', async ({
    assert,
  }) => {
    let observedPrototype: unknown
    let observedConstructor: unknown
    let observedParams: Record<string, string | undefined> | undefined
    let observedArgs: string[] | undefined
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: ['42', 'safe'] },
      {
        isPublic: true,
        params: ['id', '__proto__'],
        execute: async (ctx) => {
          observedPrototype = Object.getPrototypeOf(ctx.params)
          observedConstructor = ctx.params.constructor
          observedParams = ctx.params
          observedArgs = ctx.args
          return { ...successResponse }
        },
      }
    )
    const ctx = new ContextFactory().merge({ args: ['original'] }).create()

    await executor.execute(ctx)

    assert.isNull(observedPrototype)
    assert.isUndefined(observedConstructor)
    assert.equal(observedParams?.id, '42')
    assert.equal(
      observedParams ? Object.getOwnPropertyDescriptor(observedParams, '__proto__')?.value : null,
      'safe'
    )
    assert.deepEqual(observedArgs, ['original'])
  })

  test('preserve existing ctx.params when the handler omits params', async ({ assert }) => {
    let observedId: string | undefined
    const executor = new HandlerExecutor(
      { kind: 'view', resource: 'invoices', name: 'show', args: ['42'] },
      {
        isPublic: true,
        execute: async (ctx) => {
          observedId = ctx.params.id
          return { ...successResponse }
        },
      }
    )
    const ctx = new ContextFactory().create()
    ctx.params.id = 'prepopulated'

    await executor.execute(ctx)

    assert.equal(observedId, 'prepopulated')
  })

  test('forward action input to the handler', async ({ assert }) => {
    const inputs: unknown[] = []
    const executor = new HandlerExecutor(
      { kind: 'action', resource: 'invoices', name: 'approve', args: [] },
      {
        isPublic: true,
        execute: async (_ctx, input) => {
          inputs.push(input)
          return { ...refreshResponse }
        },
      }
    )
    const ctx = new ContextFactory().merge({ kind: 'action' }).create()

    await executor.execute(ctx, { batch: 3 })

    assert.deepEqual(inputs, [{ batch: 3 }])
  })

  test('return a response stream unchanged', async ({ assert }) => {
    const executor = new HandlerExecutor(
      { kind: 'action', resource: 'invoices', name: 'import', args: [] },
      {
        isPublic: true,
        async *execute() {
          yield { ...successResponse }
          yield { ...refreshResponse }
        },
      }
    )
    const ctx = new ContextFactory().merge({ kind: 'action' }).create()

    const result = await executor.execute(ctx)

    /**
     * Fail early if the handler did not return an async iterable stream.
     */
    if (!isStream(result)) {
      return assert.fail('Expected a response stream')
    }
    const responses = []
    for await (const response of result) {
      responses.push(response)
    }
    assert.deepEqual(responses, [
      { backlit: packageJson.version, type: 'success', status: 200 },
      { backlit: packageJson.version, type: 'refresh', status: 200 },
    ])
  })

  test('leave ctx.zonesReference unchanged when executing a zone handler', async ({ assert }) => {
    let observedZones: readonly string[] = []
    const executor = new HandlerExecutor(
      { kind: 'zone', resource: 'invoices', name: 'totals', args: ['42'] },
      {
        isPublic: true,
        params: ['id'],
        execute: async (ctx) => {
          observedZones = ctx.zonesReference.toArray()
          return { ...successResponse }
        },
      }
    )
    const ctx = executor.createContext()
    ctx.zonesReference.track('invoices', 'totals')

    const result = await executor.execute(ctx)

    assert.deepEqual(result, { backlit: packageJson.version, type: 'success', status: 200 })
    assert.deepEqual(observedZones, ['invoices.totals'])
  })
})
