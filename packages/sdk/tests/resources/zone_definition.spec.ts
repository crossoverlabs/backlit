/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { App, defineResource } from '../../src/main.ts'
import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import { ResourceMapResolver } from '../../src/resources/resource_map_resolver.ts'
import { note, VERSION } from '../helpers/resources.ts'

test.group('ZoneDefinition', () => {
  test('return the zone node with its default ID in a success response', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('payments', ['id', 'year'])
      .use((ctx) => note(`Paid ${ctx.params.id} ${ctx.params.year}`))
    const resolver = new ResourceMapResolver({ invoices: async () => ({ default: invoices }) })
    const app = new App(resolver)

    const response = await app.renderZone(
      new ContextFactory().merge({ kind: 'zone', user: {} }).create(),
      {
        resource: 'invoices',
        zone: 'payments',
        args: ['7', '2026'],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          id: 'invoices_payments_7_2026',
          address: { resource: 'invoices', zone: 'payments', args: ['7', '2026'] },
          slots: { content: [{ kind: 'note', title: 'Paid 7 2026' }] },
        },
      ],
    })
  })

  test('use the x-backlit-zone-id header as the zone ID', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use(() => [note('Paid'), note('Due')])
    const resolver = new ResourceMapResolver({ invoices: async () => ({ default: invoices }) })
    const app = new App(resolver)

    const response = await app.renderZone(
      new ContextFactory()
        .merge({
          kind: 'zone',
          user: {},
          http: new HttpDataFactory()
            .merge({ headers: new Headers({ 'x-backlit-zone-id': 'sidebar-payments' }) })
            .create(),
        })
        .create(),
      { resource: 'invoices', zone: 'payments', args: ['7'] }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          id: 'sidebar-payments',
          address: { resource: 'invoices', zone: 'payments', args: ['7'] },
          slots: {
            content: [
              { kind: 'note', title: 'Paid' },
              { kind: 'note', title: 'Due' },
            ],
          },
        },
      ],
    })
  })

  test('fall back to the default ID when x-backlit-zone-id is empty', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => note('Total'))
    const resolver = new ResourceMapResolver({ invoices: async () => ({ default: invoices }) })
    const app = new App(resolver)

    const response = await app.renderZone(
      new ContextFactory()
        .merge({
          kind: 'zone',
          user: {},
          http: new HttpDataFactory()
            .merge({ headers: new Headers({ 'x-backlit-zone-id': '' }) })
            .create(),
        })
        .create(),
      { resource: 'invoices', zone: 'totals', args: [] }
    )

    assert.equal((response as { content: { id: string }[] }).content[0]?.id, 'invoices_totals')
  })

  test('preserve the response returned by the handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use((ctx) => ctx.fail('Payments are offline', 503))
    const resolver = new ResourceMapResolver({ invoices: async () => ({ default: invoices }) })
    const app = new App(resolver)

    const response = await app.renderZone(
      new ContextFactory().merge({ kind: 'zone', user: {} }).create(),
      {
        resource: 'invoices',
        zone: 'payments',
        args: ['7'],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 503,
      message: 'Payments are offline',
    })
  })

  test('derive the default zone ID from the supplied arguments', ({ assert }) => {
    const payments = defineResource('invoices').zone('payments', ['id'])

    assert.equal(payments.defaultIdFor(['7']), 'invoices_payments_7')
  })

  test('throw RuntimeException for a zone with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals')
    const resolver = new ResourceMapResolver({ invoices: async () => ({ default: invoices }) })
    const app = new App(resolver)

    await assert.rejects(
      () =>
        app.renderZone(new ContextFactory().merge({ kind: 'zone', user: {} }).create(), {
          resource: 'invoices',
          zone: 'totals',
          args: [],
        }),
      'The zone "invoices.totals" has no handler. Register a handler with .use()'
    )
  })
})
