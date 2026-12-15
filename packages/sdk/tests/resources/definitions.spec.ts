/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import * as z from 'zod'

import { defineResource } from '../../src/main.ts'
import {
  appOf,
  contextOf,
  httpDataOf,
  note,
  schemaWithIssues,
  VERSION,
} from '../helpers/resources.ts'

test.group('ViewDefinition', () => {
  test('wrap one node of the handler in a success response with content', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => note(`Invoice ${ctx.params.id}`))

    const response = await appOf(invoices).renderView(contextOf('view'), {
      resource: 'invoices',
      view: 'show',
      args: ['7'],
    })

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoice 7' }],
    })
  })

  test('wrap a list of nodes of the handler in a success response with content', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('index').use(async () => [note('Paid'), note('Due')])

    const response = await appOf(invoices).renderView(contextOf('view'), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [
        { kind: 'note', title: 'Paid' },
        { kind: 'note', title: 'Due' },
      ],
    })
  })

  test('give the Backlit response that the handler returns', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => ctx.notFound(`No invoice ${ctx.params.id}`))

    const response = await appOf(invoices).renderView(contextOf('view'), {
      resource: 'invoices',
      view: 'show',
      args: ['9'],
    })

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 404,
      message: 'No invoice 9',
    })
  })

  test('run the handler of the last .use()', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .use(() => note('First'))
      .use(() => note('Second'))

    const response = await appOf(invoices).renderView(contextOf('view'), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Second' }],
    })
  })

  test('throw RuntimeException for a view with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('index')

    await assert.rejects(
      () =>
        appOf(invoices).renderView(contextOf('view'), {
          resource: 'invoices',
          view: 'index',
          args: [],
        }),
      'The view "invoices.index" has no handler. Give it one with ".use()"'
    )
  })
})

test.group('ZoneDefinition', () => {
  test('give the zone node with its default ID in a success response', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('payments', ['id', 'year'])
      .use((ctx) => note(`Paid ${ctx.params.id} ${ctx.params.year}`))

    const response = await appOf(invoices).renderZone(contextOf('zone'), {
      resource: 'invoices',
      zone: 'payments',
      args: ['7', '2026'],
    })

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
      contextOf('zone', { http: httpDataOf({ 'x-backlit-zone-id': 'sidebar-payments' }) }),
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
      contextOf('zone', { http: httpDataOf({ 'x-backlit-zone-id': '' }) }),
      { resource: 'invoices', zone: 'totals', args: [] }
    )

    assert.equal((response as { content: { id: string }[] }).content[0]?.id, 'invoices_totals')
  })

  test('give the Backlit response that the handler returns', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('payments', ['id']).use((ctx) => ctx.fail('Payments are offline', 503))

    const response = await appOf(invoices).renderZone(contextOf('zone'), {
      resource: 'invoices',
      zone: 'payments',
      args: ['7'],
    })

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
        appOf(invoices).renderZone(contextOf('zone'), {
          resource: 'invoices',
          zone: 'totals',
          args: [],
        }),
      'The zone "invoices.totals" has no handler. Give it one with ".use()"'
    )
  })
})

test.group('ActionDefinition', () => {
  test('give the handler the output of its schema as the input', async ({ assert }) => {
    const inputs: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.action('approve', ['id'], z.object({ note: z.string().trim() })).use((_ctx, input) => {
      inputs.push(input)
      return undefined
    })

    await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      { note: '  Paid  ', ignored: true }
    )

    assert.deepEqual(inputs, [{ note: 'Paid' }])
  })

  test('give a 422 with the messages of each field when the input fails its schema', async ({
    assert,
  }) => {
    const ran: string[] = []
    const invoices = defineResource('invoices')
    invoices
      .action(
        'approve',
        ['id'],
        z.object({
          note: z.string().min(3, 'Write at least 3 characters'),
          lines: z.array(z.object({ amount: z.number('Give a number') })),
        })
      )
      .use(() => {
        ran.push('handler')
        return undefined
      })

    const response = await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      { note: 'ok', lines: [{ amount: 10 }, { amount: 'ten' }] }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 422,
      fields: {
        'note': ['Write at least 3 characters'],
        'lines.1.amount': ['Give a number'],
      },
    })
    assert.deepEqual(ran, [])
  })

  test('key an issue by the key of each object segment of its path', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .action(
        'approve',
        [],
        schemaWithIssues([
          { message: 'Give a number', path: [{ key: 'lines' }, { key: 1 }, { key: 'amount' }] },
        ])
      )
      .use(() => undefined)

    const response = await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'approve', args: [] },
      { lines: [] }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 422,
      fields: { 'lines.1.amount': ['Give a number'] },
    })
  })

  test('give each message of one field in the order of its issues', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .action(
        'approve',
        [],
        schemaWithIssues([
          { message: 'Write at least 3 characters', path: ['note'] },
          { message: 'Start with a capital letter', path: ['note'] },
        ])
      )
      .use(() => undefined)

    const response = await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'approve', args: [] },
      { note: 'ok' }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 422,
      fields: { note: ['Write at least 3 characters', 'Start with a capital letter'] },
    })
  })

  test('key an issue of the whole input with an empty path', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .action('approve', [], z.object({ note: z.string() }, 'Send an object'))
      .use(() => undefined)

    const response = await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'approve', args: [] },
      'not an object'
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 422,
      fields: { '': ['Send an object'] },
    })
  })

  test('give the handler the input as the client sent it with no schema', async ({ assert }) => {
    const inputs: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.action('archive', ['id']).use((_ctx, input) => {
      inputs.push(input)
      return undefined
    })

    await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'archive', args: ['7'] },
      { reason: 'duplicate' }
    )

    assert.deepEqual(inputs, [{ reason: 'duplicate' }])
  })

  test('give success when the handler returns nothing', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('archive', ['id']).use(async () => undefined)

    const response = await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'archive', args: ['7'] },
      undefined
    )

    assert.deepEqual(response, { backlit: VERSION, type: 'success', status: 200 })
  })

  test('give the Backlit response that the handler returns', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const show = invoices.view('show', ['id'])
    invoices.action('approve', ['id']).use((ctx) => ctx.redirect(show, [ctx.params.id]))

    const response = await appOf(invoices).invokeAction(
      contextOf('action'),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      undefined
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'show', args: ['7'] },
    })
  })

  test('throw RuntimeException for an action with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('approve')

    await assert.rejects(
      () =>
        appOf(invoices).invokeAction(
          contextOf('action'),
          { resource: 'invoices', action: 'approve', args: [] },
          undefined
        ),
      'The action "invoices.approve" has no handler. Give it one with ".use()"'
    )
  })
})
