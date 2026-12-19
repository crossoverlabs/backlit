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
    const show = invoices.view('show', ['id'])
    const totals = invoices.zone('totals').public()
    const approve = invoices.action('approve', ['id'])

    assert.strictEqual(invoices.findView('show'), show)
    assert.strictEqual(invoices.findZone('totals'), totals)
    assert.strictEqual(invoices.findAction('approve'), approve)
  })

  test('look up views, zones and actions by name with the OrFail methods', ({ assert }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id'])
    const totals = invoices.zone('totals')
    const approve = invoices.action('approve', ['id'])

    assert.strictEqual(invoices.findViewOrFail('show'), show)
    assert.strictEqual(invoices.findZoneOrFail('totals'), totals)
    assert.strictEqual(invoices.findActionOrFail('approve'), approve)
  })

  test('throw InvalidArgumentsException for an unknown view, zone or action', ({ assert }) => {
    const invoices = defineResource('invoices')

    assert.throws(
      () => invoices.findViewOrFail('show'),
      InvalidArgumentsException,
      'Cannot find the view "show" in the resource "invoices". Define it with ".view()"'
    )
    assert.throws(
      () => invoices.findZoneOrFail('totals'),
      InvalidArgumentsException,
      'Cannot find the zone "totals" in the resource "invoices". Define it with ".zone()"'
    )
    assert.throws(
      () => invoices.findActionOrFail('approve'),
      InvalidArgumentsException,
      'Cannot find the action "approve" in the resource "invoices". Define it with ".action()"'
    )
  })

  test('allow a view, a zone and an action to share a name', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('payments')
    invoices.zone('payments')
    invoices.action('payments')

    assert.isNotNull(invoices.findView('payments'))
    assert.isNotNull(invoices.findZone('payments'))
    assert.isNotNull(invoices.findAction('payments'))
  })

  test('reject duplicate view names', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id'])

    assert.throws(
      () => invoices.view('show'),
      InvalidArgumentsException,
      'Cannot define the view "show" twice in the resource "invoices". Choose a unique name for each view in this resource'
    )
  })

  test('reject duplicate zone names', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals')

    assert.throws(
      () => invoices.zone('totals'),
      InvalidArgumentsException,
      'Cannot define the zone "totals" twice in the resource "invoices". Choose a unique name for each zone in this resource'
    )
  })

  test('reject duplicate action names', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('approve')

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

    const response = await app.renderView(new ContextFactory().merge({ kind: 'view' }).create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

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
      .use(() => undefined)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const view = await app.renderView(new ContextFactory().merge({ kind: 'view' }).create(), {
      resource: 'invoices',
      view: 'pricing',
      args: [],
    })
    const zone = await app.renderZone(new ContextFactory().merge({ kind: 'zone' }).create(), {
      resource: 'invoices',
      zone: 'rates',
      args: [],
    })
    const action = await app.invokeAction(
      new ContextFactory().merge({ kind: 'action' }).create(),
      { resource: 'invoices', action: 'subscribe', args: [] },
      undefined
    )

    assert.equal((view as { type: string }).type, 'success')
    assert.equal((zone as { type: string }).type, 'success')
    assert.equal((action as { type: string }).type, 'success')
  })

  test('return 404 when the argument count differs from the parameter count', async ({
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

    const response = await app.renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'show',
        args: [],
      }
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Unknown view "invoices.show"',
    })
  })
})
