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
  test('re-export ContextFactory and HttpDataFactory from Foundation', ({ expectTypeOf }) => {
    expectTypeOf(factories.ContextFactory).toEqualTypeOf(foundationFactories.ContextFactory)
    expectTypeOf(factories.HttpDataFactory).toEqualTypeOf(foundationFactories.HttpDataFactory)
  })

  test('match the exports of the Foundation factories subpath', ({ expectTypeOf }) => {
    expectTypeOf(factories).toEqualTypeOf<typeof foundationFactories>()
  })

  test('return the same Context and HttpData types exported by the SDK', ({ expectTypeOf }) => {
    expectTypeOf(new ContextFactory().create()).toEqualTypeOf<Context>()
    expectTypeOf(new HttpDataFactory().create()).toEqualTypeOf<HttpData>()
  })
})
