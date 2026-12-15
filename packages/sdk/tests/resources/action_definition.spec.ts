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
import { ContextFactory } from '../../src/factories/main.ts'
import { appOf, schemaWithIssues, VERSION } from '../helpers/resources.ts'

test.group('ActionDefinition', () => {
  test('give the handler the output of its schema as the input', async ({ assert }) => {
    const inputs: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.action('approve', ['id'], z.object({ note: z.string().trim() })).use((_ctx, input) => {
      inputs.push(input)
      return undefined
    })

    await appOf(invoices).invokeAction(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { resource: 'invoices', action: 'archive', args: ['7'] },
      { reason: 'duplicate' }
    )

    assert.deepEqual(inputs, [{ reason: 'duplicate' }])
  })

  test('give success when the handler returns nothing', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('archive', ['id']).use(async () => undefined)

    const response = await appOf(invoices).invokeAction(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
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
          new ContextFactory().merge({ kind: 'action', user: {} }).create(),
          { resource: 'invoices', action: 'approve', args: [] },
          undefined
        ),
      'The action "invoices.approve" has no handler. Give it one with ".use()"'
    )
  })
})
