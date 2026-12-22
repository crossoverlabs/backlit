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

test.group('Context | sourceZone and embedData', () => {
  test('default sourceZone and embedData to undefined', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.isUndefined(ctx.sourceZone)
    assert.isUndefined(ctx.embedData)
  })

  test('preserve sourceZone supplied to the constructor', ({ assert }) => {
    const sourceZone = { resource: 'invoices', zone: 'totals', args: ['42'] }
    const ctx = new ContextFactory().merge({ kind: 'action', sourceZone }).create()

    assert.strictEqual(ctx.sourceZone, sourceZone)
  })
})

test.group('Context | child', () => {
  test('create a child context with the new handler address, args and visibility', ({ assert }) => {
    const parent = new ContextFactory()
      .merge({ kind: 'view', resource: 'invoices', name: 'show', args: ['42'], isPublic: true })
      .create()

    const child = parent.child({
      kind: 'zone',
      resource: 'payments',
      name: 'summary',
      args: ['42', 'usd'],
      isPublic: false,
    })

    assert.instanceOf(child, Context)
    assert.equal(child.kind, 'zone')
    assert.equal(child.resource, 'payments')
    assert.equal(child.name, 'summary')
    assert.deepEqual(child.args, ['42', 'usd'])
    assert.isFalse(child.isPublic)
  })

  test('default child args to an empty array when omitted', ({ assert }) => {
    const parent = new ContextFactory().merge({ args: ['42'] }).create()

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: true,
    })

    assert.deepEqual(child.args, [])
  })

  test('build a null-prototype params map from the supplied params', ({ assert }) => {
    const parent = new ContextFactory().create()
    parent.params.invoiceId = '99'
    const inputParams = { id: '42', currency: 'usd' }

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: ['42', 'usd'],
      params: inputParams,
      isPublic: false,
    })
    inputParams.id = 'changed'

    assert.isNull(Object.getPrototypeOf(child.params))
    assert.isUndefined(child.params.constructor)
    assert.isUndefined(child.params.invoiceId)
    assert.equal(child.params.id, '42')
    assert.equal(child.params.currency, 'usd')
    assert.equal(parent.params.invoiceId, '99')
  })

  test('initialize an empty null-prototype params map when params is omitted', ({ assert }) => {
    const parent = new ContextFactory().create()
    parent.params.id = '42'

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
    })

    assert.deepEqual(Object.keys(child.params), [])
    assert.isNull(Object.getPrototypeOf(child.params))
    assert.isUndefined(child.params.constructor)
  })

  test('copy user, http, onDefect and middleware properties by reference', ({ assert }) => {
    const reported: { defect: Defect; ctx: Context }[] = []
    const onDefect = (defect: Defect, ctx: Context) => {
      reported.push({ defect, ctx })
    }
    const user = { id: 7 }
    const parent = new ContextFactory().merge({ user, onDefect }).create()
    parent.tenant = 'acme'

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
    })
    child.reportDefect('Missing formatter')

    assert.strictEqual(child.user, user)
    assert.strictEqual(child.http, parent.http)
    assert.strictEqual(child.onDefect, onDefect)
    assert.equal(child.tenant, 'acme')
    assert.lengthOf(reported, 1)
    assert.deepEqual(reported[0]?.defect, { message: 'Missing formatter' })
    assert.strictEqual(reported[0]?.ctx, child)
  })

  test('clear sourceZone and embedData to undefined on the child context', ({ assert }) => {
    const sourceZone = { resource: 'invoices', zone: 'totals', args: ['42'] }
    const embedData = { total: 500 }
    const parent = new ContextFactory().merge({ kind: 'action', sourceZone }).create()
    parent.embedData = embedData

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'lines',
      isPublic: false,
    })

    assert.isUndefined(child.sourceZone)
    assert.isUndefined(child.embedData)
    assert.strictEqual(parent.sourceZone, sourceZone)
    assert.strictEqual(parent.embedData, embedData)
  })

  test('keep parent context unchanged when child args, params and embedData change', ({
    assert,
  }) => {
    const parent = new ContextFactory().merge({ args: ['1'] }).create()
    parent.params.id = '1'
    parent.embedData = { level: 'parent' }

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: ['2'],
      params: { id: '2' },
      isPublic: false,
    })
    child.args.push('3')
    child.params.extra = 'yes'
    child.embedData = { level: 'child' }

    assert.deepEqual(parent.args, ['1'])
    assert.equal(parent.params.id, '1')
    assert.isUndefined(parent.params.extra)
    assert.deepEqual(parent.embedData, { level: 'parent' })
  })

  test('evaluate macros and singleton getters against the child context', ({ assert, cleanup }) => {
    const evaluatedFor: string[] = []
    Context.macro('can', function (this: Context, ability: string) {
      return `${this.resource}.${ability}` === 'payments.view'
    })
    Context.getter(
      'locale',
      function (this: Context) {
        evaluatedFor.push(this.resource)
        return `${this.resource}-en`
      },
      true
    )
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'can')
      Reflect.deleteProperty(Context.prototype, 'locale')
    })

    const parent = new ContextFactory().merge({ resource: 'invoices' }).create()
    const parentLocale = parent.locale
    const child = parent.child({
      kind: 'zone',
      resource: 'payments',
      name: 'summary',
      isPublic: true,
    })

    assert.equal(parentLocale, 'invoices-en')
    assert.equal(child.locale, 'payments-en')
    assert.isTrue(child.can('view'))
    assert.deepEqual(evaluatedFor, ['invoices', 'payments'])
  })
})
