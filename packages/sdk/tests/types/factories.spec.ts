/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import * as foundationFactories from '@usebacklit/foundation/factories'

import * as factories from '../../src/factories/main.ts'
import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import type { Context, HttpData } from '../../src/main.ts'

test.group('Types | factories entry', () => {
  test('give the factories of foundation', ({ expectTypeOf }) => {
    expectTypeOf(factories.ContextFactory).toEqualTypeOf(foundationFactories.ContextFactory)
    expectTypeOf(factories.HttpDataFactory).toEqualTypeOf(foundationFactories.HttpDataFactory)
  })

  test('give only the two factories', ({ expectTypeOf }) => {
    expectTypeOf(factories).toEqualTypeOf<typeof foundationFactories>()
  })

  test('give the Context and the HttpData of the root entry from create', ({ expectTypeOf }) => {
    expectTypeOf(new ContextFactory().create()).toEqualTypeOf<Context>()
    expectTypeOf(new HttpDataFactory().create()).toEqualTypeOf<HttpData>()
  })
})
