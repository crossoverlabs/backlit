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

import { App, Context, HttpData, isStream } from '../../src/main.ts'
import type {
  BacklitResponse,
  Handler,
  Manifest,
  Middleware,
  Next,
  ResolverContract,
  User,
} from '../../src/types/main.ts'

test.group('Types | macros on the context', () => {
  test('expose methods and getters declared through the SDK', ({ expectTypeOf }) => {
    expectTypeOf<Context['can']>().toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf<Context['locale']>().toEqualTypeOf<string>()
    expectTypeOf<NonNullable<Context['http']>['accepts']>().toEqualTypeOf<
      (type: string) => boolean
    >()
    expectTypeOf<NonNullable<Context['http']>['requestId']>().toEqualTypeOf<string>()
  })

  test('expose macro and getter on Context and HttpData through the SDK', ({ expectTypeOf }) => {
    expectTypeOf(Context.macro<typeof Context, 'can'>)
      .parameter(1)
      .toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf(Context.getter<typeof Context, 'locale'>)
      .parameter(1)
      .toEqualTypeOf<() => string>()
    expectTypeOf(HttpData.macro<typeof HttpData, 'accepts'>)
      .parameter(1)
      .toEqualTypeOf<(type: string) => boolean>()
    expectTypeOf(HttpData.getter<typeof HttpData, 'requestId'>)
      .parameter(1)
      .toEqualTypeOf<() => string>()
  })

  test('reject undeclared methods and getters', () => {
    const checkUndeclaredMethods = (ctx: Context) => {
      // @ts-expect-error -- Context does not declare `impersonate`
      ctx.impersonate()
      // @ts-expect-error -- HttpData does not declare `negotiate`
      ctx.http?.negotiate()
    }
    void checkUndeclaredMethods
    /** Type-check these calls without running them. */
    void (() => {
      // @ts-expect-error -- an app declares each method in `interface Context`
      Context.macro('impersonate', () => true)
      // @ts-expect-error -- an app declares each method in `interface HttpData`
      HttpData.macro('negotiate', () => 'json')
      // @ts-expect-error -- an app declares each getter in `interface HttpData`
      HttpData.getter('traceId', () => 'trace-1')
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
    expectTypeOf<ResolverContract['view']>().returns.toEqualTypeOf<Promise<Handler | null>>()
    expectTypeOf<ResolverContract['zone']>().returns.toEqualTypeOf<Promise<Handler | null>>()
    expectTypeOf<ResolverContract['action']>().returns.toEqualTypeOf<Promise<Handler | null>>()
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<
      [ResolverContract, ({ manifest?: Manifest } | undefined)?]
    >()
    const resolver: ResolverContract = {
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    }
    expectTypeOf(new App(resolver)).toEqualTypeOf<App>()
  })

  test('infer ctx.params and ctx.args from the handler’s parameter names', ({ expectTypeOf }) => {
    const showLine: Handler<['id', 'line']> = {
      isPublic: true,
      params: ['id', 'line'],
      call: async (ctx) => {
        expectTypeOf(ctx).toExtend<Context>()
        expectTypeOf(ctx.params).toEqualTypeOf<{ readonly id: string; readonly line: string }>()
        expectTypeOf(ctx.args).toEqualTypeOf<[string, string]>()
        return { backlit: '0.0.0', type: 'success', status: 200 }
      },
    }
    const resolver: ResolverContract = {
      view: async () => showLine,
      zone: async () => null,
      action: async () => null,
    }
    void resolver
  })

  test('reject undeclared parameter names and argument indexes', () => {
    const showInvoice: Handler<['id']> = {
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
    void showInvoice
  })

  test('allow undefined when middleware reads a named parameter', ({ expectTypeOf }) => {
    expectTypeOf<Context['params']>().toEqualTypeOf<Record<string, string | undefined>>()
  })

  test('return a call result when rendering a zone by address', ({ expectTypeOf }) => {
    expectTypeOf<App['renderZone']>().parameters.toEqualTypeOf<
      [Context, { resource: string; zone: string; args: string[] }]
    >()
    expectTypeOf<App['renderZone']>().returns.toEqualTypeOf<
      Promise<BacklitResponse | AsyncIterable<BacklitResponse>>
    >()
  })

  test('reject zone addresses with a view key or missing args', () => {
    const app = new App({
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    })
    const ctx = {} as Context
    /** Type-check these calls without running them. */
    void (() => {
      // @ts-expect-error -- the address of a zone names the zone in `zone`
      void app.renderZone(ctx, { resource: 'invoices', view: 'payments', args: [] })
      // @ts-expect-error -- zone addresses require `args`
      void app.renderZone(ctx, { resource: 'invoices', zone: 'payments' })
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
})
