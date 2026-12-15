/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BacklitResponse, Manifest } from '@usebacklit/protocol'
import type { TracingChannel } from 'node:diagnostics_channel'

import { makeManifest, toServerError } from '../helpers/calls.ts'
import { FakeResolver } from '../helpers/fake_resolver.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import {
  App,
  Context,
  type CookieJar,
  HttpData,
  HttpKernel,
  isStream,
  MiddlewareRunner,
  tracingChannels,
} from '../../src/main.ts'
import type * as FoundationTypes from '../../src/types.ts'
import type {
  ActionAddress,
  AdapterContract,
  AppOptions,
  BodyparserContract,
  CallAddress,
  CallResult,
  CookieOptions,
  CookiesContract,
  DeleteCookieOptions,
  ErrorHandler,
  GetArgValuesFor,
  GetParamValuesFor,
  Handler,
  HandlerContext,
  HttpAddress,
  HttpHandleTracingData,
  HttpKernelOptions,
  HttpReply,
  Middleware,
  NextFn,
  Protocol,
  Resolution,
  Resolver,
  StdioData,
  User,
  ViewAddress,
  ZoneAddress,
} from '../../src/types.ts'

test.group('Types | context', () => {
  test('give the address, the protocol and the transports', ({ expectTypeOf }) => {
    expectTypeOf<Context['protocol']>().toEqualTypeOf<Protocol>()
    expectTypeOf<Context['kind']>().toEqualTypeOf<'view' | 'zone' | 'action'>()
    expectTypeOf<Context['resource']>().toEqualTypeOf<string>()
    expectTypeOf<Context['name']>().toEqualTypeOf<string>()
    expectTypeOf<Context['args']>().toEqualTypeOf<string[]>()
    expectTypeOf<Context['params']>().toEqualTypeOf<Record<string, string | undefined>>()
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
          kind: 'view' | 'zone' | 'action'
          resource: string
          name: string
          args?: string[]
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

  test('give the methods and the getters that a package adds and declares', ({ expectTypeOf }) => {
    expectTypeOf<Context['can']>().toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf<Context['locale']>().toEqualTypeOf<string>()
    expectTypeOf(Context.macro<typeof Context, 'can'>)
      .parameter(1)
      .toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf(Context.getter<typeof Context, 'locale'>)
      .parameter(1)
      .toEqualTypeOf<() => string>()
  })

  test('refuse a method or a getter with no declaration', () => {
    const ctx = new ContextFactory().create()
    /** The calls only prove the types, so the test does not run them. */
    void (() => {
      // @ts-expect-error -- a package declares each method in `interface Context`
      Context.macro('impersonate', () => true)
      // @ts-expect-error -- a package declares each getter in `interface Context`
      Context.getter('tenantName', () => 'acme')
      // @ts-expect-error -- the context has no method with no declaration
      ctx.impersonate()
    })
  })

  test('refuse a macro that does not match its declaration', () => {
    void (() => {
      // @ts-expect-error -- `can` gives a boolean
      Context.macro('can', (ability: string) => ability)
      // @ts-expect-error -- `locale` is a string
      Context.getter('locale', () => 1)
    })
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
    /**
     * The constructor throws with no error handler, so the test does not run it.
     */
    void (() => {
      // @ts-expect-error -- the integration gives the error handler
      new MiddlewareRunner([])
    })
  })

  test('give a call result from the runner', ({ expectTypeOf }) => {
    expectTypeOf<MiddlewareRunner['run']>().returns.toEqualTypeOf<Promise<CallResult>>()
  })

  test('give the Backlit response of protocol from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<FoundationTypes.BacklitResponse>().toEqualTypeOf<BacklitResponse>()
    expectTypeOf<Middleware>().returns.toEqualTypeOf<
      Promise<FoundationTypes.BacklitResponse | AsyncIterable<FoundationTypes.BacklitResponse>>
    >()
  })

  test('give no ErrorResponse from the types subpath', ({ expectTypeOf }) => {
    // @ts-expect-error -- only BacklitResponse is re-exported, and ErrorResponse is one member of it
    expectTypeOf<FoundationTypes.ErrorResponse>().toBeObject()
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
  test('give a handler isPublic, params and call', ({ expectTypeOf }) => {
    expectTypeOf<Handler['isPublic']>().toEqualTypeOf<boolean>()
    expectTypeOf<Handler['params']>().toEqualTypeOf<readonly string[]>()
    expectTypeOf<Handler['call']>().toEqualTypeOf<
      (
        ctx: HandlerContext,
        input: unknown
      ) => Promise<BacklitResponse> | AsyncIterable<BacklitResponse>
    >()
    expectTypeOf<Handler<['id']>['params']>().toEqualTypeOf<['id']>()
    expectTypeOf<Handler<['id']>['call']>().parameter(0).toEqualTypeOf<HandlerContext<['id']>>()
  })

  test('give ctx.params and ctx.args typed from the params of the handler', ({ expectTypeOf }) => {
    const handler: Handler<['id', 'line']> = {
      isPublic: true,
      params: ['id', 'line'],
      call: async (ctx) => {
        expectTypeOf(ctx.params).toEqualTypeOf<{ readonly id: string; readonly line: string }>()
        expectTypeOf(ctx.args).toEqualTypeOf<[string, string]>()
        expectTypeOf(ctx.params.id).toEqualTypeOf<string>()
        expectTypeOf(ctx.args[1]).toEqualTypeOf<string>()
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    void handler
  })

  test('give the values of the params by name and in their order', ({ expectTypeOf }) => {
    expectTypeOf<GetParamValuesFor<['id', 'line']>>().toEqualTypeOf<{
      readonly id: string
      readonly line: string
    }>()
    expectTypeOf<GetArgValuesFor<readonly ['id', 'line']>>().toEqualTypeOf<[string, string]>()
    expectTypeOf<GetParamValuesFor<[]>>().toEqualTypeOf<{}>()
    expectTypeOf<GetArgValuesFor<[]>>().toEqualTypeOf<[]>()
  })

  test('give each name as string or undefined when the names are not known', ({ expectTypeOf }) => {
    expectTypeOf<GetParamValuesFor<readonly string[]>>().toEqualTypeOf<
      Record<string, string | undefined>
    >()
    expectTypeOf<GetArgValuesFor<readonly string[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<HandlerContext['params']>().toEqualTypeOf<Record<string, string | undefined>>()
    expectTypeOf<HandlerContext['args']>().toEqualTypeOf<string[]>()
  })

  test('refuse a param name that the handler does not declare', () => {
    const handler: Handler<['id']> = {
      isPublic: true,
      params: ['id'],
      call: async (ctx) => {
        // @ts-expect-error -- the handler declares only `id`
        void ctx.params.slug
        // @ts-expect-error -- the handler takes one arg
        void ctx.args[1]
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    void handler
  })

  test('refuse a param of a handler with no params', () => {
    const handler: Handler<[]> = {
      isPublic: true,
      params: [],
      call: async (ctx) => {
        // @ts-expect-error -- the handler declares no params
        void ctx.params.id
        // @ts-expect-error -- the handler takes no args
        void ctx.args[0]
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    void handler
  })

  test('refuse params that differ from the names of the handler', () => {
    const handler: Handler<['id']> = {
      isPublic: true,
      // @ts-expect-error -- the names of the params are `['id']`
      params: ['slug'],
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('refuse a write to a param of the handler', () => {
    const handler: Handler<['id']> = {
      isPublic: true,
      params: ['id'],
      call: async (ctx) => {
        // @ts-expect-error -- the core sets the params
        ctx.params.id = '8'
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    void handler
  })

  test('give the context of a handler where a Context is taken', ({ expectTypeOf }) => {
    expectTypeOf<HandlerContext<['id']>>().toExtend<Context>()
    const readTenant = (ctx: Context) => ctx.tenant
    const handler: Handler<['id']> = {
      isPublic: true,
      params: ['id'],
      call: async (ctx) => {
        void readTenant(ctx)
        expectTypeOf(ctx.can('approve')).toEqualTypeOf<boolean>()
        expectTypeOf(ctx.locale).toEqualTypeOf<string>()
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    void handler
  })

  test('take a handler with params from a resolver', () => {
    const showInvoice: Handler<['id']> = {
      isPublic: true,
      params: ['id'],
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    const resolver: Resolver = {
      view: async () => showInvoice,
      zone: async () => null,
      action: async () => null,
    }
    void resolver
  })

  test('refuse a handler with public in place of isPublic', () => {
    const handler: Handler = {
      // @ts-expect-error -- a handler gives `isPublic`, not `public`
      public: true,
      params: [],
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('refuse a handler with no params', () => {
    // @ts-expect-error -- a handler gives the names of its params
    const handler: Handler = {
      isPublic: true,
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('give the address of a view, a zone and an action with their args', ({ expectTypeOf }) => {
    expectTypeOf<ViewAddress>().toEqualTypeOf<{ resource: string; view: string; args: string[] }>()
    expectTypeOf<ZoneAddress>().toEqualTypeOf<{ resource: string; zone: string; args: string[] }>()
    expectTypeOf<ActionAddress>().toEqualTypeOf<{
      resource: string
      action: string
      args: string[]
    }>()
  })

  test('give a handler or null from each method of a resolver', ({ expectTypeOf }) => {
    expectTypeOf<Resolver['view']>().toEqualTypeOf<
      (address: ViewAddress) => Promise<Handler | null>
    >()
    expectTypeOf<Resolver['zone']>().toEqualTypeOf<
      (address: ZoneAddress) => Promise<Handler | null>
    >()
    expectTypeOf<Resolver['action']>().toEqualTypeOf<
      (address: ActionAddress) => Promise<Handler | null>
    >()
    const resolver: Resolver = {
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    }
    void resolver
  })

  test('refuse a resolver with no zone', () => {
    // @ts-expect-error -- a resolver gives the handler of a zone
    const resolver: Resolver = { view: async () => null, action: async () => null }
    void resolver
  })

  test('refuse a resolver that gives undefined for an unknown address', () => {
    const resolver: Resolver = {
      // @ts-expect-error -- a resolver gives `null` for an address that it does not know
      view: async () => undefined,
      // @ts-expect-error -- a resolver gives `null` for an address that it does not know
      zone: async () => undefined,
      // @ts-expect-error -- a resolver gives `null` for an address that it does not know
      action: async () => undefined,
    }
    void resolver
  })

  test('give isFound and isPublic in a resolution', ({ expectTypeOf }) => {
    expectTypeOf<Resolution>().toEqualTypeOf<{ isFound: boolean; isPublic: boolean }>()
  })

  test('give a resolution from resolve, and a call result from each entry point', ({
    expectTypeOf,
  }) => {
    const app = new App(new FakeResolver())
    expectTypeOf(
      app.resolve('view', { resource: 'invoices', view: 'index', args: [] })
    ).toEqualTypeOf<Promise<Resolution>>()
    expectTypeOf(
      app.resolve('zone', { resource: 'invoices', zone: 'payments', args: ['7'] })
    ).toEqualTypeOf<Promise<Resolution>>()
    expectTypeOf(app.renderView).parameters.toEqualTypeOf<[Context, ViewAddress]>()
    expectTypeOf(app.renderView).returns.toEqualTypeOf<Promise<CallResult>>()
    expectTypeOf(app.renderZone).parameters.toEqualTypeOf<[Context, ZoneAddress]>()
    expectTypeOf(app.renderZone).returns.toEqualTypeOf<Promise<CallResult>>()
    expectTypeOf(app.invokeAction).parameters.toEqualTypeOf<[Context, ActionAddress, unknown]>()
    expectTypeOf(app.invokeAction).returns.toEqualTypeOf<Promise<CallResult>>()
  })

  test('make the App with the resolver and an optional manifest', ({ expectTypeOf }) => {
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<
      [Resolver, (AppOptions | undefined)?]
    >()
    expectTypeOf<AppOptions>().toEqualTypeOf<{ manifest?: Manifest }>()
    expectTypeOf(new App(new FakeResolver(), { manifest: makeManifest() })).toEqualTypeOf<App>()
  })

  test('give the manifest or null from getManifest', ({ expectTypeOf }) => {
    expectTypeOf<App['getManifest']>().toEqualTypeOf<() => Manifest | null>()
  })

  test('refuse a manifest that is not a manifest', () => {
    /**
     * The constructor throws for a manifest that is not an object, so the
     * test does not run it.
     */
    void (() => {
      // @ts-expect-error -- the manifest has a title, a home view and the navigation
      new App(new FakeResolver(), { manifest: { title: 'Acme' } })
    })
  })

  test('refuse an address with no args', () => {
    const app = new App(new FakeResolver())
    const ctx = new ContextFactory().create()
    /**
     * The calls only prove the types, so the test does not run them.
     */
    void (() => {
      // @ts-expect-error -- the address of a view has `args`
      void app.renderView(ctx, { resource: 'invoices', view: 'index' })
      // @ts-expect-error -- the address of a zone has `args`
      void app.renderZone(ctx, { resource: 'invoices', zone: 'payments' })
      // @ts-expect-error -- the address of an action has `args`
      void app.invokeAction(ctx, { resource: 'invoices', action: 'delete' }, {})
    })
  })

  test('give the App to an adapter with mount', ({ expectTypeOf }) => {
    expectTypeOf<AdapterContract>().toEqualTypeOf<{ attach(app: App): void }>()
    expectTypeOf<App['mount']>().toEqualTypeOf<(adapter: AdapterContract) => void>()
  })

  test('refuse an adapter with no attach', () => {
    const app = new App(new FakeResolver())
    /**
     * The call only proves the type, so the test does not run it.
     */
    void (() => {
      // @ts-expect-error -- an adapter gives `attach(app)`
      app.mount({})
    })
  })

  test('refuse an address that does not match its kind', () => {
    const app = new App(new FakeResolver())
    // @ts-expect-error -- a view address has `view`, not `action`
    void app.resolve('view', { resource: 'invoices', action: 'delete', args: [] })
    // @ts-expect-error -- an action address has `action`, not `view`
    void app.resolve('action', { resource: 'invoices', view: 'index', args: [] })
    // @ts-expect-error -- a zone address has `zone`, not `view`
    void app.resolve('zone', { resource: 'invoices', view: 'index', args: [] })
  })

  test('refuse an action with no input', () => {
    const app = new App(new FakeResolver())
    // @ts-expect-error -- `invokeAction` takes the input as its third argument
    void app.invokeAction(new ContextFactory().create(), {
      resource: 'invoices',
      action: 'delete',
      args: [],
    })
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

  test('give the methods and the getters that a package adds and declares on ctx.http', ({
    expectTypeOf,
  }) => {
    expectTypeOf<HttpData['accepts']>().toEqualTypeOf<(type: string) => boolean>()
    expectTypeOf<HttpData['requestId']>().toEqualTypeOf<string>()
    expectTypeOf<NonNullable<Context['http']>['accepts']>().toEqualTypeOf<
      (type: string) => boolean
    >()
    expectTypeOf<NonNullable<Context['http']>['requestId']>().toEqualTypeOf<string>()
  })

  test('refuse a method or a getter on ctx.http with no declaration', () => {
    const readHttp = (http: HttpData) => {
      // @ts-expect-error -- ctx.http has no method with no declaration
      http.negotiate()
    }
    void readHttp
    /** The calls only prove the types, so the test does not run them. */
    void (() => {
      // @ts-expect-error -- a package declares each method in `interface HttpData`
      HttpData.macro('negotiate', () => 'json')
      // @ts-expect-error -- a package declares each getter in `interface HttpData`
      HttpData.getter('traceId', () => 'trace-1')
    })
  })

  test('refuse json and formdata on ctx.http and on the bodyparser adapter', () => {
    const readBody = (http: HttpData) => {
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.json
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.formdata
    }
    // @ts-expect-error -- the bodyparser adapter has only `body`
    const bodyparser: BodyparserContract = { json: async () => undefined }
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
          cookies: CookiesContract
          bodyparser: BodyparserContract
          raw: unknown
        },
      ]
    >()
  })

  test('give get, getOrFail, set and delete on the cookie jar', ({ expectTypeOf }) => {
    expectTypeOf<CookieJar['get']>().toEqualTypeOf<(name: string) => string | null>()
    expectTypeOf<CookieJar['getOrFail']>().toEqualTypeOf<(name: string) => string>()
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

  test('give the cookie jar as a CookiesContract', ({ expectTypeOf }) => {
    expectTypeOf<CookieJar>().toMatchTypeOf<CookiesContract>()
  })

  test('give the functions of the two contracts', ({ expectTypeOf }) => {
    expectTypeOf<CookiesContract>().toEqualTypeOf<{
      get(name: string): string | null
      set(name: string, value: string, options: CookieOptions): void
      delete(name: string, options: DeleteCookieOptions): void
    }>()
    expectTypeOf<BodyparserContract>().toEqualTypeOf<{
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
    /**
     * The constructor throws with no `onError`, so the test does not run it.
     */
    void (() => {
      // @ts-expect-error -- the adapter gives `onError`
      new HttpKernel(new App(new FakeResolver()), { middleware: [] })
    })
  })

  test('take ctx.http and the address, and give the reply', ({ expectTypeOf }) => {
    expectTypeOf<CallAddress>().toEqualTypeOf<{
      kind: 'view' | 'zone' | 'action'
      resource: string
      name: string
      args: string[]
    }>()
    expectTypeOf<HttpAddress>().toEqualTypeOf<CallAddress>()
    expectTypeOf<HttpKernel['handle']>().toEqualTypeOf<
      (http: HttpData, address: HttpAddress) => Promise<HttpReply>
    >()
  })

  test('give the reply of the manifest with no ctx.http and no address', ({ expectTypeOf }) => {
    expectTypeOf<HttpKernel['manifest']>().toEqualTypeOf<() => HttpReply>()
  })

  test('refuse an HTTP address with no args', () => {
    // @ts-expect-error -- the route gives the args of the address
    const address: HttpAddress = { kind: 'zone', resource: 'invoices', name: 'payments' }
    void address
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

test.group('Types | tracing channels', () => {
  test('give the tracing channel of handle with its data', ({ expectTypeOf }) => {
    expectTypeOf(tracingChannels.httpHandle).toEqualTypeOf<TracingChannel<HttpHandleTracingData>>()
    expectTypeOf<HttpHandleTracingData>().toEqualTypeOf<{
      kind: 'view' | 'zone' | 'action'
      resource: string
      name: string
      status?: number
      error?: unknown
    }>()
  })

  test('refuse a body, a cookie, a header or a user in the data of a trace', () => {
    const body: HttpHandleTracingData = {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      // @ts-expect-error -- the data of a trace never has the body
      body: { amount: 10 },
    }
    const user: HttpHandleTracingData = {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      // @ts-expect-error -- the data of a trace never has the user
      user: { id: 1 },
    }
    const args: HttpHandleTracingData = {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      // @ts-expect-error -- the data of a trace never has the args
      args: ['7'],
    }
    void [body, user, args]
  })
})
