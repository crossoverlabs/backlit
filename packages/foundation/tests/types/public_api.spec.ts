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

import { appManifest } from '../fixtures/manifest.ts'
import { ContextFactory, InMemoryResolver } from '../../src/factories/main.ts'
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
  HandlerResult,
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
  ResolverContract,
  StdioData,
  User,
  ViewAddress,
  ZoneAddress,
} from '../../src/types.ts'

test.group('Types | context', () => {
  test('expose the address, protocol, transport data and user on Context', ({ expectTypeOf }) => {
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

  test('accept the call address, protocol and optional transport data in the Context constructor', ({
    expectTypeOf,
  }) => {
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

  test('include properties added through Context declaration merging', ({ expectTypeOf }) => {
    expectTypeOf<Context>().toHaveProperty('tenant').toEqualTypeOf<string | undefined>()
  })

  test('use the declared types for Context macros and getters', ({ expectTypeOf }) => {
    expectTypeOf<Context['can']>().toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf<Context['locale']>().toEqualTypeOf<string>()
    expectTypeOf(Context.macro<typeof Context, 'can'>)
      .parameter(1)
      .toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf(Context.getter<typeof Context, 'locale'>)
      .parameter(1)
      .toEqualTypeOf<() => string>()
  })

  test('reject undeclared Context methods and getters', () => {
    const ctx = new ContextFactory().create()
    /** Type-check these calls without running them. */
    void (() => {
      // @ts-expect-error -- a package declares each method in `interface Context`
      Context.macro('impersonate', () => true)
      // @ts-expect-error -- a package declares each getter in `interface Context`
      Context.getter('tenantName', () => 'acme')
      // @ts-expect-error -- Context does not declare `impersonate`
      ctx.impersonate()
    })
  })

  test('reject macros and getters that return the wrong type', () => {
    void (() => {
      // @ts-expect-error -- `can` must return a boolean
      Context.macro('can', (ability: string) => ability)
      // @ts-expect-error -- `locale` is a string
      Context.getter('locale', () => 1)
    })
  })

  test('include fields added through User declaration merging', ({ expectTypeOf }) => {
    expectTypeOf<User>().toEqualTypeOf<{ id: number }>()
  })

  test('include custom protocol names declared in Protocols', ({ expectTypeOf }) => {
    expectTypeOf<Protocol>().toEqualTypeOf<'backlit' | 'mcp'>()
  })
})

test.group('Types | middleware', () => {
  test('accept ctx and next in middleware and resolve to a response or stream', ({
    expectTypeOf,
  }) => {
    expectTypeOf<HandlerResult>().toEqualTypeOf<BacklitResponse | AsyncIterable<BacklitResponse>>()
    expectTypeOf<NextFn>().toEqualTypeOf<() => Promise<HandlerResult>>()
    expectTypeOf<Middleware>().toEqualTypeOf<
      (ctx: Context, next: NextFn) => Promise<HandlerResult>
    >()
  })

  test('require an error handler that receives the error and context and returns Promise<HandlerResult>', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ErrorHandler>().toEqualTypeOf<
      (error: unknown, ctx: Context) => Promise<HandlerResult>
    >()
    expectTypeOf<ConstructorParameters<typeof MiddlewareRunner>>().toEqualTypeOf<
      [Middleware[], ErrorHandler]
    >()
  })

  test('reject middleware with an invalid return type', () => {
    /** Type-check the invalid constructor call without executing it. */
    void (() => {
      // @ts-expect-error -- middleware must return a Backlit response or a stream of responses
      new MiddlewareRunner([async () => 'done'], async (error) => {
        throw error
      })
    })
  })

  test('require an error handler when constructing MiddlewareRunner', () => {
    /**
     * Type-check the invalid constructor call without executing it.
     */
    void (() => {
      // @ts-expect-error -- the runner requires an error handler
      new MiddlewareRunner([])
    })
  })

  test('return Promise<HandlerResult> from MiddlewareRunner.run', ({ expectTypeOf }) => {
    expectTypeOf<MiddlewareRunner['run']>().returns.toEqualTypeOf<Promise<HandlerResult>>()
  })

  test('re-export BacklitResponse from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<FoundationTypes.BacklitResponse>().toEqualTypeOf<BacklitResponse>()
    expectTypeOf<Middleware>().returns.toEqualTypeOf<
      Promise<FoundationTypes.BacklitResponse | AsyncIterable<FoundationTypes.BacklitResponse>>
    >()
  })

  test('exclude ErrorResponse from the types subpath', ({ expectTypeOf }) => {
    // @ts-expect-error -- the types subpath exports BacklitResponse without its individual variants
    expectTypeOf<FoundationTypes.ErrorResponse>().toBeObject()
  })

  test('narrow a call result with isStream', ({ expectTypeOf }) => {
    const result = {} as HandlerResult
    if (isStream(result)) {
      expectTypeOf(result).toEqualTypeOf<AsyncIterable<BacklitResponse>>()
    } else {
      expectTypeOf(result).toEqualTypeOf<BacklitResponse>()
    }
  })
})

test.group('Types | App', () => {
  test('require isPublic, params and call on each handler', ({ expectTypeOf }) => {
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

  test('infer ctx.params and ctx.args from the declared handler parameters', ({ expectTypeOf }) => {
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

  test('map parameter names to readonly properties and argument positions to tuple elements', ({
    expectTypeOf,
  }) => {
    expectTypeOf<GetParamValuesFor<['id', 'line']>>().toEqualTypeOf<{
      readonly id: string
      readonly line: string
    }>()
    expectTypeOf<GetArgValuesFor<readonly ['id', 'line']>>().toEqualTypeOf<[string, string]>()
    expectTypeOf<GetParamValuesFor<[]>>().toEqualTypeOf<{}>()
    expectTypeOf<GetArgValuesFor<[]>>().toEqualTypeOf<[]>()
  })

  test('allow undefined for parameter lookups when names are unknown at compile time', ({
    expectTypeOf,
  }) => {
    expectTypeOf<GetParamValuesFor<readonly string[]>>().toEqualTypeOf<
      Record<string, string | undefined>
    >()
    expectTypeOf<GetArgValuesFor<readonly string[]>>().toEqualTypeOf<string[]>()
    expectTypeOf<HandlerContext['params']>().toEqualTypeOf<Record<string, string | undefined>>()
    expectTypeOf<HandlerContext['args']>().toEqualTypeOf<string[]>()
  })

  test('reject undeclared parameter names and argument indexes', () => {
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

  test('reject parameter and argument access on a parameterless handler', () => {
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

  test('reject parameter names that differ from the declared handler type', () => {
    const handler: Handler<['id']> = {
      isPublic: true,
      // @ts-expect-error -- the handler declares `id`, not `slug`
      params: ['slug'],
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('prevent handlers from assigning to ctx.params properties', () => {
    const handler: Handler<['id']> = {
      isPublic: true,
      params: ['id'],
      call: async (ctx) => {
        // @ts-expect-error -- handler parameters are read-only
        ctx.params.id = '8'
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    void handler
  })

  test('accept HandlerContext wherever Context is expected', ({ expectTypeOf }) => {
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

  test('allow a resolver to return a handler with named parameters', () => {
    const showInvoice: Handler<['id']> = {
      isPublic: true,
      params: ['id'],
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    const resolver: ResolverContract = {
      view: async () => showInvoice,
      zone: async () => null,
      action: async () => null,
    }
    void resolver
  })

  test('reject handlers that use public instead of isPublic', () => {
    const handler: Handler = {
      // @ts-expect-error -- the required property is `isPublic`
      public: true,
      params: [],
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('require handlers to declare params', () => {
    // @ts-expect-error -- handlers must declare their parameter names
    const handler: Handler = {
      isPublic: true,
      call: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('require args on view, zone and action addresses', ({ expectTypeOf }) => {
    expectTypeOf<ViewAddress>().toEqualTypeOf<{ resource: string; view: string; args: string[] }>()
    expectTypeOf<ZoneAddress>().toEqualTypeOf<{ resource: string; zone: string; args: string[] }>()
    expectTypeOf<ActionAddress>().toEqualTypeOf<{
      resource: string
      action: string
      args: string[]
    }>()
  })

  test('resolve each address to a handler or null', ({ expectTypeOf }) => {
    expectTypeOf<ResolverContract['view']>().toEqualTypeOf<
      (address: ViewAddress) => Promise<Handler | null>
    >()
    expectTypeOf<ResolverContract['zone']>().toEqualTypeOf<
      (address: ZoneAddress) => Promise<Handler | null>
    >()
    expectTypeOf<ResolverContract['action']>().toEqualTypeOf<
      (address: ActionAddress) => Promise<Handler | null>
    >()
    const resolver: ResolverContract = {
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    }
    void resolver
  })

  test('require a zone method on the resolver', () => {
    // @ts-expect-error -- the resolver must implement `zone`
    const resolver: ResolverContract = { view: async () => null, action: async () => null }
    void resolver
  })

  test('reject resolvers that return undefined for unknown addresses', () => {
    const resolver: ResolverContract = {
      // @ts-expect-error -- unknown addresses must resolve to `null`
      view: async () => undefined,
      // @ts-expect-error -- unknown addresses must resolve to `null`
      zone: async () => undefined,
      // @ts-expect-error -- unknown addresses must resolve to `null`
      action: async () => undefined,
    }
    void resolver
  })

  test('expose isFound and isPublic on Resolution', ({ expectTypeOf }) => {
    expectTypeOf<Resolution>().toEqualTypeOf<{ isFound: boolean; isPublic: boolean }>()
  })

  test('resolve addresses to Resolution and handler calls to HandlerResult', ({ expectTypeOf }) => {
    const app = new App(new InMemoryResolver())
    /** Type-check async resolve calls without leaving floating promises. */
    void (() => {
      expectTypeOf(
        app.resolve('view', { resource: 'invoices', view: 'index', args: [] })
      ).toEqualTypeOf<Promise<Resolution>>()
      expectTypeOf(
        app.resolve('zone', { resource: 'invoices', zone: 'payments', args: ['7'] })
      ).toEqualTypeOf<Promise<Resolution>>()
    })
    expectTypeOf(app.renderView).parameters.toEqualTypeOf<[Context, ViewAddress]>()
    expectTypeOf(app.renderView).returns.toEqualTypeOf<Promise<HandlerResult>>()
    expectTypeOf(app.renderZone).parameters.toEqualTypeOf<[Context, ZoneAddress]>()
    expectTypeOf(app.renderZone).returns.toEqualTypeOf<Promise<HandlerResult>>()
    expectTypeOf(app.invokeAction).parameters.toEqualTypeOf<[Context, ActionAddress, unknown]>()
    expectTypeOf(app.invokeAction).returns.toEqualTypeOf<Promise<HandlerResult>>()
  })

  test('accept a resolver and an optional manifest in the App constructor', ({ expectTypeOf }) => {
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<
      [ResolverContract, (AppOptions | undefined)?]
    >()
    expectTypeOf<AppOptions>().toEqualTypeOf<{ manifest?: Manifest }>()
    expectTypeOf(new App(new InMemoryResolver(), { manifest: appManifest })).toEqualTypeOf<App>()
  })

  test('return Manifest or null from getManifest', ({ expectTypeOf }) => {
    expectTypeOf<App['getManifest']>().toEqualTypeOf<() => Manifest | null>()
  })

  test('reject a manifest with only a title', () => {
    /**
     * Check the manifest type without constructing the app.
     */
    void (() => {
      // @ts-expect-error -- the manifest is missing `home` and `navigation`
      new App(new InMemoryResolver(), { manifest: { title: 'Acme' } })
    })
  })

  test('require args on every address passed to App', () => {
    const app = new App(new InMemoryResolver())
    const ctx = new ContextFactory().create()
    /**
     * Type-check these calls without running them.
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

  test('App.mount accepts an adapter and AdapterContract.attach accepts an App', ({
    expectTypeOf,
  }) => {
    expectTypeOf<AdapterContract>().toEqualTypeOf<{ attach(app: App): void }>()
    expectTypeOf<App['mount']>().toEqualTypeOf<(adapter: AdapterContract) => void>()
  })

  test('require adapters to implement attach', () => {
    const app = new App(new InMemoryResolver())
    /**
     * Type-check the call without running it.
     */
    void (() => {
      // @ts-expect-error -- adapters must implement `attach(app)`
      app.mount({})
    })
  })

  test('reject addresses that do not match the requested kind', () => {
    const app = new App(new InMemoryResolver())
    /** Type-check these invalid calls without running them. */
    void (() => {
      // @ts-expect-error -- a view address has `view`, not `action`
      void app.resolve('view', { resource: 'invoices', action: 'delete', args: [] })
      // @ts-expect-error -- an action address has `action`, not `view`
      void app.resolve('action', { resource: 'invoices', view: 'index', args: [] })
      // @ts-expect-error -- a zone address has `zone`, not `view`
      void app.resolve('zone', { resource: 'invoices', view: 'index', args: [] })
    })
  })

  test('require an input argument when calling invokeAction', () => {
    const app = new App(new InMemoryResolver())
    /** Type-check this invalid call without running it. */
    void (() => {
      // @ts-expect-error -- `invokeAction` takes the input as its third argument
      void app.invokeAction(new ContextFactory().create(), {
        resource: 'invoices',
        action: 'delete',
        args: [],
      })
    })
  })
})

test.group('Types | ctx.http', () => {
  test('expose request data, cookies and body() on ctx.http', ({ expectTypeOf }) => {
    expectTypeOf<HttpData['method']>().toEqualTypeOf<string>()
    expectTypeOf<HttpData['url']>().toEqualTypeOf<URL>()
    expectTypeOf<HttpData['headers']>().toEqualTypeOf<Headers>()
    expectTypeOf<HttpData['ip']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<HttpData['cookies']>().toEqualTypeOf<CookieJar>()
    expectTypeOf<HttpData['body']>().toEqualTypeOf<() => Promise<unknown>>()
    expectTypeOf<HttpData['raw']>().toEqualTypeOf<unknown>()
  })

  test('use the declared types for HttpData macros and getters', ({ expectTypeOf }) => {
    expectTypeOf<HttpData['accepts']>().toEqualTypeOf<(type: string) => boolean>()
    expectTypeOf<HttpData['requestId']>().toEqualTypeOf<string>()
    expectTypeOf<NonNullable<Context['http']>['accepts']>().toEqualTypeOf<
      (type: string) => boolean
    >()
    expectTypeOf<NonNullable<Context['http']>['requestId']>().toEqualTypeOf<string>()
  })

  test('reject undeclared HttpData methods and getters', () => {
    const checkUndeclaredHttpMethod = (http: HttpData) => {
      // @ts-expect-error -- HttpData does not declare `negotiate`
      http.negotiate()
    }
    void checkUndeclaredHttpMethod
    /** Type-check these calls without running them. */
    void (() => {
      // @ts-expect-error -- a package declares each method in `interface HttpData`
      HttpData.macro('negotiate', () => 'json')
      // @ts-expect-error -- a package declares each getter in `interface HttpData`
      HttpData.getter('traceId', () => 'trace-1')
    })
  })

  test('require body() as the only method for reading the request body', () => {
    const checkUnsupportedBodyReaders = (http: HttpData) => {
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.json
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.formdata
    }
    // @ts-expect-error -- the body parser must implement `body()`
    const bodyparser: BodyparserContract = { json: async () => undefined }
    void checkUnsupportedBodyReaders
    void bodyparser
  })

  test('accept request data and both adapters in the HttpData constructor', ({ expectTypeOf }) => {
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

  test('expose get, getOrFail, set and delete on CookieJar', ({ expectTypeOf }) => {
    expectTypeOf<CookieJar['get']>().toEqualTypeOf<(name: string) => string | null>()
    expectTypeOf<CookieJar['getOrFail']>().toEqualTypeOf<(name: string) => string>()
    expectTypeOf<CookieJar['set']>().toEqualTypeOf<
      (name: string, value: string, options?: CookieOptions) => void
    >()
    expectTypeOf<CookieJar['delete']>().toEqualTypeOf<
      (name: string, options?: DeleteCookieOptions) => void
    >()
  })

  test('make all cookie options optional', ({ expectTypeOf }) => {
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

  test('reject unknown cookie options and invalid sameSite values', () => {
    // @ts-expect-error -- `priority` is not a supported cookie option
    const unknownOption: CookieOptions = { priority: 'high' }
    // @ts-expect-error -- `sameSite` is `strict`, `lax` or `none`
    const unknownSameSite: CookieOptions = { sameSite: 'always' }
    void unknownOption
    void unknownSameSite
  })

  test('accept CookieJar wherever CookiesContract is expected', ({ expectTypeOf }) => {
    expectTypeOf<CookieJar>().toMatchTypeOf<CookiesContract>()
  })

  test('define the methods required by the cookie and body parser adapters', ({ expectTypeOf }) => {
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
  test('accept the app, middleware and onError in the HttpKernel constructor', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ConstructorParameters<typeof HttpKernel>>().toEqualTypeOf<
      [App, HttpKernelOptions]
    >()
    expectTypeOf<HttpKernelOptions>().toEqualTypeOf<{
      middleware?: Middleware[]
      onError: (error: unknown, ctx: Context) => void | Promise<void>
    }>()
  })

  test('require onError when constructing HttpKernel', () => {
    /**
     * Type-check the invalid constructor call without executing it.
     */
    void (() => {
      // @ts-expect-error -- the adapter must supply `onError`
      new HttpKernel(new App(new InMemoryResolver()), { middleware: [] })
    })
  })

  test('return Promise<HttpReply> from handle for an HTTP request and address', ({
    expectTypeOf,
  }) => {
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

  test('return an HttpReply from manifest without request data or an address', ({
    expectTypeOf,
  }) => {
    expectTypeOf<HttpKernel['manifest']>().toEqualTypeOf<() => HttpReply>()
  })

  test('require args on HTTP addresses', () => {
    // @ts-expect-error -- HTTP addresses require `args`
    const address: HttpAddress = { kind: 'zone', resource: 'invoices', name: 'payments' }
    void address
  })

  test('narrow the reply body to a string or an event stream by content type', ({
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
  test('type the httpHandle tracing channel with HttpHandleTracingData', ({ expectTypeOf }) => {
    expectTypeOf(tracingChannels.httpHandle).toEqualTypeOf<TracingChannel<HttpHandleTracingData>>()
    expectTypeOf<HttpHandleTracingData>().toEqualTypeOf<{
      kind: 'view' | 'zone' | 'action'
      resource: string
      name: string
      status?: number
      error?: unknown
    }>()
  })

  test('exclude request bodies, users and route arguments from trace data', () => {
    const body: HttpHandleTracingData = {
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      // @ts-expect-error -- trace data excludes request bodies
      body: { amount: 10 },
    }
    const user: HttpHandleTracingData = {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      // @ts-expect-error -- trace data excludes users
      user: { id: 1 },
    }
    const args: HttpHandleTracingData = {
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      // @ts-expect-error -- trace data excludes route arguments
      args: ['7'],
    }
    void [body, user, args]
  })
})
