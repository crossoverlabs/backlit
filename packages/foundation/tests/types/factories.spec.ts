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
  test('take any part of the values of the Context constructor in merge', ({ expectTypeOf }) => {
    expectTypeOf<ContextFactory['merge']>()
      .parameter(0)
      .toEqualTypeOf<Partial<ConstructorParameters<typeof Context>[0]>>()
    expectTypeOf(new ContextFactory().merge({ kind: 'action' })).toEqualTypeOf<ContextFactory>()
  })

  test('give a Context from create', ({ expectTypeOf }) => {
    expectTypeOf(new ContextFactory().create()).toEqualTypeOf<Context>()
  })

  test('refuse a kind that is not view, zone or action', () => {
    // @ts-expect-error -- the kind of a call is `view`, `zone` or `action`
    new ContextFactory().merge({ kind: 'page' })
  })

  test('refuse a key that the Context constructor does not take', () => {
    // @ts-expect-error -- the Context constructor has no `tenant`
    new ContextFactory().merge({ tenant: 'acme' })
  })
})

test.group('Types | HttpDataFactory', () => {
  test('take any part of the values of the HttpData constructor in merge', ({ expectTypeOf }) => {
    expectTypeOf<HttpDataFactory['merge']>()
      .parameter(0)
      .toEqualTypeOf<Partial<ConstructorParameters<typeof HttpData>[0]>>()
    expectTypeOf(new HttpDataFactory().merge({ method: 'POST' })).toEqualTypeOf<HttpDataFactory>()
  })

  test('give an HttpData from create', ({ expectTypeOf }) => {
    expectTypeOf(new HttpDataFactory().create()).toEqualTypeOf<HttpData>()
  })

  test('refuse a URL that is a string', () => {
    // @ts-expect-error -- `url` is a standard `URL`
    new HttpDataFactory().merge({ url: 'https://example.com/' })
  })

  test('refuse a key that the HttpData constructor does not take', () => {
    // @ts-expect-error -- the HttpData constructor has no `body`; a test merges a `bodyparser`
    new HttpDataFactory().merge({ body: {} })
  })
})
