/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BacklitResponse as ProtocolBacklitResponse, Manifest } from '@usebacklit/protocol'

import {
  App,
  Context,
  HttpData,
  isStream,
  type BacklitResponse,
  type Handler,
  type Middleware,
  type Next,
  type Resolver,
  type User,
} from '../../src/main.ts'

test.group('Types | macros on the context', () => {
  test('give the methods and the getters that an app adds and declares through sdk', ({
    expectTypeOf,
  }) => {
    expectTypeOf<Context['can']>().toEqualTypeOf<(ability: string) => boolean>()
    expectTypeOf<Context['locale']>().toEqualTypeOf<string>()
    expectTypeOf<NonNullable<Context['http']>['accepts']>().toEqualTypeOf<
      (type: string) => boolean
    >()
    expectTypeOf<NonNullable<Context['http']>['requestId']>().toEqualTypeOf<string>()
  })

  test('give macro and getter on Context and on HttpData from sdk', ({ expectTypeOf }) => {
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

  test('refuse a method or a getter with no declaration', () => {
    const readContext = (ctx: Context) => {
      // @ts-expect-error -- the context has no method with no declaration
      ctx.impersonate()
      // @ts-expect-error -- ctx.http has no method with no declaration
      ctx.http?.negotiate()
    }
    void readContext
    /** The calls only prove the types, so the test does not run them. */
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
  test('give the types of the context, the user and the HTTP data', ({ expectTypeOf }) => {
    expectTypeOf<Context['user']>().toEqualTypeOf<User | undefined>()
    expectTypeOf<Context['http']>().toEqualTypeOf<HttpData | undefined>()
    expectTypeOf<HttpData['cookies']['get']>().toEqualTypeOf<(name: string) => string | null>()
    expectTypeOf<HttpData['body']>().toEqualTypeOf<() => Promise<unknown>>()
  })

  test('give a middleware the context and next, and take a call result', ({ expectTypeOf }) => {
    expectTypeOf<Next>().toEqualTypeOf<
      () => Promise<BacklitResponse | AsyncIterable<BacklitResponse>>
    >()
    expectTypeOf<Middleware>().toEqualTypeOf<
      (ctx: Context, next: Next) => Promise<BacklitResponse | AsyncIterable<BacklitResponse>>
    >()
  })

  test('make an App with a resolver of handlers', ({ expectTypeOf }) => {
    expectTypeOf<Resolver['view']>().returns.toEqualTypeOf<Promise<Handler | null>>()
    expectTypeOf<Resolver['zone']>().returns.toEqualTypeOf<Promise<Handler | null>>()
    expectTypeOf<Resolver['action']>().returns.toEqualTypeOf<Promise<Handler | null>>()
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<
      [Resolver, ({ manifest?: Manifest } | undefined)?]
    >()
    const resolver: Resolver = {
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    }
    expectTypeOf(new App(resolver)).toEqualTypeOf<App>()
  })

  test('give a handler ctx.params and ctx.args typed from its params', ({ expectTypeOf }) => {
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
    const resolver: Resolver = {
      view: async () => showLine,
      zone: async () => null,
      action: async () => null,
    }
    void resolver
  })

  test('refuse a param name or an arg that the handler does not declare', () => {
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

  test('give each param as string or undefined to a middleware', ({ expectTypeOf }) => {
    expectTypeOf<Context['params']>().toEqualTypeOf<Record<string, string | undefined>>()
  })

  test('render a zone at its address, and give the call result', ({ expectTypeOf }) => {
    expectTypeOf<App['renderZone']>().parameters.toEqualTypeOf<
      [Context, { resource: string; zone: string; args: string[] }]
    >()
    expectTypeOf<App['renderZone']>().returns.toEqualTypeOf<
      Promise<BacklitResponse | AsyncIterable<BacklitResponse>>
    >()
  })

  test('refuse a zone address with view in place of zone, or with no args', () => {
    const app = new App({
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    })
    const ctx = {} as Context
    /** The calls only prove the types, so the test does not run them. */
    void (() => {
      // @ts-expect-error -- the address of a zone names the zone in `zone`
      void app.renderZone(ctx, { resource: 'invoices', view: 'payments', args: [] })
      // @ts-expect-error -- the address of a zone gives its args
      void app.renderZone(ctx, { resource: 'invoices', zone: 'payments' })
    })
  })

  test('give the manifest of the app, or null', ({ expectTypeOf }) => {
    expectTypeOf<App['getManifest']>().parameters.toEqualTypeOf<[]>()
    expectTypeOf<App['getManifest']>().returns.toEqualTypeOf<Manifest | null>()
  })

  test('refuse a manifest with no title', () => {
    const resolver = {} as Resolver
    /** The call only proves the type, so the test does not run it. */
    void (() => {
      new App(resolver, {
        // @ts-expect-error -- a manifest gives the title of the app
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
  test('give the Backlit response of the protocol', ({ expectTypeOf }) => {
    expectTypeOf<BacklitResponse>().toEqualTypeOf<ProtocolBacklitResponse>()
    expectTypeOf<BacklitResponse['type']>().toEqualTypeOf<
      'success' | 'refresh' | 'redirect' | 'error'
    >()
  })

  test('take a response of each of the four types', () => {
    const responses: BacklitResponse[] = [
      { backlit: '0.3.0', type: 'success', status: 200 },
      { backlit: '0.3.0', type: 'refresh', status: 200 },
      { backlit: '0.3.0', type: 'redirect', status: 200, to: { url: 'https://example.com' } },
      { backlit: '0.3.0', type: 'error', status: 404, message: 'Not found' },
    ]
    void responses
  })

  test('refuse a type that is not one of the four', () => {
    // @ts-expect-error -- the type is `success`, `refresh`, `redirect` or `error`
    const response: BacklitResponse = { backlit: '0.3.0', type: 'done', status: 200 }
    void response
  })

  test('refuse a response with no backlit or no status', () => {
    // @ts-expect-error -- each Backlit response carries the release version in `backlit`
    const noVersion: BacklitResponse = { type: 'success', status: 200 }
    // @ts-expect-error -- each Backlit response carries an HTTP status in `status`
    const noStatus: BacklitResponse = { backlit: '0.3.0', type: 'success' }
    void noVersion
    void noStatus
  })

  test('refuse a redirect with no to', () => {
    // @ts-expect-error -- a redirect gives the view or the URL in `to`
    const response: BacklitResponse = { backlit: '0.3.0', type: 'redirect', status: 200 }
    void response
  })
})
