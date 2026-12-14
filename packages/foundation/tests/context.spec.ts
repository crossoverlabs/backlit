/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { makeContext } from './helpers/calls.ts'
import { Context } from '../src/main.ts'

test.group('Context | macros', () => {
  test('call a method that a package adds with macro, with the context as this', ({
    assert,
    cleanup,
  }) => {
    Context.macro('can', function (this: Context, ability: string) {
      return `${this.resource}.${ability}` === 'invoices.view'
    })
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'can')
    })

    const ctx = makeContext({ resource: 'invoices' })

    assert.isTrue(ctx.can('view'))
    assert.isFalse(ctx.can('delete'))
  })

  test('give the value of a getter that a package adds', ({ assert, cleanup }) => {
    Context.getter('locale', function (this: Context) {
      return this.protocol === 'backlit' ? 'en' : 'fr'
    })
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'locale')
    })

    const ctx = makeContext({ protocol: 'backlit' })

    assert.equal(ctx.locale, 'en')
  })

  test('compute a singleton getter one time for each context', ({ assert, cleanup }) => {
    const stack: string[] = []
    Context.getter(
      'locale',
      function (this: Context) {
        stack.push(this.resource)
        return 'en'
      },
      true
    )
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'locale')
    })

    const invoices = makeContext({ resource: 'invoices' })
    const users = makeContext({ resource: 'users' })
    void invoices.locale
    void invoices.locale
    void users.locale

    assert.deepEqual(stack, ['invoices', 'users'])
  })
})
