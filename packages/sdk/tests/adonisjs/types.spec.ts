/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { HttpContext, Router } from '@adonisjs/core/http'
import { test } from '@japa/runner'

import { App, type Context, type Middleware } from '../../src/main.ts'
import {
  adonisContext,
  adonisjs,
  type AdonisJsAdapter,
  type AdonisJsOptions,
} from '../../src/adonisjs/main.ts'

test.group('Types | adonisjs', () => {
  test('take the router of the app and the options', ({ expectTypeOf }) => {
    expectTypeOf(adonisjs).parameters.toEqualTypeOf<
      [router: Router, options?: AdonisJsOptions | undefined]
    >()
    expectTypeOf(adonisjs).returns.toEqualTypeOf<AdonisJsAdapter>()
    expectTypeOf<AdonisJsOptions>().toEqualTypeOf<{
      prefix?: string
      middleware?: Middleware[]
      onError?: (error: unknown, ctx: Context) => void | Promise<void>
    }>()
  })

  test('give an adapter that App.mount takes', ({ expectTypeOf }) => {
    const app = new App({
      view: async () => null,
      zone: async () => null,
      action: async () => null,
    })
    expectTypeOf(app.mount).toBeCallableWith(adonisjs({} as Router))
  })

  test('refuse an option that the adapter does not take', ({ expectTypeOf }) => {
    // @ts-expect-error -- the options are `prefix`, `middleware` and `onError`
    const options: AdonisJsOptions = { ip: () => '127.0.0.1' }
    expectTypeOf(options).toEqualTypeOf<AdonisJsOptions>()
  })

  test('give the HttpContext of AdonisJS or null from adonisContext', ({ expectTypeOf }) => {
    expectTypeOf(adonisContext).parameters.toEqualTypeOf<[Context]>()
    expectTypeOf(adonisContext).returns.toEqualTypeOf<HttpContext | null>()
  })
})
