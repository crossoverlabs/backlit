/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BacklitResponse } from '@usebacklit/protocol'

import { makeContext, toServerError } from '../helpers/calls.ts'
import { FakeResolver } from '../helpers/resolver.ts'
import {
  App,
  Context,
  isStream,
  MiddlewareRunner,
  type CallResult,
  type ErrorHandler,
  type Handler,
  type HttpData,
  type Middleware,
  type NextFn,
  type Protocol,
  type Resolution,
  type StdioData,
  type User,
} from '../../src/main.ts'

test.group('Types | context', () => {
  test('give the address, the protocol and the transports', ({ expectTypeOf }) => {
    expectTypeOf<Context['protocol']>().toEqualTypeOf<Protocol>()
    expectTypeOf<Context['kind']>().toEqualTypeOf<'view' | 'action'>()
    expectTypeOf<Context['resource']>().toEqualTypeOf<string>()
    expectTypeOf<Context['name']>().toEqualTypeOf<string>()
    expectTypeOf<Context['isPublic']>().toEqualTypeOf<boolean>()
    expectTypeOf<Context>().toHaveProperty('http').toEqualTypeOf<HttpData | undefined>()
    expectTypeOf<Context>().toHaveProperty('stdio').toEqualTypeOf<StdioData | undefined>()
    expectTypeOf<Context>().toHaveProperty('user').toEqualTypeOf<User | undefined>()
  })

  test('make the context with the address, the protocol and the transports', ({ expectTypeOf }) => {
    expectTypeOf<ConstructorParameters<typeof Context>>().toEqualTypeOf<
      [
        {
          protocol: Protocol
          kind: 'view' | 'action'
          resource: string
          name: string
          isPublic: boolean
          http?: HttpData
          stdio?: StdioData
          user?: User
        },
      ]
    >()
    expectTypeOf(
      new Context({
        protocol: 'backlit',
        kind: 'view',
        resource: 'invoices',
        name: 'index',
        isPublic: true,
      })
    ).toEqualTypeOf<Context>()
  })

  test('take the values that an app merges into Context', ({ expectTypeOf }) => {
    expectTypeOf<Context>().toHaveProperty('tenant').toEqualTypeOf<string | undefined>()
  })

  test('take the fields that an app merges into User', ({ expectTypeOf }) => {
    expectTypeOf<User>().toEqualTypeOf<{ id: number }>()
  })

  test('take the protocol names that an integration merges into Protocols', ({ expectTypeOf }) => {
    expectTypeOf<Protocol>().toEqualTypeOf<'backlit' | 'mcp'>()
  })
})

test.group('Types | middleware', () => {
  test('take the context and next, and give one response or a stream', ({ expectTypeOf }) => {
    expectTypeOf<CallResult>().toEqualTypeOf<BacklitResponse | AsyncIterable<BacklitResponse>>()
    expectTypeOf<NextFn>().toEqualTypeOf<() => Promise<CallResult>>()
    expectTypeOf<Middleware>().toEqualTypeOf<(ctx: Context, next: NextFn) => Promise<CallResult>>()
  })

  test('take the error and the context in the error handler, and give a call result', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ErrorHandler>().toEqualTypeOf<
      (error: unknown, ctx: Context) => Promise<CallResult>
    >()
    expectTypeOf<ConstructorParameters<typeof MiddlewareRunner>>().toEqualTypeOf<
      [Middleware[], ErrorHandler]
    >()
  })

  test('refuse a middleware that returns something other than a call result', () => {
    // @ts-expect-error -- a middleware gives a Backlit response or a stream of them
    new MiddlewareRunner([async () => 'done'], toServerError)
  })

  test('refuse a runner with no error handler', () => {
    // @ts-expect-error -- the integration gives the error handler
    new MiddlewareRunner([])
  })

  test('give a call result from the runner', ({ expectTypeOf }) => {
    expectTypeOf<MiddlewareRunner['run']>().returns.toEqualTypeOf<Promise<CallResult>>()
  })

  test('narrow a call result with isStream', ({ expectTypeOf }) => {
    const result = {} as CallResult
    if (isStream(result)) {
      expectTypeOf(result).toEqualTypeOf<AsyncIterable<BacklitResponse>>()
    } else {
      expectTypeOf(result).toEqualTypeOf<BacklitResponse>()
    }
  })
})

test.group('Types | App', () => {
  test('give a handler public and call', ({ expectTypeOf }) => {
    expectTypeOf<Handler['public']>().toEqualTypeOf<boolean>()
    expectTypeOf<Handler['call']>().toEqualTypeOf<
      (ctx: Context, input: unknown) => Promise<BacklitResponse> | AsyncIterable<BacklitResponse>
    >()
  })

  test('give a resolution from resolve, and a call result from each entry point', ({
    expectTypeOf,
  }) => {
    const app = new App(new FakeResolver())
    expectTypeOf(app.resolve('view', { resource: 'invoices', view: 'index' })).toEqualTypeOf<
      Promise<Resolution>
    >()
    expectTypeOf(app.renderView).returns.toEqualTypeOf<Promise<CallResult>>()
    expectTypeOf(app.invokeAction).returns.toEqualTypeOf<Promise<CallResult>>()
  })

  test('refuse an address that does not match its kind', () => {
    const app = new App(new FakeResolver())
    // @ts-expect-error -- a view address has `view`, not `action`
    void app.resolve('view', { resource: 'invoices', action: 'delete' })
    // @ts-expect-error -- an action address has `action`, not `view`
    void app.resolve('action', { resource: 'invoices', view: 'index' })
  })

  test('refuse an action with no input', () => {
    const app = new App(new FakeResolver())
    // @ts-expect-error -- `invokeAction` takes the input as its third argument
    void app.invokeAction(makeContext(), { resource: 'invoices', action: 'delete' })
  })
})
