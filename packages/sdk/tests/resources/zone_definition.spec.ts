/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { RuntimeException } from '@poppinss/exception'

import { blocks, defineApp, defineResource } from '../../src/main.ts'
import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('ZoneDefinition', () => {
  test('return the zone node with its default ID in a success response', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('payments', ['id', 'year'])
      .use((ctx) => blocks.callout(`Paid ${ctx.params.id} ${ctx.params.year}`))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7', '2026'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'zone', args: ['7', '2026'], user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          id: 'invoices_payments_7_2026',
          address: { resource: 'invoices', zone: 'payments', args: ['7', '2026'] },
          slots: { content: [{ kind: 'callout', title: 'Paid 7 2026' }] },
        },
      ],
    })
  })

  test('use the x-backlit-zone-id header as the zone ID', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use(() => [blocks.callout('Paid'), blocks.callout('Due')])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'zone',
          args: ['7'],
          user: {},
          http: new HttpDataFactory()
            .merge({ headers: new Headers({ 'x-backlit-zone-id': 'sidebar-payments' }) })
            .create(),
        })
        .create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          id: 'sidebar-payments',
          address: { resource: 'invoices', zone: 'payments', args: ['7'] },
          slots: {
            content: [
              { kind: 'callout', title: 'Paid' },
              { kind: 'callout', title: 'Due' },
            ],
          },
        },
      ],
    })
  })

  test('pass the request context to each block builder when serializing zone content', async ({
    assert,
  }) => {
    const seenContexts: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => [
      new NoteBlockBuilder('First', (ctx) => {
        seenContexts.push(ctx)
      }),
      new NoteBlockBuilder('Second', (ctx) => {
        seenContexts.push(ctx)
      }),
    ])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const ctx = new ContextFactory().merge({ kind: 'zone', user: {} }).create()

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })
    await resolved?.execute(ctx)

    assert.deepEqual(seenContexts, [ctx, ctx])
  })

  test('fall back to the default ID when x-backlit-zone-id is empty', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => blocks.callout('Total'))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'zone',
          user: {},
          http: new HttpDataFactory()
            .merge({ headers: new Headers({ 'x-backlit-zone-id': '' }) })
            .create(),
        })
        .create()
    )

    assert.equal((response as { content: { id: string }[] }).content[0]?.id, 'invoices_totals')
  })

  test('preserve the response returned by the handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use((ctx) => ctx.fail('Payments are offline', 503))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'zone', args: ['7', '2026'], user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 503,
      message: 'Payments are offline',
    })
  })

  test('derive the default zone ID from the supplied arguments', ({ assert }) => {
    const payments = defineResource('invoices')
      .zone('payments', ['id'])
      .use(() => blocks.callout('Payments'))

    assert.equal(payments.defaultIdFor(['7']), 'invoices_payments_7')
  })

  test('throw RuntimeException for a zone with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals')
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })
    await assert.rejects(
      async () =>
        resolved?.execute(new ContextFactory().merge({ kind: 'zone', user: {} }).create()),
      RuntimeException,
      'The zone "invoices.totals" has no handler. Register a handler with .use()'
    )
  })
})
