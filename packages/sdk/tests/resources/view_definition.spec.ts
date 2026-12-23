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
  NotFoundException,
  responseBuilder,
  type ViewHandler,
} from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import { NoteBlockBuilder } from '../helpers/note_block_builder.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('ViewDefinition', () => {
  test('wrap a single block from the handler in a success response', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => blocks.callout(`Invoice ${ctx.params.id}`))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Invoice 7' }],
    })
  })

  test('wrap a list of blocks from the handler in a success response', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('index').use(async () => [blocks.callout('Paid'), blocks.callout('Due')])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        { kind: 'callout', title: 'Paid' },
        { kind: 'callout', title: 'Due' },
      ],
    })
  })

  test('pass the request context to each block builder when serializing view content', async ({
    assert,
  }) => {
    const seenContexts: unknown[] = []
    const invoices = defineResource('invoices')
    invoices.view('index').use(
      () =>
        new NoteBlockBuilder('Paid', (ctx) => {
          seenContexts.push(ctx)
        })
    )
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const ctx = new ContextFactory().merge({ kind: 'view', user: {} }).create()

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    await resolved?.execute(ctx)

    assert.deepEqual(seenContexts, [ctx])
  })

  test('preserve a redirect response returned by the view handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const index = invoices.view('index').use(() => blocks.callout('Invoices'))
    invoices.view('show', ['id']).use((ctx) => ctx.redirect(index))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['9'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'index' },
    })
  })

  test('propagate NotFoundException thrown by ctx.notFound in a view handler', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => ctx.notFound(`No invoice ${ctx.params.id}`))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['9'],
    })

    await assert.rejects(
      async () =>
        resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create()),
      NotFoundException,
      'No invoice 9'
    )
  })

  test('reject a disallowed refresh response returned by a view handler at runtime', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('index').use((() => responseBuilder.refresh()) as unknown as ViewHandler<[]>)
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    await assert.rejects(
      async () =>
        resolved?.execute(
          new ContextFactory()
            .merge({ kind: 'view', resource: 'invoices', name: 'index', user: {} })
            .create()
        ),
      RuntimeException,
      'The view "invoices.index" cannot return a "refresh" response'
    )
  })

  test('run the last handler registered with use', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .use(() => blocks.callout('First'))
      .use(() => blocks.callout('Second'))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Second' }],
    })
  })

  test('serialize sibling block builders concurrently', async ({ assert }) => {
    const secondStarted = Promise.withResolvers<void>()
    const order: string[] = []
    const invoices = defineResource('invoices')
    invoices.view('index').use(() => [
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
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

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

  test('throw RuntimeException for a view with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('index')
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    await assert.rejects(
      async () =>
        resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create()),
      RuntimeException,
      'The view "invoices.index" has no handler. Register a handler with .use()'
    )
  })
})
