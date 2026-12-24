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
  type RawStateValue,
  type StateDefinitionContract,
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

test.group('ViewDefinition | state', () => {
  test('parse declared state keys from raw ctx.state into a null-prototype object', async ({
    assert,
  }) => {
    const observed: {
      page: number
      statuses: string[]
      filter: { currency: string }
      prototype: unknown
      keys: string[]
    }[] = []
    const pageState: StateDefinitionContract<number> = {
      parse(raw) {
        const parsed = typeof raw === 'string' ? Number.parseInt(raw, 10) : Number.NaN
        return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1
      },
    }
    const statusState: StateDefinitionContract<string[]> = {
      parse(raw) {
        /** Return repeated values as-is. */
        if (Array.isArray(raw)) {
          return raw
        }
        return typeof raw === 'string' ? [raw] : []
      },
    }
    const filterState: StateDefinitionContract<{ currency: string }> = {
      parse(raw) {
        const isRecord = typeof raw === 'object' && !Array.isArray(raw)

        /** Fall back to USD when filter is not a nested state record. */
        if (!isRecord) {
          return { currency: 'USD' }
        }

        /** Use the currency string when present. */
        if (typeof raw.currency === 'string') {
          return { currency: raw.currency }
        }

        return { currency: 'USD' }
      },
    }

    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .state({ page: pageState, status: statusState, filter: filterState })
      .use((ctx) => {
        observed.push({
          page: ctx.state.page,
          statuses: ctx.state.status,
          filter: ctx.state.filter,
          prototype: Object.getPrototypeOf(ctx.state),
          keys: Object.keys(ctx.state),
        })
        return blocks.callout(`Page ${ctx.state.page}`)
      })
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
    await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'view',
          user: {},
          state: {
            page: '3',
            status: ['paid', 'open'],
            filter: { currency: 'EUR' },
            undeclared: 'ignored',
          },
        })
        .create()
    )

    assert.deepEqual(observed, [
      {
        page: 3,
        statuses: ['paid', 'open'],
        filter: { currency: 'EUR' },
        prototype: null,
        keys: ['page', 'status', 'filter'],
      },
    ])
  })

  test('pass undefined to parse for absent state keys', async ({ assert }) => {
    const received: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .state({
        page: {
          parse(raw) {
            received.push(raw)
            return typeof raw === 'string' ? Number(raw) : 1
          },
        },
      })
      .use((ctx) => blocks.callout(`Page ${ctx.state.page}`))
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
    await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {}, state: {} }).create()
    )

    assert.deepEqual(received, [undefined])
  })

  test('ignore inherited prototype properties on plain raw state', async ({ assert }) => {
    const received: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .state({
        toString: {
          parse(raw: RawStateValue | undefined) {
            received.push(raw)
            return typeof raw === 'string' ? raw : 'fallback'
          },
        },
      })
      .use((ctx) => blocks.callout(ctx.state.toString))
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
    await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {}, state: {} }).create()
    )

    assert.deepEqual(received, [undefined])
  })

  test('expose an empty null-prototype ctx.state when .state() is omitted', async ({ assert }) => {
    const observed: { keys: string[]; prototype: unknown }[] = []
    const invoices = defineResource('invoices')
    invoices.view('index').use((ctx) => {
      observed.push({
        keys: Object.keys(ctx.state),
        prototype: Object.getPrototypeOf(ctx.state),
      })
      return blocks.callout('Index')
    })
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
    await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {}, state: { page: '5' } }).create()
    )

    assert.deepEqual(observed, [{ keys: [], prototype: null }])
  })

  test('replace previous state definitions when .state() is called again', async ({ assert }) => {
    let hasFirstParseRun = false
    const observedKeys: string[][] = []
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .state({
        page: {
          parse() {
            hasFirstParseRun = true
            return 1
          },
        },
      })
      .state({
        sort: {
          parse(raw) {
            return raw === 'asc' ? 'asc' : 'desc'
          },
        },
      })
      .use((ctx) => {
        observedKeys.push(Object.keys(ctx.state))
        return blocks.callout(ctx.state.sort)
      })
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
      new ContextFactory()
        .merge({ kind: 'view', user: {}, state: { page: '2', sort: 'asc' } })
        .create()
    )

    assert.isFalse(hasFirstParseRun)
    assert.deepEqual(observedKeys, [['sort']])
    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'asc' }],
    })
  })

  test('snapshot state definitions at registration so later caller mutations have no effect', async ({
    assert,
  }) => {
    const definitions: Record<string, StateDefinitionContract<string>> = {
      sort: { parse: (raw) => (typeof raw === 'string' ? raw : 'desc') },
    }
    const observedKeys: string[][] = []
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .state(definitions)
      .use((ctx) => {
        observedKeys.push(Object.keys(ctx.state))
        return blocks.callout(ctx.state.sort ?? '')
      })
    definitions.extra = { parse: () => 'mutated' }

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
    await resolved?.execute(
      new ContextFactory()
        .merge({ kind: 'view', user: {}, state: { sort: 'asc', extra: 'x' } })
        .create()
    )

    assert.deepEqual(observedKeys, [['sort']])
  })

  test('propagate errors thrown by a state definition parser', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .state({
        page: {
          parse() {
            throw new HttpException('Invalid page', { status: 400 })
          },
        },
      })
      .use(() => blocks.callout('Unreachable'))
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
      HttpException,
      'Invalid page'
    )
  })

  test('reject a view with no handler before invoking state parsers', async ({ assert }) => {
    let hasParseRun = false
    const invoices = defineResource('invoices')
    invoices.view('index').state({
      page: {
        parse() {
          hasParseRun = true
          return 1
        },
      },
    })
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
    assert.isFalse(hasParseRun)
  })
})
