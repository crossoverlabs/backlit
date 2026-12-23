/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'

import {
  BacklitException,
  blocks,
  defineApp,
  defineResource,
  NotFoundException,
  TO_NODE,
  UnauthorizedException,
  ZoneEmbedBuilder,
  type BlockBuilderContract,
  type Defect,
  type ZoneContext,
  type ZoneDefinition,
} from '../../src/main.ts'
import { ContextFactory, HttpDataFactory } from '../../src/factories/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('ZoneEmbedBuilder | embedding', () => {
  test('embed a parameterless zone inside a view and omit address.args', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => blocks.callout('Total: $500'))
    invoices.view('index').use(() => [blocks.callout('Invoices'), blocks.embed(totals)])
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
        { kind: 'callout', title: 'Invoices' },
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals' },
          slots: { content: [{ kind: 'callout', title: 'Total: $500' }] },
        },
      ],
    })
  })

  test('embed a parameterized zone with mapped ctx.params and ctx.args', async ({ assert }) => {
    const seen: { kind: string; resource: string; name: string; args: string[]; id: string }[] = []
    const invoices = defineResource('invoices')
    const payments = invoices.zone('payments', ['id', 'year']).use((ctx) => {
      seen.push({
        kind: ctx.kind,
        resource: ctx.resource,
        name: ctx.name,
        args: [...ctx.args],
        id: ctx.params.id,
      })
      return blocks.callout(`Payments ${ctx.params.id} (${ctx.params.year})`)
    })
    invoices.view('show', ['id']).use((ctx) => blocks.embed(payments, [ctx.params.id, '2026']))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'show' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['42'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', args: ['42'], user: {} }).create()
    )

    assert.deepEqual(seen, [
      { kind: 'zone', resource: 'invoices', name: 'payments', args: ['42', '2026'], id: '42' },
    ])
    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'payments', args: ['42', '2026'] },
          slots: { content: [{ kind: 'callout', title: 'Payments 42 (2026)' }] },
        },
      ],
    })
  })

  test('embed zones recursively inside other zones', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const breakdown = invoices
      .zone('breakdown', ['id'])
      .use((ctx) => blocks.callout(`Breakdown ${ctx.params.id}`))
    const summary = invoices
      .zone('summary', ['id'])
      .use((ctx) => [
        blocks.callout(`Summary ${ctx.params.id}`),
        blocks.embed(breakdown, [ctx.params.id]),
      ])
    invoices.view('show', ['id']).use((ctx) => blocks.embed(summary, [ctx.params.id]))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'show' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['7'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', args: ['7'], user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'summary', args: ['7'] },
          slots: {
            content: [
              { kind: 'callout', title: 'Summary 7' },
              {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'breakdown', args: ['7'] },
                slots: { content: [{ kind: 'callout', title: 'Breakdown 7' }] },
              },
            ],
          },
        },
      ],
    })
  })

  test('copy user, http and middleware properties onto the child context by reference', async ({
    assert,
  }) => {
    const user = { id: 'u1' }
    const http = new HttpDataFactory().create()
    const tenant = { slug: 'acme' }
    const observed: { user: unknown; http: unknown; tenant: unknown }[] = []
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use((ctx) => {
      observed.push({
        user: ctx.user,
        http: ctx.http,
        tenant: (ctx as unknown as Record<string, unknown>).tenant,
      })
      return blocks.callout('Totals')
    })
    invoices.view('index').use(() => blocks.embed(totals))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const ctx = new ContextFactory().merge({ kind: 'view', user, http }).create()
    ;(ctx as unknown as Record<string, unknown>).tenant = tenant

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    await resolved?.execute(ctx)

    assert.lengthOf(observed, 1)
    assert.strictEqual(observed[0]?.user, user)
    assert.strictEqual(observed[0]?.http, http)
    assert.strictEqual(observed[0]?.tenant, tenant)
  })

  test('clear sourceZone on the embedded zone child context', async ({ assert }) => {
    const observedSourceZones: unknown[] = []
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use((ctx) => {
      observedSourceZones.push((ctx as unknown as { sourceZone?: unknown }).sourceZone)
      return blocks.callout('Totals')
    })
    invoices.view('index').use(() => blocks.embed(totals))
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
          sourceZone: { resource: 'invoices', zone: 'other' },
        })
        .create()
    )

    assert.deepEqual(observedSourceZones, [undefined])
  })

  test('create a null-prototype params map on the embedded zone child context', async ({
    assert,
  }) => {
    const prototypes: unknown[] = []
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use((ctx) => {
      prototypes.push(Object.getPrototypeOf(ctx.params))
      return blocks.callout('Totals')
    })
    invoices.view('index').use(() => blocks.embed(totals))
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
    await resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())

    assert.deepEqual(prototypes, [null])
  })

  test('forward onDefect with the embedded zone context when reporting a defect', async ({
    assert,
  }) => {
    const defects: { defect: Defect; resource: string; name: string }[] = []
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use((ctx) => {
      ctx.reportDefect('Missing currency')
      return blocks.callout('Totals')
    })
    invoices.view('index').use(() => blocks.embed(totals))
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
          onDefect: (defect, defectCtx) => {
            defects.push({ defect, resource: defectCtx.resource, name: defectCtx.name })
          },
        })
        .create()
    )

    assert.deepEqual(defects, [
      { defect: { message: 'Missing currency' }, resource: 'invoices', name: 'totals' },
    ])
  })

  test('pass embedData to the embedded zone handler on childCtx.embedData', async ({ assert }) => {
    const invoice = { number: 'INV-42', total: 500 }
    const invoices = defineResource('invoices')
    const totals = invoices
      .zone('totals', ['id'])
      .embedData<{ number: string; total: number }>()
      .use((ctx) => {
        const label =
          ctx.embedData !== undefined
            ? `${ctx.embedData.number}: ${ctx.embedData.total}`
            : `Fallback ${ctx.params.id}`
        return blocks.callout(label)
      })
    invoices.view('show', ['id']).use((ctx) => blocks.embed(totals, [ctx.params.id], invoice))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'show' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'show',
      args: ['42'],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', args: ['42'], user: {} }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals', args: ['42'] },
          slots: { content: [{ kind: 'callout', title: 'INV-42: 500' }] },
        },
      ],
    })
  })

  test('do not leak parent embedData to nested embedded zones', async ({ assert }) => {
    const observedEmbedData: unknown[] = []
    const invoices = defineResource('invoices')
    const inner = invoices.zone('inner').use((ctx) => {
      observedEmbedData.push(ctx.embedData)
      return blocks.callout('Inner')
    })
    const outer = invoices
      .zone('outer')
      .embedData<{ total: number }>()
      .use((ctx) => {
        observedEmbedData.push(ctx.embedData)
        return blocks.embed(inner)
      })
    invoices.view('index').use(() => blocks.embed(outer, [], { total: 100 }))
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
    await resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())

    assert.deepEqual(observedEmbedData, [{ total: 100 }, undefined])
  })

  test('leave embedData undefined when the zone runs on a direct zone request', async ({
    assert,
  }) => {
    const observedEmbedData: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .zone('totals', ['id'])
      .embedData<{ total: number }>()
      .use((ctx) => {
        observedEmbedData.push(ctx.embedData)
        return blocks.callout(`Loaded ${ctx.params.id}`)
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
      new ContextFactory().merge({ kind: 'zone', args: ['42'], user: {} }).create()
    )

    assert.deepEqual(observedEmbedData, [undefined])
  })

  test('render an empty zone node when an embedded zone returns an empty block list', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const totals = invoices.zone('totals').use(() => [])
    invoices.view('index').use(() => blocks.embed(totals))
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
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'totals' },
          slots: { content: [] },
        },
      ],
    })
  })

  test('preserve the outer zone wrapper when an embedded zone returns another embedded zone', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const inner = invoices.zone('inner').use(() => blocks.callout('Inner'))
    const outer = invoices.zone('outer').use(() => blocks.embed(inner))
    invoices.view('index').use(() => blocks.embed(outer))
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
        {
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
        },
      ],
    })
  })

  test('preserve the outer zone wrapper when an embedded zone returns only another embedded zone from another resource with the same name', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const billing = defineResource('billing')
    const invoiceTotals = invoices.zone('totals').use(() => blocks.callout('Invoice totals'))
    const billingTotals = billing.zone('totals').use(() => blocks.embed(invoiceTotals))
    billing.view('index').use(() => blocks.embed(billingTotals))
    const app = defineApp({
      title: 'Test',
      resources: {
        invoices: async () => ({ default: invoices }),
        billing: async () => ({ default: billing }),
      },
      home: { resource: 'billing', view: 'index' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'billing',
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
        {
          kind: 'zone',
          address: { resource: 'billing', zone: 'totals' },
          slots: {
            content: [
              {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'totals' },
                slots: { content: [{ kind: 'callout', title: 'Invoice totals' }] },
              },
            ],
          },
        },
      ],
    })
  })

  test('allow multiple sibling embeds of the same zone', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const leaf = invoices.zone('leaf', ['id']).use((ctx) => blocks.callout(`Leaf ${ctx.params.id}`))
    invoices.view('dashboard').use(() => [blocks.embed(leaf, ['1']), blocks.embed(leaf, ['1'])])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'dashboard' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'dashboard',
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
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'leaf', args: ['1'] },
          slots: { content: [{ kind: 'callout', title: 'Leaf 1' }] },
        },
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'leaf', args: ['1'] },
          slots: { content: [{ kind: 'callout', title: 'Leaf 1' }] },
        },
      ],
    })
  })

  test('allow diamond embeds of the same zone across branches', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const leaf = invoices.zone('leaf', ['id']).use((ctx) => blocks.callout(`Leaf ${ctx.params.id}`))
    const left = invoices.zone('left').use(() => blocks.embed(leaf, ['L']))
    const right = invoices.zone('right').use(() => blocks.embed(leaf, ['R']))
    invoices.view('dashboard').use(() => [blocks.embed(left), blocks.embed(right)])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'dashboard' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'dashboard',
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
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'left' },
          slots: {
            content: [
              {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'leaf', args: ['L'] },
                slots: { content: [{ kind: 'callout', title: 'Leaf L' }] },
              },
            ],
          },
        },
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'right' },
          slots: {
            content: [
              {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'leaf', args: ['R'] },
                slots: { content: [{ kind: 'callout', title: 'Leaf R' }] },
              },
            ],
          },
        },
      ],
    })
  })

  test('isolate zonesReference across concurrent async sibling and diamond embeds', async ({
    assert,
  }) => {
    const rightStarted = Promise.withResolvers<void>()
    const observedChains: Record<string, readonly string[]> = {}
    const invoices = defineResource('invoices')
    const leaf = invoices.zone('leaf', ['id']).use((ctx) => {
      observedChains[ctx.params.id] = ctx.zonesReference.toArray()
      return blocks.callout(`Leaf ${ctx.params.id}`)
    })
    const left = invoices.zone('left').use(async () => {
      await rightStarted.promise
      return blocks.embed(leaf, ['L'])
    })
    const right = invoices.zone('right').use(() => {
      rightStarted.resolve()
      return blocks.embed(leaf, ['R'])
    })
    invoices.view('dashboard').use(() => [blocks.embed(left), blocks.embed(right)])
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'dashboard' },
      navigation: [],
    })
    const viewCtx = new ContextFactory().merge({ kind: 'view', user: {} }).create()

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'dashboard',
      args: [],
    })
    const response = await resolved?.execute(viewCtx)

    assert.deepEqual(viewCtx.zonesReference.toArray(), [])
    assert.deepEqual(observedChains, {
      L: ['invoices.left', 'invoices.leaf'],
      R: ['invoices.right', 'invoices.leaf'],
    })
    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'left' },
          slots: {
            content: [
              {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'leaf', args: ['L'] },
                slots: { content: [{ kind: 'callout', title: 'Leaf L' }] },
              },
            ],
          },
        },
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'right' },
          slots: {
            content: [
              {
                kind: 'zone',
                address: { resource: 'invoices', zone: 'leaf', args: ['R'] },
                slots: { content: [{ kind: 'callout', title: 'Leaf R' }] },
              },
            ],
          },
        },
      ],
    })
  })

  test('clone an embed builder with the same zone, arguments and embedData', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const totals = invoices
      .zone('totals', ['id'])
      .embedData<{ amount: number }>()
      .use((ctx) => blocks.callout(`${ctx.params.id}: ${ctx.embedData?.amount ?? 0}`))
    const original = blocks.embed(totals, ['9'], { amount: 250 })
    const copy = original.clone()
    const ctx = new ContextFactory().merge({ kind: 'view', user: {} }).create()

    const node = await copy[TO_NODE](ctx)

    assert.notStrictEqual(copy, original)
    assert.deepEqual(node, {
      kind: 'zone',
      address: { resource: 'invoices', zone: 'totals', args: ['9'] },
      slots: { content: [{ kind: 'callout', title: '9: 250' }] },
    })
  })

  test('throw InvalidArgumentsException when constructed with the wrong argument count at runtime', ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const payments = invoices
      .zone('payments', ['id'])
      .use((ctx) => blocks.callout(`Payments ${ctx.params.id}`))

    assert.throws(
      () => new ZoneEmbedBuilder(payments as unknown as ZoneDefinition, []),
      InvalidArgumentsException,
      'Zone "invoices.payments" expects 1 argument(s), received 0'
    )
  })
})

test.group('ZoneEmbedBuilder | auth and errors', () => {
  test('throw UnauthorizedException without running the handler when a public view embeds a private zone without ctx.user', async ({
    assert,
  }) => {
    assert.plan(4)
    let hasZoneRun = false
    const invoices = defineResource('invoices')
    const secret = invoices.zone('secret').use(() => {
      hasZoneRun = true
      return blocks.callout('Secret')
    })
    invoices
      .view('landing')
      .public()
      .use(() => blocks.embed(secret))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'landing' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'landing',
      args: [],
    })

    try {
      await resolved?.execute(new ContextFactory().merge({ kind: 'view', isPublic: true }).create())
    } catch (error) {
      assert.instanceOf(error, UnauthorizedException)
      assert.equal((error as UnauthorizedException).status, 401)
      assert.equal((error as UnauthorizedException).message, 'Sign in to see this zone')
    }
    assert.isFalse(hasZoneRun)
  })

  test('throw UnauthorizedException when serializing an unauthenticated private embedded zone directly', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const secret = invoices.zone('secret').use(() => blocks.callout('Secret'))
    const embedded = blocks.embed(secret)
    const ctx = new ContextFactory().merge({ kind: 'view', isPublic: true }).create()

    await assert.rejects(
      async () => embedded[TO_NODE](ctx),
      UnauthorizedException,
      'Sign in to see this zone'
    )
  })

  test('allow a public view to embed a public zone without ctx.user', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const rates = invoices
      .zone('rates')
      .public()
      .use(() => blocks.callout('Rates'))
    invoices
      .view('landing')
      .public()
      .use(() => blocks.embed(rates))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'landing' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'landing',
      args: [],
    })
    const response = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', isPublic: true }).create()
    )

    assert.deepEqual(response, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          address: { resource: 'invoices', zone: 'rates' },
          slots: { content: [{ kind: 'callout', title: 'Rates' }] },
        },
      ],
    })
  })

  test('propagate {label} exception thrown by an embedded zone')
    .with([
      {
        label: '404 notFound',
        failZone: (ctx: ZoneContext<[]>): never => ctx.notFound('Zone not found'),
        expectedClass: NotFoundException,
        expectedStatus: 404,
        expectedMessage: 'Zone not found',
      },
      {
        label: '409 fail',
        failZone: (ctx: ZoneContext<[]>): never => ctx.fail('Conflict', 409),
        expectedClass: BacklitException,
        expectedStatus: 409,
        expectedMessage: 'Conflict',
      },
    ])
    .run(async ({ assert }, { failZone, expectedClass, expectedStatus, expectedMessage }) => {
      assert.plan(3)
      const invoices = defineResource('invoices')
      const embedded = invoices.zone('embedded').use((ctx) => failZone(ctx))
      invoices.view('index').use(() => [blocks.callout('Header'), blocks.embed(embedded)])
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

      try {
        await resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())
      } catch (error) {
        assert.instanceOf(error, expectedClass)
        assert.equal((error as BacklitException).status, expectedStatus)
        assert.equal((error as BacklitException).message, expectedMessage)
      }
    })

  test('propagate a self-handled error through nested embedded zones to the outer view', async ({
    assert,
  }) => {
    assert.plan(3)
    const invoices = defineResource('invoices')
    const deepest = invoices.zone('deepest').use((ctx) => ctx.fail('Upstream unavailable', 503))
    const middle = invoices.zone('middle').use(() => blocks.embed(deepest))
    invoices.view('index').use(() => blocks.embed(middle))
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

    try {
      await resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())
    } catch (error) {
      assert.instanceOf(error, BacklitException)
      assert.equal((error as BacklitException).status, 503)
      assert.equal((error as BacklitException).message, 'Upstream unavailable')
    }
  })

  test('propagate a self-handled error from an embedded zone inside a custom block slot', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const missing = invoices.zone('missing').use((ctx) => ctx.notFound('Missing in slot'))
    const wrapper: BlockBuilderContract = {
      async [TO_NODE](ctx) {
        await blocks.embed(missing)[TO_NODE](ctx)
        return { kind: 'callout', title: 'Unreachable' }
      },
    }
    invoices.view('index').use(() => wrapper)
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
      NotFoundException,
      'Missing in slot'
    )
  })

  test('set childCtx.isPublic to true when a private view embeds a public zone', async ({
    assert,
  }) => {
    const observedVisibility: boolean[] = []
    const invoices = defineResource('invoices')
    const rates = invoices
      .zone('rates')
      .public()
      .use((ctx) => {
        observedVisibility.push(ctx.isPublic)
        return blocks.callout('Rates')
      })
    invoices.view('dashboard').use(() => blocks.embed(rates))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'dashboard' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'dashboard',
      args: [],
    })
    await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', isPublic: false, user: {} }).create()
    )

    assert.deepEqual(observedVisibility, [true])
  })

  test('set childCtx.isPublic to false when a public view embeds a private zone for a signed-in user', async ({
    assert,
  }) => {
    const observedVisibility: boolean[] = []
    const invoices = defineResource('invoices')
    const secret = invoices.zone('secret').use((ctx) => {
      observedVisibility.push(ctx.isPublic)
      return blocks.callout('Secret')
    })
    invoices
      .view('landing')
      .public()
      .use(() => blocks.embed(secret))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'landing' },
      navigation: [],
    })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'landing',
      args: [],
    })
    await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', isPublic: true, user: {} }).create()
    )

    assert.deepEqual(observedVisibility, [false])
  })

  test('fail fast on the first thrown error while a slower sibling is still pending', async ({
    assert,
    cleanup,
  }) => {
    const slowGate = Promise.withResolvers<void>()
    cleanup(() => slowGate.resolve())
    let hasSlowFinished = false
    const invoices = defineResource('invoices')
    const slow = invoices.zone('slow').use(async () => {
      await slowGate.promise
      hasSlowFinished = true
      return blocks.callout('Slow')
    })
    const failing = invoices.zone('failing').use((ctx) => ctx.notFound('Fast failure'))
    invoices.view('index').use(() => [blocks.embed(slow), blocks.embed(failing)])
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
      NotFoundException,
      'Fast failure'
    )
    assert.isFalse(hasSlowFinished)
  })

  test('propagate RuntimeException when an embedded zone has no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const empty = invoices.zone('empty')
    invoices.view('index').use(() => blocks.embed(empty))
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
      'The zone "invoices.empty" has no handler. Register a handler with .use()'
    )
  })

  test('propagate an unexpected error thrown by an embedded zone handler', async ({ assert }) => {
    const failure = new Error('Database timeout')
    const invoices = defineResource('invoices')
    const broken = invoices.zone('broken').use(() => {
      throw failure
    })
    invoices.view('index').use(() => blocks.embed(broken))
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
      'Database timeout'
    )
  })
})

test.group('ZoneEmbedBuilder | cycle detection', () => {
  test('throw RuntimeException when a zone embeds itself inside a view', async ({ assert }) => {
    const invoices = defineResource('invoices')
    const selfZone = invoices.zone('loop')
    selfZone.use(() => blocks.embed(selfZone))
    invoices.view('index').use(() => blocks.embed(selfZone))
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
      'Circular zone embed detected for "invoices.loop" (invoices.loop -> invoices.loop). Remove the cycle between embedded zones'
    )
  })

  test('throw RuntimeException immediately when a directly requested zone embeds itself', async ({
    assert,
  }) => {
    let runCount = 0
    const invoices = defineResource('invoices')
    const selfZone = invoices.zone('loop')
    selfZone.use(() => {
      runCount += 1
      return blocks.embed(selfZone)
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
      name: 'loop',
      args: [],
    })

    await assert.rejects(
      async () =>
        resolved?.execute(
          new ContextFactory()
            .merge({ kind: 'zone', resource: 'invoices', name: 'loop', user: {} })
            .create()
        ),
      RuntimeException,
      'Circular zone embed detected for "invoices.loop" (invoices.loop -> invoices.loop). Remove the cycle between embedded zones'
    )
    assert.equal(runCount, 1)
  })

  test('throw RuntimeException on an indirect embed cycle even when arguments differ', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const zoneA = invoices.zone('a', ['id'])
    const zoneB = invoices.zone('b', ['id'])
    zoneA.use((ctx) => blocks.embed(zoneB, [ctx.params.id]))
    zoneB.use(() => blocks.embed(zoneA, ['2']))
    invoices.view('index').use(() => blocks.embed(zoneA, ['1']))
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
      'Circular zone embed detected for "invoices.a" (invoices.a -> invoices.b -> invoices.a). Remove the cycle between embedded zones'
    )
  })

  test('throw RuntimeException on an indirect embed cycle through a custom block slot', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const zoneA = invoices.zone('a')
    const zoneB = invoices.zone('b')
    const slotWrapper: BlockBuilderContract = {
      async [TO_NODE](ctx) {
        await blocks.embed(zoneB)[TO_NODE](ctx)
        return { kind: 'callout', title: 'Wrapper' }
      },
    }
    zoneA.use(() => slotWrapper)
    zoneB.use(() => blocks.embed(zoneA))
    invoices.view('index').use(() => blocks.embed(zoneA))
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
      'Circular zone embed detected for "invoices.a" (invoices.a -> invoices.b -> invoices.a). Remove the cycle between embedded zones'
    )
  })

  test('reject an unauthenticated private embedded zone with UnauthorizedException even if already tracked', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    const secret = invoices.zone('secret').use(() => blocks.callout('Secret'))
    invoices
      .view('landing')
      .public()
      .use(() => blocks.embed(secret))
    const app = defineApp({
      title: 'Test',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'landing' },
      navigation: [],
    })
    const ctx = new ContextFactory().merge({ kind: 'view', isPublic: true }).create()
    ctx.zonesReference.track('invoices', 'secret')

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'landing',
      args: [],
    })

    await assert.rejects(
      async () => resolved?.execute(ctx),
      UnauthorizedException,
      'Sign in to see this zone'
    )
  })
})
