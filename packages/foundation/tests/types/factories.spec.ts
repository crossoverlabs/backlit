/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import type { Context, HttpData } from '../../src/main.ts'

test.group('Types | ContextFactory', () => {
  test('accept partial Context constructor options in merge', ({ expectTypeOf }) => {
    expectTypeOf<ContextFactory['merge']>()
      .parameter(0)
      .toEqualTypeOf<Partial<ConstructorParameters<typeof Context>[0]>>()
    expectTypeOf(new ContextFactory().merge({ kind: 'action' })).toEqualTypeOf<ContextFactory>()
  })

  test('return a Context instance from create', ({ expectTypeOf }) => {
    expectTypeOf(new ContextFactory().create()).toEqualTypeOf<Context>()
  })

  test('reject unsupported call kinds', () => {
    void (() => {
      // @ts-expect-error -- the kind of a call is `view`, `zone` or `action`
      new ContextFactory().merge({ kind: 'page' })
    })
  })

  test('reject unknown Context constructor options', () => {
    void (() => {
      // @ts-expect-error -- the Context constructor has no `tenant`
      new ContextFactory().merge({ tenant: 'acme' })
    })
  })
})

test.group('Types | HttpDataFactory', () => {
  test('accept partial HttpData constructor options in merge', ({ expectTypeOf }) => {
    expectTypeOf<HttpDataFactory['merge']>()
      .parameter(0)
      .toEqualTypeOf<Partial<ConstructorParameters<typeof HttpData>[0]>>()
    expectTypeOf(new HttpDataFactory().merge({ method: 'POST' })).toEqualTypeOf<HttpDataFactory>()
  })

  test('return an HttpData instance from create', ({ expectTypeOf }) => {
    expectTypeOf(new HttpDataFactory().create()).toEqualTypeOf<HttpData>()
  })

  test('require a URL object for url', () => {
    void (() => {
      // @ts-expect-error -- `url` is a standard `URL`
      new HttpDataFactory().merge({ url: 'https://example.com/' })
    })
  })

  test('reject unknown HttpData constructor options', () => {
    void (() => {
      // @ts-expect-error -- supply a `bodyparser` to override the request body
      new HttpDataFactory().merge({ body: {} })
    })
  })
})
