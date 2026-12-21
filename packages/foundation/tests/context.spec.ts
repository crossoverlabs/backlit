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
import type { Defect } from '../src/types.ts'

test.group('Context | macros', () => {
  test('bind a macro to the current context', ({ assert, cleanup }) => {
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

  test('read the locale from a custom getter', ({ assert, cleanup }) => {
    Context.getter('locale', function (this: Context) {
      return this.http?.headers.get('accept-language') ?? 'en'
    })
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'locale')
    })

    const ctx = new ContextFactory().create()

    assert.equal(ctx.locale, 'en')
  })

  test('compute a singleton getter once per context', ({ assert, cleanup }) => {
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
  test('preserve the arguments supplied by the integration', ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'zone', name: 'payments', args: ['7'] }).create()

    assert.deepEqual(ctx.args, ['7'])
  })

  test('default to an empty argument list', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.deepEqual(ctx.args, [])
  })

  test('initialize ctx.params as an empty object with a null prototype', ({ assert }) => {
    const ctx = new ContextFactory().merge({ args: ['7'] }).create()

    assert.deepEqual(Object.keys(ctx.params), [])
    assert.isNull(Object.getPrototypeOf(ctx.params))
    assert.isUndefined(ctx.params.constructor)
  })
})

test.group('Context | defects', () => {
  test('forward defects to onDefect with the message and context', ({ assert }) => {
    const reported: { defect: { message: string }; ctx: Context }[] = []
    const ctx = new ContextFactory()
      .merge({
        resource: 'invoices',
        name: 'show',
        onDefect: (defect, reportedCtx) => {
          reported.push({ defect, ctx: reportedCtx })
        },
      })
      .create()

    ctx.reportDefect('Missing label on field "amount"')

    assert.lengthOf(reported, 1)
    assert.deepEqual(reported[0]?.defect, { message: 'Missing label on field "amount"' })
    assert.strictEqual(reported[0]?.ctx, ctx)
  })

  test('report identical defects to onDefect without deduplication', ({ assert }) => {
    const defects: Defect[] = []
    const ctx = new ContextFactory()
      .merge({
        onDefect: (defect) => {
          defects.push(defect)
        },
      })
      .create()

    ctx.reportDefect('Unknown tone "brand"')
    ctx.reportDefect('Unknown tone "brand"')

    assert.deepEqual(defects, [
      { message: 'Unknown tone "brand"' },
      { message: 'Unknown tone "brand"' },
    ])
  })

  test('do not warn through console.warn when onDefect is configured', ({ assert, cleanup }) => {
    const warnings: unknown[][] = []
    const originalWarn = console.warn
    console.warn = (...args: unknown[]) => {
      warnings.push(args)
    }
    cleanup(() => {
      console.warn = originalWarn
    })

    const ctx = new ContextFactory()
      .merge({
        onDefect: () => {},
      })
      .create()

    ctx.reportDefect('Unknown tone "brand"')

    assert.deepEqual(warnings, [])
  })

  test('warn with the {kind} address when no defect reporter is configured')
    .with([{ kind: 'view' as const }, { kind: 'zone' as const }, { kind: 'action' as const }])
    .run(({ assert, cleanup }, { kind }) => {
      const warnings: unknown[][] = []
      const originalWarn = console.warn
      console.warn = (...args: unknown[]) => {
        warnings.push(args)
      }
      cleanup(() => {
        console.warn = originalWarn
      })

      const ctx = new ContextFactory()
        .merge({ kind, resource: 'invoices', name: 'summary' })
        .create()

      ctx.reportDefect('Unknown tone "brand"')

      assert.deepEqual(warnings, [[`[backlit] ${kind} "invoices.summary": Unknown tone "brand"`]])
    })

  test('warn on identical defects without deduplication when no defect reporter is configured', ({
    assert,
    cleanup,
  }) => {
    const warnings: unknown[][] = []
    const originalWarn = console.warn
    console.warn = (...args: unknown[]) => {
      warnings.push(args)
    }
    cleanup(() => {
      console.warn = originalWarn
    })

    const ctx = new ContextFactory()
      .merge({ kind: 'view', resource: 'invoices', name: 'index' })
      .create()

    ctx.reportDefect('Unknown tone "brand"')
    ctx.reportDefect('Unknown tone "brand"')

    assert.deepEqual(warnings, [
      ['[backlit] view "invoices.index": Unknown tone "brand"'],
      ['[backlit] view "invoices.index": Unknown tone "brand"'],
    ])
  })
})
