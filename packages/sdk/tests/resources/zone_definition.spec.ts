/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { defineResource } from '../../src/main.ts'
import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import { appOf, note, VERSION } from '../helpers/resources.ts'

test.group('ZoneDefinition', () => {
  test('give the zone node with its default ID in a success response', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('payments', ['id', 'year'])
      .use((ctx) => note(`Paid ${ctx.params.id} ${ctx.params.year}`))

    const response = await appOf(invoices).renderZone(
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

  test('give the zone node the ID of the header x-backlit-zone-id', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use(() => [note('Paid'), note('Due')])

    const response = await appOf(invoices).renderZone(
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

  test('give the default ID when the header x-backlit-zone-id is empty', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => note('Total'))

    const response = await appOf(invoices).renderZone(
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

  test('give the Backlit response that the handler returns', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use((ctx) => ctx.fail('Payments are offline', 503))

    const response = await appOf(invoices).renderZone(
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

  test('give the default ID of the zone for the values of its args', ({ assert }) => {
    const payments = defineResource('invoices').zone('payments', ['id'])

    assert.equal(payments.defaultIdFor(['7']), 'invoices_payments_7')
  })

  test('throw RuntimeException for a zone with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals')

    await assert.rejects(
      () =>
        appOf(invoices).renderZone(
          new ContextFactory().merge({ kind: 'zone', user: {} }).create(),
          {
            resource: 'invoices',
            zone: 'totals',
            args: [],
          }
        ),
      'The zone "invoices.totals" has no handler. Give it one with ".use()"'
    )
  })
})
