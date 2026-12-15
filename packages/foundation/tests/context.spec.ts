/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ContextFactory } from '../src/factories/main.ts'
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

    const ctx = new ContextFactory().merge({ resource: 'invoices' }).create()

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

    const ctx = new ContextFactory().merge({ protocol: 'backlit' }).create()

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

    const invoices = new ContextFactory().merge({ resource: 'invoices' }).create()
    const users = new ContextFactory().merge({ resource: 'users' }).create()
    void invoices.locale
    void invoices.locale
    void users.locale

    assert.deepEqual(stack, ['invoices', 'users'])
  })
})

test.group('Context | args and params', () => {
  test('give the args of the integration', ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'zone', name: 'payments', args: ['7'] }).create()

    assert.deepEqual(ctx.args, ['7'])
  })

  test('give no args when the integration gives none', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.deepEqual(ctx.args, [])
  })

  test('give empty params with no prototype before the handler runs', ({ assert }) => {
    const ctx = new ContextFactory().merge({ args: ['7'] }).create()

    assert.deepEqual(Object.keys(ctx.params), [])
    assert.isNull(Object.getPrototypeOf(ctx.params))
    assert.isUndefined(ctx.params.constructor)
  })
})
