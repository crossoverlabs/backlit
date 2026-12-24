/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ContextFactory, HttpDataFactory } from '../src/factories/main.ts'
import { Context, ZonesReference } from '../src/main.ts'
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
      embedId: 'summary',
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
      embedId: 'totals',
    })

    assert.deepEqual(child.args, [])
  })

  test('keep child args unchanged when the supplied args array mutates', ({ assert }) => {
    const parent = new ContextFactory().create()
    const inputArgs = ['42', 'usd']

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: inputArgs,
      isPublic: false,
      embedId: 'totals',
    })
    inputArgs.push('extra')

    assert.deepEqual(child.args, ['42', 'usd'])
  })

  test('initialize an empty null-prototype params map on the child context', ({ assert }) => {
    const parent = new ContextFactory().create()
    parent.params.id = '42'

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'totals',
    })

    assert.deepEqual(Object.keys(child.params), [])
    assert.isNull(Object.getPrototypeOf(child.params))
    assert.isUndefined(child.params.constructor)
    assert.equal(parent.params.id, '42')
  })

  test('copy user, http, onDefect and middleware properties by reference', ({ assert }) => {
    const onDefect = () => {}
    const user = { id: 7 }
    const http = new HttpDataFactory().create()
    const parent = new ContextFactory().merge({ user, http, onDefect }).create()
    parent.tenant = 'acme'

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'totals',
    })

    assert.strictEqual(child.user, user)
    assert.strictEqual(child.http, http)
    assert.strictEqual(child.onDefect, onDefect)
    assert.equal(child.tenant, 'acme')
  })

  test('copy user, http, onDefect and middleware properties across nested child contexts', ({
    assert,
  }) => {
    const onDefect = () => {}
    const user = { id: 7 }
    const http = new HttpDataFactory().create()
    const parent = new ContextFactory().merge({ user, http, onDefect }).create()
    parent.tenant = 'acme'

    const grandchild = parent
      .child({
        kind: 'zone',
        resource: 'invoices',
        name: 'totals',
        isPublic: false,
        embedId: 'totals',
      })
      .child({
        kind: 'zone',
        resource: 'invoices',
        name: 'breakdown',
        isPublic: false,
        embedId: 'breakdown',
      })

    assert.strictEqual(grandchild.user, user)
    assert.strictEqual(grandchild.http, http)
    assert.strictEqual(grandchild.onDefect, onDefect)
    assert.equal(grandchild.tenant, 'acme')
  })

  test('allow reassigning copied properties on the child context without changing the parent', ({
    assert,
  }) => {
    const parentOnDefect = () => {}
    const childOnDefect = () => {}
    const parent = new ContextFactory().merge({ onDefect: parentOnDefect }).create()
    parent.tenant = 'acme'

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'totals',
    })
    child.tenant = 'beta'
    child.onDefect = childOnDefect

    assert.equal(child.tenant, 'beta')
    assert.strictEqual(child.onDefect, childOnDefect)
    assert.equal(parent.tenant, 'acme')
    assert.strictEqual(parent.onDefect, parentOnDefect)
  })

  test('report defects on a child context with the child context', ({ assert }) => {
    const reported: { defect: Defect; ctx: Context }[] = []
    const parent = new ContextFactory()
      .merge({
        onDefect: (defect, ctx) => {
          reported.push({ defect, ctx })
        },
      })
      .create()

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'totals',
    })
    child.reportDefect('Missing formatter')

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
      embedId: 'lines',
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
      isPublic: false,
      embedId: 'totals',
    })
    child.args.push('3')
    child.params.extra = 'yes'
    child.embedData = { level: 'child' }

    assert.deepEqual(parent.args, ['1'])
    assert.equal(parent.params.id, '1')
    assert.isUndefined(parent.params.extra)
    assert.deepEqual(parent.embedData, { level: 'parent' })
  })

  test('bind macros to the child context', ({ assert, cleanup }) => {
    Context.macro('can', function (this: Context, ability: string) {
      return `${this.resource}.${ability}` === 'payments.view'
    })
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'can')
    })

    const parent = new ContextFactory().merge({ resource: 'invoices' }).create()
    const child = parent.child({
      kind: 'zone',
      resource: 'payments',
      name: 'summary',
      isPublic: true,
      embedId: 'summary',
    })

    assert.isFalse(parent.can('view'))
    assert.isTrue(child.can('view'))
  })

  test('evaluate singleton getters independently on the child context', ({ assert, cleanup }) => {
    const evaluatedFor: string[] = []
    Context.getter(
      'locale',
      function (this: Context) {
        evaluatedFor.push(this.resource)
        return `${this.resource}-en`
      },
      true
    )
    cleanup(() => {
      Reflect.deleteProperty(Context.prototype, 'locale')
    })

    const parent = new ContextFactory().merge({ resource: 'invoices' }).create()
    const parentLocale = parent.locale
    const child = parent.child({
      kind: 'zone',
      resource: 'payments',
      name: 'summary',
      isPublic: true,
      embedId: 'summary',
    })

    assert.equal(parentLocale, 'invoices-en')
    assert.equal(child.locale, 'payments-en')
    assert.deepEqual(evaluatedFor, ['invoices', 'payments'])
  })
})

test.group('Context | zonesReference', () => {
  test('initialize an empty ZonesReference on root {kind} contexts')
    .with([{ kind: 'view' as const }, { kind: 'zone' as const }, { kind: 'action' as const }])
    .run(({ assert }, { kind }) => {
      const ctx = new ContextFactory().merge({ kind }).create()

      assert.instanceOf(ctx.zonesReference, ZonesReference)
      assert.deepEqual(ctx.zonesReference.toArray(), [])
    })

  test('do not automatically track the parent zone when deriving a child from a zone context', ({
    assert,
  }) => {
    const parent = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'summary' })
      .create()

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'totals',
    })

    assert.isFalse(child.zonesReference.has('invoices', 'summary'))
    assert.deepEqual(child.zonesReference.toArray(), [])
  })

  test('clone tracked zones from parent onto child contexts', ({ assert }) => {
    const parent = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'summary' })
      .create()
    parent.zonesReference.track('invoices', 'summary')

    const child = parent.child({
      kind: 'action',
      resource: 'invoices',
      name: 'recalculate',
      isPublic: false,
      embedId: 'recalculate',
    })

    assert.notStrictEqual(child.zonesReference, parent.zonesReference)
    assert.isTrue(child.zonesReference.has('invoices', 'summary'))
    assert.deepEqual(child.zonesReference.toArray(), ['invoices.summary'])
  })

  test('keep parent and sibling child zonesReference isolated when a branch tracks additional zones', ({
    assert,
  }) => {
    const parent = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'summary' })
      .create()
    parent.zonesReference.track('invoices', 'summary')

    const firstChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'left',
    })
    firstChild.zonesReference.track('invoices', 'totals')

    const siblingChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'right',
    })
    siblingChild.zonesReference.track('invoices', 'totals')

    assert.deepEqual(parent.zonesReference.toArray(), ['invoices.summary'])
    assert.deepEqual(firstChild.zonesReference.toArray(), ['invoices.summary', 'invoices.totals'])
    assert.deepEqual(siblingChild.zonesReference.toArray(), ['invoices.summary', 'invoices.totals'])
  })
})

test.group('Context | embedId and embedIds', () => {
  test('default embedId to undefined on root contexts', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.isUndefined(ctx.embedId)
  })

  test('initialize an empty embedIds set on root contexts', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.instanceOf(ctx.embedIds, Set)
    assert.equal(ctx.embedIds.size, 0)
  })

  test('preserve embedId supplied to the constructor', ({ assert }) => {
    const ctx = new ContextFactory().merge({ kind: 'zone', embedId: 'totals' }).create()

    assert.equal(ctx.embedId, 'totals')
  })

  test('set embedId on a child context without changing the parent embedId', ({ assert }) => {
    const parent = new ContextFactory().merge({ kind: 'zone', embedId: 'outer' }).create()

    const child = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'lines',
      isPublic: false,
      embedId: 'inner',
    })

    assert.equal(child.embedId, 'inner')
    assert.equal(parent.embedId, 'outer')
  })

  test('share embedIds by reference across parent, sibling and nested child contexts', ({
    assert,
  }) => {
    const parent = new ContextFactory().create()
    const firstChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'left',
    })
    const secondChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: false,
      embedId: 'right',
    })
    const grandchild = firstChild.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'lines',
      isPublic: false,
      embedId: 'nested',
    })

    firstChild.embedIds.add('left')
    grandchild.embedIds.add('nested')

    assert.strictEqual(firstChild.embedIds, parent.embedIds)
    assert.strictEqual(secondChild.embedIds, parent.embedIds)
    assert.strictEqual(grandchild.embedIds, parent.embedIds)
    assert.isTrue(secondChild.embedIds.has('left'))
    assert.isTrue(secondChild.embedIds.has('nested'))
    assert.isTrue(parent.embedIds.has('nested'))
  })
})

test.group('Context | state and embedStates', () => {
  test('default state and embedStates to empty null-prototype objects', ({ assert }) => {
    const ctx = new ContextFactory().create()

    assert.deepEqual(Object.keys(ctx.state), [])
    assert.isNull(Object.getPrototypeOf(ctx.state))
    assert.isUndefined(ctx.state.constructor)
    assert.deepEqual(Object.keys(ctx.embedStates), [])
    assert.isNull(Object.getPrototypeOf(ctx.embedStates))
    assert.isUndefined(ctx.embedStates.constructor)
  })

  test('accept state and embedStates directly without HTTP transport data', ({ assert }) => {
    const state = Object.assign(Object.create(null), { page: '2', status: ['paid', 'open'] })
    const embedStates = Object.assign(Object.create(null), {
      totals: Object.assign(Object.create(null), { currency: 'USD' }),
    })

    const ctx = new Context({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      isPublic: true,
      state,
      embedStates,
    })

    assert.isUndefined(ctx.http)
    assert.strictEqual(ctx.state, state)
    assert.strictEqual(ctx.embedStates, embedStates)
  })

  test('preserve embedStates by reference and slice child state by embedId across nested children', ({
    assert,
  }) => {
    const totalsState = Object.assign(Object.create(null), { currency: 'USD' })
    const linesState = Object.assign(Object.create(null), { page: '3' })
    const embedStates = Object.assign(Object.create(null), {
      totals: totalsState,
      lines: linesState,
    })
    const parent = new Context({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      isPublic: true,
      state: Object.assign(Object.create(null), { tab: 'overview' }),
      embedStates,
    })

    const totalsChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      isPublic: true,
      embedId: 'totals',
    })
    const linesGrandchild = totalsChild.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'lines',
      isPublic: true,
      embedId: 'lines',
    })

    assert.strictEqual(totalsChild.embedStates, embedStates)
    assert.strictEqual(totalsChild.state, totalsState)
    assert.strictEqual(linesGrandchild.embedStates, embedStates)
    assert.strictEqual(linesGrandchild.state, linesState)
    assert.equal(parent.state.tab, 'overview')
  })

  test('default child state to an empty null-prototype object when embedId has no slice', ({
    assert,
  }) => {
    const embedStates = {
      totals: { currency: 'USD' },
    }
    const parent = new Context({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      isPublic: true,
      state: { tab: 'overview' },
      embedStates,
    })

    const missingChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'summary',
      isPublic: true,
      embedId: 'summary',
    })
    const prototypeKeyChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'summary',
      isPublic: true,
      embedId: 'constructor',
    })

    assert.strictEqual(missingChild.embedStates, embedStates)
    assert.deepEqual(Object.keys(missingChild.state), [])
    assert.isNull(Object.getPrototypeOf(missingChild.state))
    assert.deepEqual(Object.keys(prototypeKeyChild.state), [])
    assert.isNull(Object.getPrototypeOf(prototypeKeyChild.state))
  })

  test('default child state to an empty null-prototype object when embedId is empty even if embedStates has an empty key', ({
    assert,
  }) => {
    const embedStates = Object.assign(Object.create(null), {
      '': Object.assign(Object.create(null), { currency: 'USD' }),
    }) as Record<string, Record<string, string>>
    const parent = new Context({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      isPublic: true,
      embedStates,
    })

    const emptyEmbedIdChild = parent.child({
      kind: 'zone',
      resource: 'invoices',
      name: 'summary',
      isPublic: true,
      embedId: '',
    })

    assert.strictEqual(emptyEmbedIdChild.embedStates, embedStates)
    assert.deepEqual(Object.keys(emptyEmbedIdChild.state), [])
    assert.isNull(Object.getPrototypeOf(emptyEmbedIdChild.state))
  })
})
