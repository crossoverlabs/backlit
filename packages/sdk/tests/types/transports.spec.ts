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
  isStream,
  type BacklitResponse,
  type Context,
  type Handler,
  type HttpData,
  type Middleware,
  type Next,
  type Resolver,
  type User,
} from '../../src/main.ts'

test.group('Types | the server API of the transports', () => {
  test('give the types of the context, the user and the HTTP data', ({ expectTypeOf }) => {
    expectTypeOf<Context['user']>().toEqualTypeOf<User | undefined>()
    expectTypeOf<Context['http']>().toEqualTypeOf<HttpData | undefined>()
    expectTypeOf<HttpData['cookies']['get']>().toEqualTypeOf<(name: string) => string | undefined>()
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
    expectTypeOf<Resolver['view']>().returns.toEqualTypeOf<Promise<Handler | undefined>>()
    expectTypeOf<Resolver['action']>().returns.toEqualTypeOf<Promise<Handler | undefined>>()
    expectTypeOf<ConstructorParameters<typeof App>>().toEqualTypeOf<[Resolver]>()
    const resolver: Resolver = { view: async () => undefined, action: async () => undefined }
    expectTypeOf(new App(resolver)).toEqualTypeOf<App>()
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
