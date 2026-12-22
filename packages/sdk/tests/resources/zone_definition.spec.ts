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

import { blocks, defineApp, defineResource, type HandlerContext } from '../../src/main.ts'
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
      new ContextFactory().merge({ kind: 'zone', args: ['7', '2026'], user: {} }).create()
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
      new ContextFactory().merge({ kind: 'zone', user: {} }).create()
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
      new ContextFactory().merge({ kind: 'zone', user: {} }).create()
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

  test('wrap an explicit ctx.success response in a zone node inside a success response', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('payments', ['id'])
      .use((ctx) => ctx.success(blocks.callout(`Explicit ${ctx.params.id}`)))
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
      new ContextFactory().merge({ kind: 'zone', args: ['7'], user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['7'] },
          slots: { content: [{ kind: 'callout', title: 'Explicit 7' }] },
        },
      ],
    })
  })

  test('wrap an empty ctx.success response in an empty zone node inside a success response', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.zone('totals').use((ctx) => ctx.success())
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
      new ContextFactory().merge({ kind: 'zone', user: {} }).create()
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
      new ContextFactory().merge({ kind: 'zone', args: ['7'], user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 503,
      message: 'Payments are offline',
    })
  })

  test('bubble a non-success response from an embedded zone', async ({ assert }) => {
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
    const response = await resolved?.execute(
      new ContextFactory()
        .merge({ kind: 'zone', resource: 'invoices', name: 'outer', user: {} })
        .create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Inner missing',
    })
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

test.group('ZoneDefinition | render', () => {
  test('return the rendered zone node directly without a success response wrapper', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const payments = invoices
      .zone('payments', ['id', 'year'])
      .use((ctx) => blocks.callout(`Paid ${ctx.params.id} ${ctx.params.year}`))
    const ctx = new ContextFactory()
      .merge({
        kind: 'zone',
        resource: 'invoices',
        name: 'payments',
        args: ['7', '2026'],
        user: {},
      })
      .create()
    ctx.params = { id: '7', year: '2026' }

    const node = await payments.render(ctx as HandlerContext<readonly ['id', 'year']>)

    assert.deepEqual(node, {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['7', '2026'] },
      slots: { content: [{ kind: 'callout', title: 'Paid 7 2026' }] },
    })
  })

  test('omit address.args when rendering a parameterless zone', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices
      .zone('totals')
      .use(() => [blocks.callout('Paid'), blocks.callout('Due')])
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()

    const node = await totals.render(ctx as HandlerContext<[]>)

    assert.deepEqual(node, {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals' },
      slots: {
        content: [
          { kind: 'callout', title: 'Paid' },
          { kind: 'callout', title: 'Due' },
        ],
      },
    })
  })

  test('wrap an explicit ctx.success response in the zone node', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const payments = invoices
      .zone('payments', ['id'])
      .use((ctx) => ctx.success(blocks.callout(`Explicit ${ctx.params.id}`)))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'payments', args: ['7'], user: {} })
      .create()
    ctx.params = { id: '7' }

    const node = await payments.render(ctx as HandlerContext<readonly ['id']>)

    assert.deepEqual(node, {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'payments', args: ['7'] },
      slots: { content: [{ kind: 'callout', title: 'Explicit 7' }] },
    })
  })

  test('wrap an empty ctx.success response in an empty zone node', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use((ctx) => ctx.success())
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()

    const node = await totals.render(ctx as HandlerContext<[]>)

    assert.deepEqual(node, {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals' },
      slots: { content: [] },
    })
  })

  test('preserve the outer zone node when returning ctx.success with an embedded zone', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const inner = invoices.zone('inner').use(() => blocks.callout('Inner'))
    const outer = invoices.zone('outer').use((ctx) => ctx.success(blocks.embed(inner)))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'outer', user: {} })
      .create()

    const node = await outer.render(ctx as HandlerContext<[]>)

    assert.deepEqual(node, {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'outer' },
      slots: {
        content: [
          {
            kind: 'zone',
            address: { resource: 'invoices', zone: 'inner' },
            slots: { content: [{ kind: 'callout', title: 'Inner' }] },
          },
        ],
      },
    })
  })

  test('return a non-success response unchanged without wrapping', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const payments = invoices
      .zone('payments', ['id'])
      .use((ctx) => ctx.fail('Payments are offline', 503))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'payments', args: ['7'], user: {} })
      .create()
    ctx.params = { id: '7' }

    const response = await payments.render(ctx as HandlerContext<readonly ['id']>)

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 503,
      message: 'Payments are offline',
    })
  })

  test('track the zone on ctx.zonesReference and reject circular renders', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()

    await totals.render(ctx as HandlerContext<[]>)

    assert.deepEqual(ctx.zonesReference.toArray(), ['invoices.totals'])
    await assert.rejects(
      async () => totals.render(ctx as HandlerContext<[]>),
      RuntimeException,
      'Circular zone embed detected for "invoices.totals" (invoices.totals -> invoices.totals). Remove the cycle between embedded zones'
    )
  })

  test('bubble a non-success response from an embedded zone', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const inner = invoices.zone('inner').use((ctx) => ctx.notFound('Inner missing'))
    const outer = invoices.zone('outer').use(() => blocks.embed(inner))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'outer', user: {} })
      .create()

    const response = await outer.render(ctx as HandlerContext<[]>)

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Inner missing',
    })
  })

  test('throw RuntimeException when rendering a zone with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals')
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()

    await assert.rejects(
      async () => totals.render(ctx as HandlerContext<[]>),
      RuntimeException,
      'The zone "invoices.totals" has no handler. Register a handler with .use()'
    )
  })
})
