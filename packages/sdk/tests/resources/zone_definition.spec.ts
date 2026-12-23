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

import {
  blocks,
  defineApp,
  defineResource,
  HttpException,
  NotFoundException,
  responseBuilder,
  type ZoneContext,
  type ZoneHandler,
} from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('ZoneDefinition', () => {
  test('return the zone node without an id in a success response', async ({ assert }) => {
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
      new ContextFactory()
        .merge({
          kind: 'zone',
          resource: 'invoices',
          name: 'payments',
          args: ['7', '2026'],
          user: {},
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
          address: { resource: 'invoices', zone: 'payments', args: ['7', '2026'] },
          slots: { content: [{ kind: 'callout', title: 'Paid 7 2026' }] },
        },
      ],
    })
  })

  test('omit address.args when the zone has no arguments', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => [blocks.callout('Paid'), blocks.callout('Due')])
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
        .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
        .create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals' },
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

  test('return an empty zone node when the zone handler returns an empty list', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => [])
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
        .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
        .create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals' },
          slots: { content: [] },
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
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })
    await resolved?.execute(ctx)

    assert.deepEqual(seenContexts, [ctx, ctx])
  })

  test('serialize sibling block builders concurrently', async ({ assert }) => {
    const secondStarted = Promise.withResolvers<void>()
    const order: string[] = []
    const invoices = defineResource('invoices')
    invoices.zone('totals').use(() => [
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
        .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
        .create()
    )

    assert.deepEqual(order, ['first:start', 'second:start', 'second:end', 'first:end'])
    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals' },
          slots: {
            content: [
              { kind: 'note', title: 'First' },
              { kind: 'note', title: 'Second' },
            ],
          },
        },
      ],
    })
  })

  test('propagate HttpException thrown by ctx.fail in a zone handler', async ({ assert }) => {
    assert.plan(3)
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

    try {
      await resolved?.execute(
        new ContextFactory()
          .merge({ kind: 'zone', resource: 'invoices', name: 'payments', args: ['7'], user: {} })
          .create()
      )
    } catch (error) {
      assert.instanceOf(error, HttpException)
      assert.equal((error as HttpException).status, 503)
      assert.equal((error as HttpException).message, 'Payments are offline')
    }
  })

  test('propagate NotFoundException thrown by an embedded zone', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const inner = invoices.zone('inner').use((ctx) => ctx.notFound('Inner missing'))
    invoices.zone('outer').use(() => blocks.embed(inner))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'outer',
      args: [],
    })

    await assert.rejects(
      async () =>
        resolved?.execute(
          new ContextFactory()
            .merge({ kind: 'zone', resource: 'invoices', name: 'outer', user: {} })
            .create()
        ),
      NotFoundException,
      'Inner missing'
    )
  })

  test('reject a disallowed redirect response returned by a zone handler at runtime', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('totals')
      .use((() => responseBuilder.redirectToUrl('https://example.com')) as unknown as ZoneHandler<
        []
      >)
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
        resolved?.execute(
          new ContextFactory()
            .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
            .create()
        ),
      RuntimeException,
      'The zone "invoices.totals" cannot return a "redirect" response'
    )
  })

  test('reject executing a zone already tracked on ctx.zonesReference', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()
    ctx.zonesReference.track('invoices', 'totals')

    await assert.rejects(
      async () => totals.execute(ctx as unknown as ZoneContext<[]>),
      RuntimeException,
      'Circular zone embed detected for "invoices.totals" (invoices.totals -> invoices.totals). Remove the cycle between embedded zones'
    )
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
        resolved?.execute(
          new ContextFactory()
            .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
            .create()
        ),
      RuntimeException,
      'The zone "invoices.totals" has no handler. Register a handler with .use()'
    )
  })
})
