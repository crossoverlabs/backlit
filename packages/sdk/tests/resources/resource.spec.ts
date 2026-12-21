/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { InvalidArgumentsException } from '@poppinss/exception'
import { test } from '@japa/runner'

import { defineApp, defineResource } from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('Resource | definitions', () => {
  test('create a named resource with no views, zones or actions', ({ assert }) => {
    const invoices = defineResource('invoices')

    assert.equal(invoices.name, 'invoices')
    assert.isNull(invoices.findView('index'))
    assert.isNull(invoices.findZone('totals'))
    assert.isNull(invoices.findAction('approve'))
  })

  test('find each view, zone and action by its name', ({ assert }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id']).use(() => ({ kind: 'note', title: 'Invoice' }))
    const totals = invoices
      .zone('totals')
      .public()
      .use(() => ({ kind: 'note', title: 'Totals' }))
    const approve = invoices.action('approve', ['id']).use(() => undefined)

    assert.strictEqual(invoices.findView('show'), show)
    assert.strictEqual(invoices.findZone('totals'), totals)
    assert.strictEqual(invoices.findAction('approve'), approve)
  })

  test('allow a view, a zone and an action to share a name', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('payments').use(() => ({ kind: 'note', title: 'Payments' }))
    invoices.zone('payments').use(() => ({ kind: 'note', title: 'Payments' }))
    invoices.action('payments').use(() => undefined)

    assert.isNotNull(invoices.findView('payments'))
    assert.isNotNull(invoices.findZone('payments'))
    assert.isNotNull(invoices.findAction('payments'))
  })

  test('reject duplicate view names', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use(() => ({ kind: 'note', title: 'Invoice' }))

    assert.throws(
      () => invoices.view('show'),
      InvalidArgumentsException,
      'Cannot define the view "show" twice in the resource "invoices". Choose a unique name for each view in this resource'
    )
  })

  test('reject duplicate zone names', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => ({ kind: 'note', title: 'Totals' }))

    assert.throws(
      () => invoices.zone('totals'),
      InvalidArgumentsException,
      'Cannot define the zone "totals" twice in the resource "invoices". Choose a unique name for each zone in this resource'
    )
  })

  test('reject duplicate action names', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('approve').use(() => undefined)

    assert.throws(
      () => invoices.action('approve'),
      InvalidArgumentsException,
      'Cannot define the action "approve" twice in the resource "invoices". Choose a unique name for each action in this resource'
    )
  })
})

test.group('Resource | access', () => {
  test('deny guests access to a private view', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('index').use(() => ({ kind: 'note', title: 'Invoices' }))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const response = await resolved?.execute(new ContextFactory().merge({ kind: 'view' }).create())

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to see this view',
    })
  })

  test('allow guests to run public views, zones and actions', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('pricing')
      .public()
      .use(() => ({ kind: 'note', title: 'Pricing' }))
    invoices
      .zone('rates')
      .public()
      .use(() => ({ kind: 'note', title: 'Rates' }))
    invoices
      .action('subscribe')
      .public()
      .use(() => {})
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolvedView = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'pricing',
      args: [],
    })
    const resolvedZone = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'rates',
      args: [],
    })
    const resolvedAction = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'subscribe',
      args: [],
    })
    const view = await resolvedView?.execute(new ContextFactory().merge({ kind: 'view' }).create())
    const zone = await resolvedZone?.execute(new ContextFactory().merge({ kind: 'zone' }).create())
    const action = await resolvedAction?.execute(
      new ContextFactory().merge({ kind: 'action' }).create(),
      undefined
    )

    assert.equal((view as { type: string }).type, 'success')
    assert.equal((zone as { type: string }).type, 'success')
    assert.equal((action as { type: string }).type, 'success')
  })

  test('return null when the argument count differs from the parameter count', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => ({ kind: 'note', title: ctx.params.id }))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    assert.isNull(await app.resolve({ kind: 'view', resource: 'invoices', name: 'show', args: [] }))
    assert.isNull(
      await app.resolve({ kind: 'view', resource: 'invoices', name: 'show', args: ['7', '8'] })
    )
  })

  test('keep undeclared parameters undefined and preserve __proto__ parameters', async ({
    assert,
  }) => {
    const inheritedValues: unknown[] = []
    const paramEntries: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .view('show', ['id'])
      .public()
      .use((ctx) => {
        const params = ctx.params as Record<string, unknown>
        inheritedValues.push(params.constructor, params.toString)
        return { kind: 'note', title: ctx.params.id }
      })
    invoices
      .view('proto', ['__proto__'])
      .public()
      .use((ctx) => {
        paramEntries.push(...Object.entries(ctx.params))
        return { kind: 'note', title: ctx.args[0] }
      })
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolvedShow = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['7'],
    })
    const resolvedProto = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'proto',
      args: ['7'],
    })
    await resolvedShow?.execute(new ContextFactory().create())
    await resolvedProto?.execute(new ContextFactory().create())

    assert.deepEqual(inheritedValues, [undefined, undefined])
    assert.deepEqual(paramEntries, [['__proto__', '7']])
  })
})
