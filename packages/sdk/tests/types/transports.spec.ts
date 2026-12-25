/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BacklitResponse as ProtocolBacklitResponse } from '@usebacklit/protocol'

import {
  App,
  Context,
  errors,
  HandlerExecutor,
  type HttpData,
  type HttpException,
  isStream,
  type NotFoundException,
  type ResponseBuilder,
  responseBuilder,
  type UnauthorizedException,
  type ValidationException,
  ZonesReference,
} from '../../src/main.ts'
import type {
  ActionResponse,
  ActionSuccessResponse,
  BacklitResponse,
  CreateContextOptions,
  Defect,
  DefectReporter,
  HandlerAddress,
  HandlerResult,
  Manifest,
  Middleware,
  Next,
  RawStateRecord,
  ResolvedHandler,
  ResolverContract,
  SelfHandledException,
  User,
  ViewResponse,
  ZoneResponse,
  ZoneSuccessResponse,
} from '../../src/types/main.ts'

test.group('Types | macros on the context', () => {
  test('expose methods and getters declared through the SDK', ({ expectTypeOf }) => {
    expectTypeOf<Context['can']>().toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf<Context['locale']>().toEqualTypeOf<string>()
  })

  test('expose macro and getter on Context through the SDK', ({ expectTypeOf }) => {
    expectTypeOf(Context.macro<typeof Context, 'can'>)
      .parameter(1)
      .toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf(Context.getter<typeof Context, 'locale'>)
      .parameter(1)
      .toEqualTypeOf<() => string>()
  })

  test('reject undeclared methods and getters', () => {
    const checkUndeclaredMethods = (ctx: Context) => {
      // @ts-expect-error -- Context does not declare `impersonate`
      ctx.impersonate()
    }
    void checkUndeclaredMethods
    /** Type-check these calls without running them. */
    void (() => {
      // @ts-expect-error -- an app declares each method in `interface Context`
      Context.macro('impersonate', () => true)
    })
  })
})

test.group('Types | the server API of the transports', () => {
  test('export Context, User and HttpData types', ({ expectTypeOf }) => {
    expectTypeOf<Context['user']>().toEqualTypeOf<User | undefined>()
    expectTypeOf<Context['http']>().toEqualTypeOf<HttpData | undefined>()
    expectTypeOf<HttpData['cookies']['get']>().toEqualTypeOf<(name: string) => string | null>()
    expectTypeOf<HttpData['body']>().toEqualTypeOf<() => Promise<unknown>>()
  })

  test('pass ctx and next to middleware and require a call result', ({ expectTypeOf }) => {
    expectTypeOf<Next>().toEqualTypeOf<
      () => Promise<BacklitResponse | AsyncIterable<BacklitResponse>>
    >()
    expectTypeOf<Middleware>().toEqualTypeOf<
      (ctx: Context, next: Next) => Promise<BacklitResponse | AsyncIterable<BacklitResponse>>
    >()
  })

  test('construct an App with a handler resolver', ({ expectTypeOf }) => {
    expectTypeOf<ResolverContract['resolve']>().toEqualTypeOf<
      (address: HandlerAddress) => Promise<ResolvedHandler | null>
    >()
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<
      [ResolverContract, ({ manifest?: Manifest; onDefect?: DefectReporter } | undefined)?]
    >()
    const resolver: ResolverContract = {
      resolve: async () => null,
    }
    expectTypeOf(new App(resolver)).toEqualTypeOf<App>()
  })

  test('expose reportDefect on Context and type Defect and DefectReporter', ({ expectTypeOf }) => {
    expectTypeOf<Context['reportDefect']>().toEqualTypeOf<(message: string) => void>()
    expectTypeOf<Defect>().toEqualTypeOf<{ message: string }>()
    expectTypeOf<DefectReporter>().toEqualTypeOf<(defect: Defect, ctx: Context) => void>()
  })

  test('unify Context constructor options under CreateContextOptions', ({ expectTypeOf }) => {
    expectTypeOf<ConstructorParameters<typeof Context>>().toEqualTypeOf<[CreateContextOptions]>()
    expectTypeOf<Context['state']>().toEqualTypeOf<RawStateRecord>()
    expectTypeOf<Context['embedStates']>().toEqualTypeOf<Readonly<Record<string, RawStateRecord>>>()
    expectTypeOf<HandlerExecutor['createContext']>().parameters.toEqualTypeOf<
      [
        (
          | Pick<
              CreateContextOptions,
              'http' | 'user' | 'onDefect' | 'sourceZone' | 'embedId' | 'state' | 'embedStates'
            >
          | undefined
        )?,
      ]
    >()
    const validOptions: CreateContextOptions = {
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      isPublic: false,
    }
    void validOptions
    void (() => {
      /** @ts-expect-error -- CreateContextOptions requires `isPublic` */
      const missingPublic: CreateContextOptions = {
        kind: 'view',
        resource: 'invoices',
        name: 'index',
      }
      const invalidKind: CreateContextOptions = {
        /** @ts-expect-error -- CreateContextOptions rejects unknown handler kinds */
        kind: 'page',
        resource: 'invoices',
        name: 'index',
        isPublic: false,
      }
      void missingPublic
      void invalidKind
    })
  })

  test('expose readonly ZonesReference on Context and export ZonesReference from the SDK', ({
    expectTypeOf,
  }) => {
    expectTypeOf<Context['zonesReference']>().toEqualTypeOf<ZonesReference>()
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
    const checkReadonly = (ctx: Context) => {
      /** @ts-expect-error -- zonesReference is read-only on Context */
      ctx.zonesReference = new ZonesReference()
    }
    void checkReadonly
  })

  test('require embedId on Context.child options', ({ expectTypeOf }) => {
    expectTypeOf<Context['child']>().parameters.toEqualTypeOf<
      [
        Pick<CreateContextOptions, 'kind' | 'resource' | 'name' | 'args' | 'isPublic'> &
          Required<Pick<CreateContextOptions, 'embedId'>>,
      ]
    >()
    const checkChildOptions = (ctx: Context) => {
      ctx.child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
        embedId: 'totals',
      })
      /** @ts-expect-error -- Context.child requires `embedId` */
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
        /** @ts-expect-error -- Context.child requires a string `embedId` */
        embedId: undefined,
      })
    }
    void checkChildOptions
  })

  test('type ResolvedHandler and HandlerExecutor over HandlerResult without executeChild', ({
    expectTypeOf,
  }) => {
    expectTypeOf<ResolvedHandler['execute']>().toEqualTypeOf<
      (ctx: Context, input?: unknown) => Promise<HandlerResult> | HandlerResult
    >()
    expectTypeOf<HandlerExecutor>().toExtend<ResolvedHandler>()
    expectTypeOf<HandlerExecutor['execute']>().toEqualTypeOf<
      (ctx: Context, input?: unknown) => Promise<HandlerResult>
    >()
    expectTypeOf<HandlerExecutor>().not.toHaveProperty('executeChild')

    const checkInvalidHandler = () => {
      new HandlerExecutor(
        { kind: 'zone', resource: 'invoices', name: 'totals', args: [] },
        {
          isPublic: false,
          /** @ts-expect-error -- handler return type must be HandlerResult */
          execute: async () => 'not-a-response',
        }
      )
    }
    void checkInvalidHandler
  })

  test('allow undefined when middleware reads a named parameter', ({ expectTypeOf }) => {
    expectTypeOf<Context['params']>().toEqualTypeOf<Record<string, string | undefined>>()
  })

  test('resolve handler addresses on App', ({ expectTypeOf }) => {
    expectTypeOf<App['resolve']>().parameters.toEqualTypeOf<[HandlerAddress]>()
    expectTypeOf<App['resolve']>().returns.toEqualTypeOf<Promise<HandlerExecutor | null>>()
  })

  test('reject addresses with invalid kind or missing args', () => {
    const app = new App({ resolve: async () => null })
    /** Type-check these calls without running them. */
    void (() => {
      // @ts-expect-error -- `kind` must be `view`, `zone` or `action`
      void app.resolve({ kind: 'page', resource: 'invoices', name: 'payments', args: [] })
      // @ts-expect-error -- handler addresses require `args`
      void app.resolve({ kind: 'zone', resource: 'invoices', name: 'payments' })
    })
  })

  test('return the app manifest or null', ({ expectTypeOf }) => {
    expectTypeOf<App['getManifest']>().parameters.toEqualTypeOf<[]>()
    expectTypeOf<App['getManifest']>().returns.toEqualTypeOf<Manifest | null>()
  })

  test('reject a manifest without a title', () => {
    const resolver = {} as ResolverContract
    /** Type-check this call without running it. */
    void (() => {
      new App(resolver, {
        // @ts-expect-error -- a manifest requires the app title
        manifest: {
          backlit: '0.3.0',
          home: { resource: 'invoices', view: 'index' },
          navigation: [],
        },
      })
    })
  })

  test('narrow the result of next with isStream', ({ expectTypeOf }) => {
    const result = {} as Awaited<ReturnType<Next>>
    if (isStream(result)) {
      expectTypeOf(result).toEqualTypeOf<AsyncIterable<BacklitResponse>>()
    } else {
      expectTypeOf(result).toEqualTypeOf<BacklitResponse>()
    }
  })
})

test.group('Types | BacklitResponse', () => {
  test('re-export the protocol’s BacklitResponse type', ({ expectTypeOf }) => {
    expectTypeOf<BacklitResponse>().toEqualTypeOf<ProtocolBacklitResponse>()
    expectTypeOf<BacklitResponse['type']>().toEqualTypeOf<
      'success' | 'refresh' | 'redirect' | 'error'
    >()
  })

  test('accept all four response types', () => {
    const responses: BacklitResponse[] = [
      { backlit: '0.3.0', type: 'success', status: 200 },
      { backlit: '0.3.0', type: 'refresh', status: 200 },
      { backlit: '0.3.0', type: 'redirect', status: 200, to: { url: 'https://example.com' } },
      { backlit: '0.3.0', type: 'error', status: 404, message: 'Not found' },
    ]
    void responses
  })

  test('reject unknown response types', () => {
    // @ts-expect-error -- the type is `success`, `refresh`, `redirect` or `error`
    const response: BacklitResponse = { backlit: '0.3.0', type: 'done', status: 200 }
    void response
  })

  test('require backlit and status on a success response', () => {
    // @ts-expect-error -- each Backlit response carries the release version in `backlit`
    const noVersion: BacklitResponse = { type: 'success', status: 200 }
    // @ts-expect-error -- each Backlit response carries an HTTP status in `status`
    const noStatus: BacklitResponse = { backlit: '0.3.0', type: 'success' }
    void noVersion
    void noStatus
  })

  test('require a redirect destination in to', () => {
    // @ts-expect-error -- redirects require a destination in `to`
    const response: BacklitResponse = { backlit: '0.3.0', type: 'redirect', status: 200 }
    void response
  })

  test('re-export ResponseBuilder, self-handled exceptions and per-kind response types from sdk', ({
    expectTypeOf,
  }) => {
    expectTypeOf(responseBuilder).toEqualTypeOf<ResponseBuilder>()
    expectTypeOf(errors.HttpException).toEqualTypeOf<typeof HttpException>()
    expectTypeOf<HttpException>().toExtend<SelfHandledException>()
    expectTypeOf<UnauthorizedException>().toExtend<HttpException>()
    expectTypeOf<NotFoundException>().toExtend<HttpException>()
    expectTypeOf<ValidationException>().toExtend<HttpException>()
    expectTypeOf<ViewResponse>().toExtend<BacklitResponse>()
    expectTypeOf<ZoneResponse>().toExtend<BacklitResponse>()
    expectTypeOf<ZoneSuccessResponse>().toExtend<ZoneResponse>()
    expectTypeOf<ActionResponse>().toExtend<BacklitResponse>()
    expectTypeOf<ActionSuccessResponse>().toExtend<ActionResponse>()
  })
})
