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
  type CookieJar,
  type HttpData,
  HttpKernel,
  isStream,
  MiddlewareRunner,
} from '../../src/main.ts'
import type {
  Adapter,
  BodyparserAdapter,
  CallResult,
  CookieOptions,
  CookiesAdapter,
  DeleteCookieOptions,
  ErrorHandler,
  Handler,
  HttpAddress,
  HttpKernelOptions,
  HttpReply,
  Middleware,
  NextFn,
  Protocol,
  Resolution,
  StdioData,
  User,
} from '../../src/types.ts'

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

  test('give the App to an adapter with mount', ({ expectTypeOf }) => {
    expectTypeOf<Adapter>().toEqualTypeOf<{ attach(app: App): void }>()
    expectTypeOf<App['mount']>().toEqualTypeOf<(adapter: Adapter) => void>()
  })

  test('refuse an adapter with no attach', () => {
    const app = new App(new FakeResolver())
    // The call only proves the type, so the test does not run it.
    void (() => {
      // @ts-expect-error -- an adapter gives `attach(app)`
      app.mount({})
    })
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

test.group('Types | ctx.http', () => {
  test('give the seven members of ctx.http', ({ expectTypeOf }) => {
    expectTypeOf<HttpData['method']>().toEqualTypeOf<string>()
    expectTypeOf<HttpData['url']>().toEqualTypeOf<URL>()
    expectTypeOf<HttpData['headers']>().toEqualTypeOf<Headers>()
    expectTypeOf<HttpData['ip']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<HttpData['cookies']>().toEqualTypeOf<CookieJar>()
    expectTypeOf<HttpData['body']>().toEqualTypeOf<() => Promise<unknown>>()
    expectTypeOf<HttpData['raw']>().toEqualTypeOf<unknown>()
  })

  test('refuse json and formdata on ctx.http and on the bodyparser adapter', () => {
    const readBody = (http: HttpData) => {
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.json
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.formdata
    }
    // @ts-expect-error -- the bodyparser adapter has only `body`
    const bodyparser: BodyparserAdapter = { json: async () => undefined }
    void readBody
    void bodyparser
  })

  test('make ctx.http from the request and the two adapters', ({ expectTypeOf }) => {
    expectTypeOf<ConstructorParameters<typeof HttpData>>().toEqualTypeOf<
      [
        {
          method: string
          url: URL
          headers: Headers
          ip: string | undefined
          cookies: CookiesAdapter
          bodyparser: BodyparserAdapter
          raw: unknown
        },
      ]
    >()
  })

  test('give get, set and delete on the cookie jar', ({ expectTypeOf }) => {
    expectTypeOf<CookieJar['get']>().toEqualTypeOf<(name: string) => string | undefined>()
    expectTypeOf<CookieJar['set']>().toEqualTypeOf<
      (name: string, value: string, options?: CookieOptions) => void
    >()
    expectTypeOf<CookieJar['delete']>().toEqualTypeOf<
      (name: string, options?: DeleteCookieOptions) => void
    >()
  })

  test('take the seven cookie options, each optional', ({ expectTypeOf }) => {
    expectTypeOf<CookieOptions>().toEqualTypeOf<{
      maxAge?: number
      expires?: Date
      path?: string
      domain?: string
      secure?: boolean
      httpOnly?: boolean
      sameSite?: 'strict' | 'lax' | 'none'
    }>()
    expectTypeOf<DeleteCookieOptions>().toEqualTypeOf<{ path?: string; domain?: string }>()
  })

  test('refuse a cookie option that is not one of the seven', () => {
    // @ts-expect-error -- `set` takes only the seven options
    const unknownOption: CookieOptions = { priority: 'high' }
    // @ts-expect-error -- `sameSite` is `strict`, `lax` or `none`
    const unknownSameSite: CookieOptions = { sameSite: 'always' }
    void unknownOption
    void unknownSameSite
  })

  test('give the functions of the two adapters', ({ expectTypeOf }) => {
    expectTypeOf<CookiesAdapter>().toEqualTypeOf<{
      get(name: string): string | undefined
      set(name: string, value: string, options: CookieOptions): void
      delete(name: string, options: DeleteCookieOptions): void
    }>()
    expectTypeOf<BodyparserAdapter>().toEqualTypeOf<{
      body(): Promise<unknown>
    }>()
  })
})

test.group('Types | HttpKernel', () => {
  test('make the kernel with the app, the middleware and onError', ({ expectTypeOf }) => {
    expectTypeOf<ConstructorParameters<typeof HttpKernel>>().toEqualTypeOf<
      [App, HttpKernelOptions]
    >()
    expectTypeOf<HttpKernelOptions>().toEqualTypeOf<{
      middleware?: Middleware[]
      onError: (error: unknown, ctx: Context) => void | Promise<void>
    }>()
  })

  test('refuse a kernel with no onError', () => {
    // @ts-expect-error -- the adapter gives `onError`
    new HttpKernel(new App(new FakeResolver()), { middleware: [] })
  })

  test('take ctx.http and the address, and give the reply', ({ expectTypeOf }) => {
    expectTypeOf<HttpAddress>().toEqualTypeOf<{
      kind: 'view' | 'action'
      resource: string
      name: string
    }>()
    expectTypeOf<HttpKernel['handle']>().toEqualTypeOf<
      (http: HttpData, address: HttpAddress) => Promise<HttpReply>
    >()
  })

  test('give a string body with the Backlit media type, and SSE events with the stream type', ({
    expectTypeOf,
  }) => {
    const reply = {} as HttpReply
    if (reply.contentType === 'text/event-stream') {
      expectTypeOf(reply.status).toEqualTypeOf<200>()
      expectTypeOf(reply.body).toEqualTypeOf<AsyncIterable<string>>()
    } else {
      expectTypeOf(reply.contentType).toEqualTypeOf<'application/vnd.backlit+json'>()
      expectTypeOf(reply.status).toEqualTypeOf<number>()
      expectTypeOf(reply.body).toEqualTypeOf<string>()
    }
  })
})
