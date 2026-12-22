/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { blocks, defineResource } from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('Context helpers | success', () => {
  test('return a success response without content', async ({ assert }) => {
    assert.deepEqual(await new ContextFactory().merge({ kind: 'action' }).create().success(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('serialize a single block builder into a success response', async ({ assert }) => {
    assert.deepEqual(
      await new ContextFactory().merge({ kind: 'view' }).create().success(blocks.callout('Paid')),
      {
        backlit: packageJson.version,
        type: 'success',
        status: 200,
        content: [{ kind: 'callout', title: 'Paid' }],
      }
    )
  })

  test('serialize a list of block builders into a success response', async ({ assert }) => {
    assert.deepEqual(
      await new ContextFactory()
        .merge({ kind: 'view' })
        .create()
        .success([blocks.callout('Paid'), blocks.callout('Due')]),
      {
        backlit: packageJson.version,
        type: 'success',
        status: 200,
        content: [
          { kind: 'callout', title: 'Paid' },
          { kind: 'callout', title: 'Due' },
        ],
      }
    )
  })

  test('pass the context to each block builder when building a success response', async ({
    assert,
  }) => {
    const seenContexts: unknown[] = []
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    await ctx.success([
      new NoteBlockBuilder('First', async (builderCtx) => {
        seenContexts.push(builderCtx)
      }),
      new NoteBlockBuilder('Second', async (builderCtx) => {
        seenContexts.push(builderCtx)
      }),
    ])

    assert.deepEqual(seenContexts, [ctx, ctx])
  })

  test('serialize sibling block builders concurrently', async ({ assert }) => {
    const secondStarted = Promise.withResolvers<void>()
    const order: string[] = []
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    const response = await ctx.success([
      new NoteBlockBuilder('First', async () => {
        order.push('first:start')
        await secondStarted.promise
        order.push('first:end')
      }),
      new NoteBlockBuilder('Second', async () => {
        order.push('second:start')
        secondStarted.resolve()
        order.push('second:end')
      }),
    ])

    assert.deepEqual(order, ['first:start', 'second:start', 'second:end', 'first:end'])
    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        { kind: 'note', title: 'First' },
        { kind: 'note', title: 'Second' },
      ],
    })
  })
})

test.group('Context helpers | redirect', () => {
  test('redirect to a view with the supplied arguments', ({ assert }) => {
    const show = defineResource('invoices')
      .view('show', ['id'])
      .use(() => blocks.callout('Invoice'))

    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().redirect(show, ['7']),
      {
        backlit: packageJson.version,
        type: 'redirect',
        status: 200,
        to: { resource: 'invoices', view: 'show', args: ['7'] },
      }
    )
  })

  test('redirect to a parameterless view without arguments', ({ assert }) => {
    const index = defineResource('invoices')
      .view('index')
      .use(() => blocks.callout('Invoices'))

    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().redirect(index), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'index', args: [] },
    })
  })

  test('redirect to a URL', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory()
        .merge({ kind: 'action' })
        .create()
        .redirect({ url: 'https://example.com/billing' }),
      {
        backlit: packageJson.version,
        type: 'redirect',
        status: 200,
        to: { url: 'https://example.com/billing' },
      }
    )
  })
})

test.group('Context helpers | errors', () => {
  test('return 404 with the default message "Not found"', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'view' }).create().notFound(), {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Not found',
    })
  })

  test('return 404 with a custom message', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory().merge({ kind: 'view' }).create().notFound('Invoice not found'),
      {
        backlit: packageJson.version,
        type: 'error',
        status: 404,
        message: 'Invoice not found',
      }
    )
  })

  test('default to status 400 for an error', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().fail('The invoice is locked'),
      {
        backlit: packageJson.version,
        type: 'error',
        status: 400,
        message: 'The invoice is locked',
      }
    )
  })

  test('return an error with the supplied status', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory()
        .merge({ kind: 'action' })
        .create()
        .fail('The invoice is already paid', 409),
      {
        backlit: packageJson.version,
        type: 'error',
        status: 409,
        message: 'The invoice is already paid',
      }
    )
  })
})

test.group('Context helpers | refresh', () => {
  test('request a page refresh', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refresh(), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
    })
  })

  test('request an enclosing zone refresh', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refreshCurrentZone(), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
      scope: 'zone',
    })
  })

  test('request a zone refresh by address with arguments', ({ assert }) => {
    const payments = defineResource('invoices')
      .zone('payments', ['id'])
      .use(() => blocks.callout('Payments'))

    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().refreshZone(payments, ['7']),
      {
        backlit: packageJson.version,
        type: 'refresh',
        status: 200,
        zones: [{ resource: 'invoices', zone: 'payments', args: ['7'] }],
      }
    )
  })

  test('omit args when requesting a refresh for a parameterless zone', ({ assert }) => {
    const totals = defineResource('invoices')
      .zone('totals')
      .use(() => blocks.callout('Totals'))

    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refreshZone(totals), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
      zones: [{ resource: 'invoices', zone: 'totals' }],
    })
  })
})
