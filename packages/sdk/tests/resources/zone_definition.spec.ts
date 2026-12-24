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
import { EmbedId } from '@usebacklit/foundation'

import {
  blocks,
  defineApp,
  defineResource,
  HttpException,
  NotFoundException,
  responseBuilder,
  type RawStateValue,
  type StateDefinitionContract,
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

test.group('ZoneDefinition | state', () => {
  test('parse declared state keys on direct zone execution into a null-prototype object', async ({
    assert,
  }) => {
    const observed: {
      currency: string
      statuses: string[]
      prototype: unknown
      keys: string[]
    }[] = []
    const currencyState: StateDefinitionContract<string> = {
      parse: (raw) => (typeof raw === 'string' ? raw : 'USD'),
    }
    const statusState: StateDefinitionContract<string[]> = {
      parse: (raw) => {
        /** Return repeated values as-is. */
        if (Array.isArray(raw)) {
          return raw
        }
        return typeof raw === 'string' ? [raw] : []
      },
    }
    const invoices = defineResource('invoices')
    invoices
      .zone('totals', ['id'])
      .state({ currency: currencyState, status: statusState })
      .use((ctx) => {
        observed.push({
          currency: ctx.state.currency,
          statuses: ctx.state.status,
          prototype: Object.getPrototypeOf(ctx.state),
          keys: Object.keys(ctx.state),
        })
        return blocks.callout(`${ctx.params.id}:${ctx.state.currency}`)
      })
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
      args: ['42'],
    })
    await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'zone',
          resource: 'invoices',
          name: 'totals',
          args: ['42'],
          user: {},
          state: { currency: 'GBP', status: ['paid', 'open'], ignored: 'x' },
        })
        .create()
    )

    assert.deepEqual(observed, [
      {
        currency: 'GBP',
        statuses: ['paid', 'open'],
        prototype: null,
        keys: ['currency', 'status'],
      },
    ])
  })

  test('preserve both embedData and state regardless of chaining order', async ({ assert }) => {
    const currencyState: StateDefinitionContract<string> = {
      parse: (raw) => (typeof raw === 'string' ? raw : 'USD'),
    }
    const invoices = defineResource('invoices')
    const embedFirst = invoices
      .zone('embedFirst')
      .embedData<{ amount: number }>()
      .state({ currency: currencyState })
      .use((ctx) => blocks.callout(`${ctx.embedData?.amount ?? 0} ${ctx.state.currency}`))
    const stateFirst = invoices
      .zone('stateFirst')
      .state({ currency: currencyState })
      .embedData<{ amount: number }>()
      .use((ctx) => blocks.callout(`${ctx.embedData?.amount ?? 0} ${ctx.state.currency}`))
    invoices
      .view('dashboard')
      .use(() => [
        blocks.embed(embedFirst, [], { amount: 100 }),
        blocks.embed(stateFirst, [], { amount: 200 }),
      ])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'dashboard' },
      navigation: [],
    })

    const embedFirstId = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'embedFirst',
    }).toString()
    const stateFirstId = EmbedId.fromAddress({
      resource: 'invoices',
      zone: 'stateFirst',
    }).toString()
    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'dashboard',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'view',
          user: {},
          embedStates: {
            [embedFirstId]: { currency: 'EUR' },
            [stateFirstId]: { currency: 'JPY' },
          },
        })
        .create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'embed',
          id: embedFirstId,
          zone: {
            kind: 'zone',
            address: { resource: 'invoices', zone: 'embedFirst' },
            slots: { content: [{ kind: 'callout', title: '100 EUR' }] },
          },
        },
        {
          kind: 'embed',
          id: stateFirstId,
          zone: {
            kind: 'zone',
            address: { resource: 'invoices', zone: 'stateFirst' },
            slots: { content: [{ kind: 'callout', title: '200 JPY' }] },
          },
        },
      ],
    })
  })

  test('expose an empty null-prototype ctx.state when .state() is omitted on a zone', async ({
    assert,
  }) => {
    const observed: { keys: string[]; prototype: unknown }[] = []
    const invoices = defineResource('invoices')
    invoices.zone('totals').use((ctx) => {
      observed.push({
        keys: Object.keys(ctx.state),
        prototype: Object.getPrototypeOf(ctx.state),
      })
      return blocks.callout('Totals')
    })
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
    await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'zone',
          resource: 'invoices',
          name: 'totals',
          user: {},
          state: { page: '9' },
        })
        .create()
    )

    assert.deepEqual(observed, [{ keys: [], prototype: null }])
  })

  test('replace previous state definitions when .state() is called again on a zone', async ({
    assert,
  }) => {
    let hasFirstParseRun = false
    const invoices = defineResource('invoices')
    invoices
      .zone('totals')
      .state({
        page: {
          parse() {
            hasFirstParseRun = true
            return 1
          },
        },
      })
      .state({
        currency: {
          parse: (raw) => (typeof raw === 'string' ? raw : 'USD'),
        },
      })
      .use((ctx) => blocks.callout(ctx.state.currency))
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
          resource: 'invoices',
          name: 'totals',
          user: {},
          state: { page: '3', currency: 'CAD' },
        })
        .create()
    )

    assert.isFalse(hasFirstParseRun)
    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals' },
          slots: { content: [{ kind: 'callout', title: 'CAD' }] },
        },
      ],
    })
  })

  test('pass undefined to parse for absent state keys on a zone', async ({ assert }) => {
    const received: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .zone('totals')
      .state({
        currency: {
          parse(raw) {
            received.push(raw)
            return typeof raw === 'string' ? raw : 'USD'
          },
        },
      })
      .use((ctx) => blocks.callout(ctx.state.currency))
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
    await resolved?.execute(
      new ContextFactory()
        .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {}, state: {} })
        .create()
    )

    assert.deepEqual(received, [undefined])
  })

  test('ignore inherited prototype properties on plain raw state on a zone', async ({ assert }) => {
    const received: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .zone('totals')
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
      kind: 'zone',
      resource: 'invoices',
      name: 'totals',
      args: [],
    })
    await resolved?.execute(
      new ContextFactory()
        .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {}, state: {} })
        .create()
    )

    assert.deepEqual(received, [undefined])
  })

  test('snapshot state definitions at registration on a zone so later caller mutations have no effect', async ({
    assert,
  }) => {
    const definitions: Record<string, StateDefinitionContract<string>> = {
      currency: { parse: (raw) => (typeof raw === 'string' ? raw : 'USD') },
    }
    const observedKeys: string[][] = []
    const invoices = defineResource('invoices')
    invoices
      .zone('totals')
      .state(definitions)
      .use((ctx) => {
        observedKeys.push(Object.keys(ctx.state))
        return blocks.callout(ctx.state.currency ?? '')
      })
    definitions.extra = { parse: () => 'mutated' }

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
    await resolved?.execute(
      new ContextFactory()
        .merge({
          kind: 'zone',
          resource: 'invoices',
          name: 'totals',
          user: {},
          state: { currency: 'EUR', extra: 'x' },
        })
        .create()
    )

    assert.deepEqual(observedKeys, [['currency']])
  })

  test('propagate errors thrown by a state definition parser on a zone', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .zone('totals')
      .state({
        currency: {
          parse() {
            throw new HttpException('Invalid currency', { status: 400 })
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
      HttpException,
      'Invalid currency'
    )
  })

  test('reject a zone with no handler before invoking state parsers', async ({ assert }) => {
    let hasParseRun = false
    const invoices = defineResource('invoices')
    invoices.zone('totals').state({
      currency: {
        parse() {
          hasParseRun = true
          return 'USD'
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
    assert.isFalse(hasParseRun)
  })

  test('reject a circularly embedded zone before invoking state parsers', async ({ assert }) => {
    let hasParseRun = false
    const invoices = defineResource('invoices')
    const totals = invoices
      .zone('totals')
      .state({
        currency: {
          parse() {
            hasParseRun = true
            return 'USD'
          },
        },
      })
      .use((ctx) => blocks.callout(ctx.state.currency))
    const ctx = new ContextFactory()
      .merge({ kind: 'zone', resource: 'invoices', name: 'totals', user: {} })
      .create()
    ctx.zonesReference.track('invoices', 'totals')

    await assert.rejects(
      async () =>
        totals.execute(
          ctx as unknown as ZoneContext<
            [],
            undefined,
            { currency: StateDefinitionContract<string> }
          >
        ),
      RuntimeException,
      'Circular zone embed detected for "invoices.totals" (invoices.totals -> invoices.totals). Remove the cycle between embedded zones'
    )
    assert.isFalse(hasParseRun)
  })
})
