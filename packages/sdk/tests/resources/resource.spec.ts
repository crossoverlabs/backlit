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

import { defineResource } from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import { appOf, note, VERSION } from '../helpers/resources.ts'

test.group('Resource | definitions', () => {
  test('give a resource with its name and no definition', ({ assert }) => {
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

  test('find each view, zone and action by its name, or fail', ({ assert }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id'])
    const totals = invoices.zone('totals')
    const approve = invoices.action('approve', ['id'])

    assert.strictEqual(invoices.findViewOrFail('show'), show)
    assert.strictEqual(invoices.findZoneOrFail('totals'), totals)
    assert.strictEqual(invoices.findActionOrFail('approve'), approve)
  })

  test('throw InvalidArgumentsException for a view, a zone or an action that the resource does not define', ({
    assert,
  }) => {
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

  test('give the same name to a view, a zone and an action of one resource', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('payments')
    invoices.zone('payments')
    invoices.action('payments')

    assert.isNotNull(invoices.findView('payments'))
    assert.isNotNull(invoices.findZone('payments'))
    assert.isNotNull(invoices.findAction('payments'))
  })

  test('refuse a second view with the same name', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id'])

    assert.throws(
      () => invoices.view('show'),
      'Cannot define the view "show" twice in the resource "invoices". Give each view of a resource its own name'
    )
  })

  test('refuse a second zone with the same name', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals')

    assert.throws(
      () => invoices.zone('totals'),
      'Cannot define the zone "totals" twice in the resource "invoices". Give each zone of a resource its own name'
    )
  })

  test('refuse a second action with the same name', ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('approve')

    assert.throws(
      () => invoices.action('approve'),
      'Cannot define the action "approve" twice in the resource "invoices". Give each action of a resource its own name'
    )
  })

  test('throw InvalidArgumentsException for a second definition with the same name', ({
    assert,
  }) => {
    assert.plan(1)
    const invoices = defineResource('invoices')
    invoices.view('index')

    try {
      invoices.view('index')
    } catch (error) {
      assert.equal((error as Error).name, 'InvalidArgumentsException')
    }
  })
})

test.group('Resource | access', () => {
  test('refuse a guest on a view that is not public', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('index').use(() => note('Invoices'))

    const response = await appOf(invoices).renderView(
      new ContextFactory().merge({ kind: 'view' }).create(),
      {
        resource: 'invoices',
        view: 'index',
        args: [],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 401,
      message: 'Sign in to see this view',
    })
  })

  test('run a public view, zone and action for a guest', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('pricing')
      .public()
      .use(() => note('Pricing'))
    invoices
      .zone('rates')
      .public()
      .use(() => note('Rates'))
    invoices
      .action('subscribe')
      .public()
      .use(() => undefined)
    const app = appOf(invoices)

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

  test('give a 404 for an address whose count of args differs from the params', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => note(ctx.params.id))

    const response = await appOf(invoices).renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'show',
        args: [],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 404,
      message: 'Unknown view "invoices.show"',
    })
  })
})
