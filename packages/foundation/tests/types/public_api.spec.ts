/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type {
  ActionResponse,
  ActionSuccessResponse,
  BacklitResponse,
  EmbedNode,
  ErrorResponse,
  Manifest,
  RawStateRecord,
  RawStateValue,
  RedirectResponse,
  RefreshResponse,
  Slot,
  ViewResponse,
  ViewSuccessResponse,
  ZoneAddress,
  ZoneNode,
  ZoneResponse,
  ZoneSuccessResponse,
} from '@usebacklit/protocol'
import type { TracingChannel } from 'node:diagnostics_channel'

import { appManifest } from '../fixtures/manifest.ts'
import { ContextFactory, InMemoryResolver } from '../../src/factories/main.ts'
import {
  App,
  Context,
  EmbedId,
  HandlerExecutor,
  HttpException,
  HttpKernel,
  isStream,
  type NotFoundException,
  type ResponseBuilder,
  responseBuilder,
  StateQueryParser,
  stateQueryParser,
  tracingChannels,
  type UnauthorizedException,
  type ValidationException,
  ZonesReference,
} from '../../src/main.ts'
import type * as FoundationTypes from '../../src/types.ts'
import type {
  AdapterContract,
  AppOptions,
  CookieOptions,
  CookiesContract,
  CreateContextOptions,
  Defect,
  DefectReporter,
  DeleteCookieOptions,
  HandlerAddress,
  HandlerKind,
  HandlerResult,
  HttpData,
  HttpHandleTracingData,
  HttpKernelOptions,
  HttpReply,
  Middleware,
  NextFn,
  ParsedUrlState,
  ResolvedHandler,
  ResolverContract,
  SelfHandledException,
  StateQueryParserOptions,
  User,
} from '../../src/types.ts'

test.group('Types | context', () => {
  test('expose the address, transport data, user, defect reporter, sourceZone and embedData on Context', ({
    expectTypeOf,
  }) => {
    expectTypeOf<Context['kind']>().toEqualTypeOf<'view' | 'zone' | 'action'>()
    expectTypeOf<Context['resource']>().toEqualTypeOf<string>()
    expectTypeOf<Context['name']>().toEqualTypeOf<string>()
    expectTypeOf<Context['args']>().toEqualTypeOf<string[]>()
    expectTypeOf<Context['params']>().toEqualTypeOf<Record<string, string | undefined>>()
    expectTypeOf<Context['isPublic']>().toEqualTypeOf<boolean>()
    expectTypeOf<Context>().toHaveProperty('http').toEqualTypeOf<HttpData | undefined>()
    expectTypeOf<Context>().toHaveProperty('user').toEqualTypeOf<User | undefined>()
    expectTypeOf<Context>().toHaveProperty('onDefect').toEqualTypeOf<DefectReporter | undefined>()
    expectTypeOf<Context>().toHaveProperty('sourceZone').toEqualTypeOf<ZoneAddress | undefined>()
    expectTypeOf<Context>().toHaveProperty('embedData').toEqualTypeOf<unknown>()
    expectTypeOf<Context>().toHaveProperty('embedId').toEqualTypeOf<string | undefined>()
    expectTypeOf<Context['state']>().toEqualTypeOf<RawStateRecord>()
    expectTypeOf<Context['embedStates']>().toEqualTypeOf<Readonly<Record<string, RawStateRecord>>>()
    expectTypeOf<Context['embedIds']>().toEqualTypeOf<Set<string>>()
    expectTypeOf<Context['zonesReference']>().toEqualTypeOf<ZonesReference>()
  })

  test('keep Context.zonesReference and Context.embedIds read-only', () => {
    const ctx = new ContextFactory().create()
    /** Type-check invalid assignment without running it. */
    void (() => {
      // @ts-expect-error -- `zonesReference` is a read-only property
      ctx.zonesReference = new ZonesReference()
      // @ts-expect-error -- `embedIds` is a read-only property
      ctx.embedIds = new Set<string>()
    })
  })

  test('accept CreateContextOptions in the Context constructor', ({ expectTypeOf }) => {
    expectTypeOf<CreateContextOptions>().toEqualTypeOf<{
      kind: HandlerKind
      resource: string
      name: string
      args?: string[]
      isPublic: boolean
      http?: HttpData
      user?: User
      onDefect?: DefectReporter
      sourceZone?: ZoneAddress
      embedId?: string
      state?: RawStateRecord
      embedStates?: Readonly<Record<string, RawStateRecord>>
    }>()
    expectTypeOf<ConstructorParameters<typeof Context>>().toEqualTypeOf<[CreateContextOptions]>()
    expectTypeOf(
      new Context({
        kind: 'view',
        resource: 'invoices',
        name: 'index',
        isPublic: true,
      })
    ).toEqualTypeOf<Context>()
  })

  test('define Context.child from CreateContextOptions with required embedId', ({
    expectTypeOf,
  }) => {
    expectTypeOf<Context['child']>().toEqualTypeOf<
      (
        values: Pick<CreateContextOptions, 'kind' | 'resource' | 'name' | 'args' | 'isPublic'> &
          Required<Pick<CreateContextOptions, 'embedId'>>
      ) => Context
    >()
  })

  test('require embedId in Context.child', () => {
    const ctx = new ContextFactory().create()
    /** Type-check invalid child calls without running them. */
    void (() => {
      // @ts-expect-error -- `child` requires `embedId`
      ctx.child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
      })
      ctx.child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
        // @ts-expect-error -- `embedId` must be a string
        embedId: undefined,
      })
    })
  })

  test('reject embedData, sourceZone and transport options in Context.child', () => {
    const ctx = new ContextFactory().create()
    /** Type-check invalid child calls without running them. */
    void (() => {
      ctx.child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
        embedId: 'totals',
        // @ts-expect-error -- `child` does not accept `embedData`
        embedData: { total: 10 },
      })
      ctx.child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
        embedId: 'totals',
        // @ts-expect-error -- `child` does not accept `sourceZone`
        sourceZone: { resource: 'invoices', zone: 'totals' },
      })
      ctx.child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
        embedId: 'totals',
        // @ts-expect-error -- `child` does not accept `user`
        user: { id: 1 },
      })
    })
  })

  test('keep Context structurally assignable from narrowed handler contexts', ({
    expectTypeOf,
  }) => {
    type NarrowedContext = Omit<Context, 'args' | 'params'> & {
      args: [string]
      params: { readonly id: string }
    }
    expectTypeOf<NarrowedContext>().toExtend<Context>()
  })

  test('re-export ZoneAddress, ZoneNode, EmbedNode, RawStateValue and RawStateRecord from the types subpath', ({
    expectTypeOf,
  }) => {
    expectTypeOf<FoundationTypes.ZoneAddress>().toEqualTypeOf<ZoneAddress>()
    expectTypeOf<FoundationTypes.ZoneNode>().toEqualTypeOf<ZoneNode>()
    expectTypeOf<FoundationTypes.EmbedNode>().toEqualTypeOf<EmbedNode>()
    expectTypeOf<FoundationTypes.RawStateValue>().toEqualTypeOf<RawStateValue>()
    expectTypeOf<FoundationTypes.RawStateRecord>().toEqualTypeOf<RawStateRecord>()
  })

  test('define Defect, DefectReporter and Context.reportDefect', ({ expectTypeOf }) => {
    expectTypeOf<Defect>().toEqualTypeOf<{ message: string }>()
    expectTypeOf<DefectReporter>().toEqualTypeOf<(defect: Defect, ctx: Context) => void>()
    expectTypeOf<Context['reportDefect']>().toEqualTypeOf<(message: string) => void>()
  })

  test('reject non-string messages passed to Context.reportDefect', () => {
    const ctx = new ContextFactory().create()
    /** Type-check the call without running it. */
    void (() => {
      // @ts-expect-error -- `reportDefect` requires a string message
      ctx.reportDefect({ message: 'Unknown tone' })
    })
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

  test('re-export BacklitResponse from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<FoundationTypes.BacklitResponse>().toEqualTypeOf<BacklitResponse>()
    expectTypeOf<Middleware>().returns.toEqualTypeOf<
      Promise<FoundationTypes.BacklitResponse | AsyncIterable<FoundationTypes.BacklitResponse>>
    >()
  })

  test('re-export protocol response variants from the types subpath', ({ expectTypeOf }) => {
    expectTypeOf<FoundationTypes.ErrorResponse>().toEqualTypeOf<ErrorResponse>()
    expectTypeOf<FoundationTypes.ViewResponse>().toEqualTypeOf<ViewResponse>()
    expectTypeOf<FoundationTypes.ZoneResponse>().toEqualTypeOf<ZoneResponse>()
    expectTypeOf<FoundationTypes.ActionResponse>().toEqualTypeOf<ActionResponse>()
  })

  test('narrow a handler result with isStream', ({ expectTypeOf }) => {
    const result = {} as HandlerResult
    if (isStream(result)) {
      expectTypeOf(result).toEqualTypeOf<AsyncIterable<BacklitResponse>>()
    } else {
      expectTypeOf(result).toEqualTypeOf<BacklitResponse>()
    }
  })
})

test.group('Types | App', () => {
  test('require isPublic and execute and allow optional params on each resolved handler', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ResolvedHandler['isPublic']>().toEqualTypeOf<boolean>()
    expectTypeOf<ResolvedHandler['params']>().toEqualTypeOf<readonly string[] | undefined>()
    expectTypeOf<ResolvedHandler['execute']>().toEqualTypeOf<
      (ctx: Context, input?: unknown) => Promise<HandlerResult> | HandlerResult
    >()
  })

  test('reject handlers that use public instead of isPublic', () => {
    const handler: ResolvedHandler = {
      // @ts-expect-error -- the required property is `isPublic`
      public: true,
      execute: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }),
    }
    void handler
  })

  test('require kind, resource, name and args on HandlerAddress', ({ expectTypeOf }) => {
    expectTypeOf<HandlerKind>().toEqualTypeOf<'view' | 'zone' | 'action'>()
    expectTypeOf<HandlerAddress>().toEqualTypeOf<{
      kind: HandlerKind
      resource: string
      name: string
      args: string[]
    }>()
  })

  test('resolve each address to a resolved handler or null', ({ expectTypeOf }) => {
    expectTypeOf<ResolverContract['resolve']>().toEqualTypeOf<
      (address: HandlerAddress) => Promise<ResolvedHandler | null>
    >()
    const resolver: ResolverContract = {
      resolve: async () => null,
    }
    void resolver
  })

  test('require a resolve method on the resolver', () => {
    // @ts-expect-error -- the resolver must implement `resolve`
    const resolver: ResolverContract = {}
    void resolver
  })

  test('reject resolvers that return undefined for unknown addresses', () => {
    const resolver: ResolverContract = {
      // @ts-expect-error -- unknown addresses must resolve to `null`
      resolve: async () => undefined,
    }
    void resolver
  })

  test('resolve addresses to HandlerExecutor or null on App', ({ expectTypeOf }) => {
    const app = new App(new InMemoryResolver())
    expectTypeOf(app.resolve).parameters.toEqualTypeOf<[HandlerAddress]>()
    expectTypeOf(app.resolve).returns.toEqualTypeOf<Promise<HandlerExecutor | null>>()
  })

  test('accept a resolver, optional manifest and optional defect reporter in the App constructor', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<
      [ResolverContract, (AppOptions | undefined)?]
    >()
    expectTypeOf<AppOptions>().toEqualTypeOf<{
      manifest?: Manifest
      onDefect?: DefectReporter
    }>()
    expectTypeOf(
      new App(new InMemoryResolver(), {
        manifest: appManifest,
        onDefect: (_defect, _ctx) => {},
      })
    ).toEqualTypeOf<App>()
  })

  test('return Manifest or null from getManifest', ({ expectTypeOf }) => {
    expectTypeOf<App['getManifest']>().toEqualTypeOf<() => Manifest | null>()
  })

  test('return DefectReporter or undefined from getDefectReporter', ({ expectTypeOf }) => {
    expectTypeOf<App['getDefectReporter']>().toEqualTypeOf<() => DefectReporter | undefined>()
  })

  test('reject an invalid onDefect callback in AppOptions', () => {
    /**
     * Check the option type without constructing the app.
     */
    void (() => {
      // @ts-expect-error -- `onDefect` receives `(defect: Defect, ctx: Context)`
      new App(new InMemoryResolver(), { onDefect: (message: string) => message })
    })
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

  test('require args on every address passed to App.resolve', () => {
    const app = new App(new InMemoryResolver())
    /**
     * Type-check these calls without running them.
     */
    void (() => {
      // @ts-expect-error -- the address requires `args`
      void app.resolve({ kind: 'view', resource: 'invoices', name: 'index' })
      // @ts-expect-error -- `kind` must be `view`, `zone` or `action`
      void app.resolve({ kind: 'page', resource: 'invoices', name: 'index', args: [] })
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
})

test.group('Types | HandlerExecutor', () => {
  test('expose constructor, context creation and execution methods on HandlerExecutor', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ConstructorParameters<typeof HandlerExecutor>>().toEqualTypeOf<
      [HandlerAddress, ResolvedHandler]
    >()
    expectTypeOf<HandlerExecutor>().toExtend<ResolvedHandler>()
    expectTypeOf<HandlerExecutor['isPublic']>().toEqualTypeOf<boolean>()
    expectTypeOf<HandlerExecutor['params']>().toEqualTypeOf<readonly string[] | undefined>()
    expectTypeOf<HandlerExecutor['createContext']>().toEqualTypeOf<
      (
        options?: Pick<
          CreateContextOptions,
          'http' | 'user' | 'onDefect' | 'sourceZone' | 'embedId' | 'state' | 'embedStates'
        >
      ) => Context
    >()
    expectTypeOf<HandlerExecutor['execute']>().toEqualTypeOf<
      (ctx: Context, input?: unknown) => Promise<HandlerResult>
    >()
  })

  test('reject invalid options passed to HandlerExecutor.createContext', () => {
    const executor = new HandlerExecutor(
      { kind: 'zone', resource: 'invoices', name: 'totals', args: [] },
      { isPublic: true, execute: async () => ({ backlit: '0.0.0', type: 'success', status: 200 }) }
    )
    /** Type-check invalid option keys without running them. */
    void (() => {
      executor.createContext({
        // @ts-expect-error -- `createContext` does not accept `embedData`
        embedData: { total: 10 },
      })
      executor.createContext({
        // @ts-expect-error -- `createContext` derives address fields from the executor
        resource: 'invoices',
      })
    })
  })
})

test.group('Types | ZonesReference', () => {
  test('expose tracking, cycle verification, inspection and cloning methods on ZonesReference', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ConstructorParameters<typeof ZonesReference>>().toEqualTypeOf<[]>()
    expectTypeOf<ZonesReference['has']>().toEqualTypeOf<
      (resource: string, zone: string) => boolean
    >()
    expectTypeOf<ZonesReference['assertNotCircular']>().toEqualTypeOf<
      (resource: string, zone: string) => void
    >()
    expectTypeOf<ZonesReference['track']>().toEqualTypeOf<
      (resource: string, zone: string) => void
    >()
    expectTypeOf<ZonesReference['toArray']>().toEqualTypeOf<() => readonly string[]>()
    expectTypeOf<ZonesReference['clone']>().toEqualTypeOf<() => ZonesReference>()
  })

  test('reject missing zone names and array mutations on ZonesReference', () => {
    const reference = new ZonesReference()
    /** Type-check invalid calls without running them. */
    void (() => {
      // @ts-expect-error -- `track` requires both resource and zone names
      reference.track('invoices')
      // @ts-expect-error -- `assertNotCircular` requires both resource and zone names
      reference.assertNotCircular('invoices')
      // @ts-expect-error -- `has` requires both resource and zone names
      reference.has('invoices')
      // @ts-expect-error -- `toArray` returns a read-only array
      reference.toArray().push('invoices.totals')
    })
  })
})

test.group('Types | ctx.http', () => {
  test('expose request data, cookies and body() on ctx.http', ({ expectTypeOf }) => {
    expectTypeOf<HttpData['method']>().toEqualTypeOf<string>()
    expectTypeOf<HttpData['url']>().toEqualTypeOf<URL>()
    expectTypeOf<HttpData['headers']>().toEqualTypeOf<Headers>()
    expectTypeOf<HttpData['ip']>().toEqualTypeOf<string | undefined>()
    expectTypeOf<HttpData['cookies']>().toEqualTypeOf<CookiesContract>()
    expectTypeOf<HttpData['body']>().toEqualTypeOf<() => Promise<unknown>>()
    expectTypeOf<HttpData['raw']>().toEqualTypeOf<unknown>()
  })

  test('require body() as the only method for reading the request body', () => {
    const checkUnsupportedBodyReaders = (http: HttpData) => {
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.json
      // @ts-expect-error -- `ctx.http` reads the body only with `body()`
      void http.formdata
    }
    void checkUnsupportedBodyReaders
  })

  test('define the shape of HttpData', ({ expectTypeOf }) => {
    expectTypeOf<HttpData>().toEqualTypeOf<{
      method: string
      url: URL
      headers: Headers
      ip: string | undefined
      cookies: CookiesContract
      body: () => Promise<unknown>
      raw: unknown
    }>()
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

  test('define the methods required by the cookie adapter', ({ expectTypeOf }) => {
    expectTypeOf<CookiesContract>().toEqualTypeOf<{
      get(name: string): string | null
      set(name: string, value: string, options?: CookieOptions): void
      delete(name: string, options?: DeleteCookieOptions): void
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
    expectTypeOf<HttpKernel['handle']>().toEqualTypeOf<
      (http: HttpData, address: HandlerAddress) => Promise<HttpReply>
    >()
  })

  test('return an HttpReply from manifest without request data or an address', ({
    expectTypeOf,
  }) => {
    expectTypeOf<HttpKernel['manifest']>().toEqualTypeOf<() => HttpReply>()
  })

  test('require args on handler addresses', () => {
    // @ts-expect-error -- handler addresses require `args`
    const address: HandlerAddress = { kind: 'zone', resource: 'invoices', name: 'payments' }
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

test.group('Types | ResponseBuilder and errors', () => {
  test('expose response builder methods and singleton', ({ expectTypeOf }) => {
    expectTypeOf(responseBuilder).toEqualTypeOf<ResponseBuilder>()
    expectTypeOf<ResponseBuilder['viewSuccess']>().toEqualTypeOf<
      (content: Slot) => ViewSuccessResponse
    >()
    expectTypeOf<ResponseBuilder['zoneSuccess']>().toEqualTypeOf<
      (node: ZoneNode) => ZoneSuccessResponse
    >()
    expectTypeOf<ResponseBuilder['actionSuccess']>().toEqualTypeOf<() => ActionSuccessResponse>()
    expectTypeOf<ResponseBuilder['redirectToView']>().toEqualTypeOf<
      (resource: string, view: string, args?: readonly string[]) => RedirectResponse
    >()
    expectTypeOf<ResponseBuilder['redirectToUrl']>().toEqualTypeOf<
      (url: string) => RedirectResponse
    >()
    expectTypeOf<ResponseBuilder['refresh']>().toEqualTypeOf<() => RefreshResponse>()
    expectTypeOf<ResponseBuilder['refreshCurrentZone']>().toEqualTypeOf<() => RefreshResponse>()
    expectTypeOf<ResponseBuilder['refreshZones']>().toEqualTypeOf<
      (zones: readonly ZoneAddress[]) => RefreshResponse
    >()
    expectTypeOf<ResponseBuilder['notFound']>().toEqualTypeOf<(message?: string) => ErrorResponse>()
    expectTypeOf<ResponseBuilder['error']>().toEqualTypeOf<
      (message: string, status?: number) => ErrorResponse
    >()
    expectTypeOf<ResponseBuilder['validationError']>().toEqualTypeOf<
      (fields: Record<string, string[]>, message?: string) => ErrorResponse
    >()
  })

  test('expose self-handled exception classes and guard', ({ expectTypeOf }) => {
    expectTypeOf<HttpException>().toExtend<SelfHandledException>()
    expectTypeOf<UnauthorizedException>().toExtend<HttpException>()
    expectTypeOf<NotFoundException>().toExtend<HttpException>()
    expectTypeOf<ValidationException>().toExtend<HttpException>()
    expectTypeOf<ValidationException['fields']>().toEqualTypeOf<Record<string, string[]>>()
    const value: unknown = null
    if (HttpException.isSelfHandled(value)) {
      expectTypeOf(value).toEqualTypeOf<SelfHandledException>()
    }
  })
})

test.group('Types | EmbedId', () => {
  test('expose validation, derivation, comparison and serialization methods on EmbedId', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ConstructorParameters<typeof EmbedId>>().toEqualTypeOf<[string]>()
    expectTypeOf(EmbedId.isValid).toEqualTypeOf<(value: string) => boolean>()
    expectTypeOf(EmbedId.fromAddress).toEqualTypeOf<(address: ZoneAddress) => EmbedId>()
    expectTypeOf<EmbedId['childFromAddress']>().toEqualTypeOf<(address: ZoneAddress) => EmbedId>()
    expectTypeOf<EmbedId['childFromKey']>().toEqualTypeOf<(key: string) => EmbedId>()
    expectTypeOf<EmbedId['equals']>().toEqualTypeOf<(other: EmbedId | string) => boolean>()
    expectTypeOf<EmbedId['toString']>().toEqualTypeOf<() => string>()
    expectTypeOf<EmbedId['toJSON']>().toEqualTypeOf<() => string>()
  })

  test('reject invalid argument types passed to EmbedId', () => {
    const parent = new EmbedId('summary')
    /** Type-check invalid calls without running them. */
    void (() => {
      // @ts-expect-error -- `EmbedId` requires a string value
      new EmbedId(42)
      // @ts-expect-error -- `fromAddress` requires a `ZoneAddress` with `zone`
      EmbedId.fromAddress({ resource: 'invoices' })
      // @ts-expect-error -- `childFromAddress` requires a `ZoneAddress` with `zone`
      parent.childFromAddress({ resource: 'invoices' })
      // @ts-expect-error -- `childFromKey` requires a string key
      parent.childFromKey(42)
      // @ts-expect-error -- `equals` accepts an `EmbedId` or `string`
      parent.equals(42)
    })
  })
})

test.group('Types | StateQueryParser', () => {
  test('expose constructor, parse method, shared singleton and option/result types', ({
    expectTypeOf,
  }) => {
    expectTypeOf<StateQueryParserOptions>().toEqualTypeOf<{ maxDepth?: number }>()
    expectTypeOf<ParsedUrlState>().toEqualTypeOf<{
      viewState: RawStateRecord
      embedStates: Record<string, RawStateRecord>
    }>()
    expectTypeOf<ConstructorParameters<typeof StateQueryParser>>().toEqualTypeOf<
      [(StateQueryParserOptions | undefined)?]
    >()
    expectTypeOf(stateQueryParser).toEqualTypeOf<StateQueryParser>()
    expectTypeOf<StateQueryParser['parse']>().toEqualTypeOf<(query: string) => ParsedUrlState>()
  })

  test('reject invalid argument types passed to StateQueryParser', () => {
    /** Type-check invalid calls without running them. */
    void (() => {
      // @ts-expect-error -- `maxDepth` must be a number
      new StateQueryParser({ maxDepth: '8' })
      // @ts-expect-error -- `parse` requires a string query
      stateQueryParser.parse(42)
    })
  })
})
