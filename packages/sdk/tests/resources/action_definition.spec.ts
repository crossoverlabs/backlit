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
import * as z from 'zod'

import { defineApp, defineResource } from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('ActionDefinition', () => {
  test('pass the validated input to the handler', async ({ assert }) => {
    const inputs: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.action('approve', ['id'], z.object({ note: z.string().trim() })).use((_ctx, input) => {
      inputs.push(input)
      return undefined
    })
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })
    await resolved?.execute(new ContextFactory().merge({ kind: 'action', user: {} }).create(), {
      note: '  Paid  ',
      ignored: true,
    })

    assert.deepEqual(inputs, [{ note: 'Paid' }])
  })

  test('return 422 with validation messages grouped by field', async ({ assert }) => {
    const handlerCalls: string[] = []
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
        handlerCalls.push('handler')
        return undefined
      })
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { note: 'ok', lines: [{ amount: 10 }, { amount: 'ten' }] }
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      fields: {
        'note': ['Write at least 3 characters'],
        'lines.1.amount': ['Give a number'],
      },
    })
    assert.deepEqual(handlerCalls, [])
  })

  test('use each object segment’s key to build the field path', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const schema = {
      '~standard': {
        version: 1 as const,
        vendor: 'tests',
        validate: () => ({
          issues: [
            { message: 'Give a number', path: [{ key: 'lines' }, { key: 1 }, { key: 'amount' }] },
          ],
        }),
      },
    }
    invoices.action('approve', [], schema).use(() => undefined)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { lines: [] }
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      fields: { 'lines.1.amount': ['Give a number'] },
    })
  })

  test('preserve the order of validation messages for each field', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .action(
        'approve',
        [],
        z.object({
          note: z
            .string()
            .min(3, 'Write at least 3 characters')
            .regex(/^[A-Z]/, 'Start with a capital letter'),
        })
      )
      .use(() => undefined)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { note: 'ok' }
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      fields: { note: ['Write at least 3 characters', 'Start with a capital letter'] },
    })
  })

  test('use an empty path for errors that apply to the entire input', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .action('approve', [], z.object({ note: z.string() }, 'Send an object'))
      .use(() => undefined)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      'not an object'
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      fields: { '': ['Send an object'] },
    })
  })

  test('pass the input unchanged when the action has no schema', async ({ assert }) => {
    const inputs: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.action('archive', ['id']).use((_ctx, input) => {
      inputs.push(input)
      return undefined
    })
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'archive',
      args: ['7'],
    })
    await resolved?.execute(new ContextFactory().merge({ kind: 'action', user: {} }).create(), {
      reason: 'duplicate',
    })

    assert.deepEqual(inputs, [{ reason: 'duplicate' }])
  })

  test('return success when the handler returns nothing', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('archive', ['id']).use(async () => undefined)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'archive',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      undefined
    )

    assert.deepEqual(response, { backlit: packageJson.version, type: 'success', status: 200 })
  })

  test('preserve the response returned by the handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const show = invoices
      .view('show', ['id'])
      .use((ctx) => ({ kind: 'note', title: `Invoice ${ctx.params.id}` }))
    invoices.action('approve', ['id']).use((ctx) => ctx.redirect(show, [ctx.params.id]))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      undefined
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'show', args: ['7'] },
    })
  })

  test('throw RuntimeException for an action with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.action('approve')
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: [],
    })
    await assert.rejects(
      async () =>
        resolved?.execute(
          new ContextFactory().merge({ kind: 'action', user: {} }).create(),
          undefined
        ),
      RuntimeException,
      'The action "invoices.approve" has no handler. Register a handler with .use()'
    )
  })

  test('group validation errors on prototype-colliding field names safely', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .action(
        'update',
        [],
        z.object({
          toString: z.string(),
          constructor: z.string(),
        })
      )
      .use(() => undefined)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'update',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { toString: 123, constructor: 456 }
    )

    assert.equal((response as { status: number }).status, 422)
    const fields = (response as { fields: Record<string, string[]> }).fields
    assert.isArray(fields.toString)
    assert.isArray(fields.constructor)
  })
})
