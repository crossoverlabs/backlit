/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { ContextFactory } from '../../src/factories/main.ts'
import { VERSION } from '../helpers/resources.ts'
import { countedResourceMap } from '../helpers/resource_map.ts'
import { App, defineApp, type ResourceMap } from '../../src/main.ts'

test.group('defineApp', () => {
  test('give the App of foundation', ({ assert }) => {
    const { resources } = countedResourceMap()

    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    assert.instanceOf(app, App)
  })

  test('give the manifest with no resource module loaded', ({ assert }) => {
    const { resources, imports } = countedResourceMap()

    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [
        { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    })

    assert.deepEqual(app.getManifest(), {
      backlit: VERSION,
      title: 'Acme admin',
      home: { resource: 'invoices', view: 'index' },
      navigation: [
        { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
        { label: 'Customers', to: { resource: 'customers', view: 'index' } },
      ],
    })
    assert.deepEqual(imports, [])
  })

  test('load only the resource module that a call needs', async ({ assert }) => {
    const { resources, imports } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    await app.renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    assert.deepEqual(imports, ['invoices'])
  })

  test('load a resource module one time for each call that needs it', async ({ assert }) => {
    const { resources, imports } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    await Promise.all([
      app.renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
        resource: 'invoices',
        view: 'index',
        args: [],
      }),
      app.renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
        resource: 'invoices',
        view: 'index',
        args: [],
      }),
    ])
    await app.renderZone(new ContextFactory().merge({ kind: 'zone', user: {} }).create(), {
      resource: 'invoices',
      zone: 'payments',
      args: ['7'],
    })
    await app.invokeAction(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      undefined
    )

    assert.deepEqual(imports, ['invoices'])
  })

  test('render a view of a resource', async ({ assert }) => {
    const { resources } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const result = await app.renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'index',
        args: [],
      }
    )

    assert.deepEqual(result, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoices' }],
    })
  })

  test('render a zone of a resource', async ({ assert }) => {
    const { resources } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const result = await app.renderZone(
      new ContextFactory().merge({ kind: 'zone', user: {} }).create(),
      {
        resource: 'invoices',
        zone: 'payments',
        args: ['7'],
      }
    )

    assert.deepEqual(result, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          id: 'invoices_payments_7',
          address: { resource: 'invoices', zone: 'payments', args: ['7'] },
          slots: { content: [{ kind: 'note', title: 'Payments of invoice 7' }] },
        },
      ],
    })
  })

  test('invoke an action of a resource', async ({ assert }) => {
    const { resources } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const result = await app.invokeAction(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      { resource: 'invoices', action: 'approve', args: ['7'] },
      undefined
    )

    assert.deepEqual(result, { backlit: VERSION, type: 'refresh', status: 200 })
  })

  test('give a 404 for the resource "{resource}" that the map does not have')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, imports } = countedResourceMap()
      const app = defineApp({
        title: 'Acme admin',
        resources,
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      })

      const result = await app.renderView(
        new ContextFactory().merge({ kind: 'view', user: {} }).create(),
        { resource, view: 'index', args: [] }
      )

      assert.deepEqual(result, {
        backlit: VERSION,
        type: 'error',
        status: 404,
        message: `Unknown view "${resource}.index"`,
      })
      assert.deepEqual(imports, [])
    })

  test('give a 404 for a view, a zone and an action that the resource does not define', async ({
    assert,
  }) => {
    const { resources } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const view = await app.resolve('view', { resource: 'invoices', view: 'archive', args: [] })
    const zone = await app.resolve('zone', { resource: 'invoices', zone: 'notes', args: [] })
    const action = await app.resolve('action', { resource: 'invoices', action: 'void', args: [] })

    assert.deepEqual(
      [view, zone, action],
      [
        { isFound: false, isPublic: false },
        { isFound: false, isPublic: false },
        { isFound: false, isPublic: false },
      ]
    )
  })

  test('throw RuntimeException at the first call when the name of the module differs from its key', async ({
    assert,
  }) => {
    assert.plan(2)
    const { misnamedResources } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources: misnamedResources,
      home: { resource: 'customers', view: 'index' },
      navigation: [],
    })

    try {
      await app.renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
        resource: 'customers',
        view: 'index',
        args: [],
      })
    } catch (error) {
      assert.equal((error as Error).name, 'RuntimeException')
      assert.equal(
        (error as Error).message,
        'The resource module under "customers" defines the resource "clients". Make the key and the name the same'
      )
    }
  })

  test('throw RuntimeException at the first call when the module has no default export', async ({
    assert,
  }) => {
    assert.plan(2)
    const { noDefaultResources } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources: noDefaultResources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    try {
      await app.renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
        resource: 'invoices',
        view: 'index',
        args: [],
      })
    } catch (error) {
      assert.equal((error as Error).name, 'RuntimeException')
      assert.equal(
        (error as Error).message,
        `The resource module under "invoices" has no default export. Export its "defineResource('invoices')" as default`
      )
    }
  })

  test('give the original error of a load that fails', async ({ assert }) => {
    const { unstableResources, unstableError } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources: unstableResources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const call = app.renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
      resource: 'invoices',
      view: 'index',
      args: [],
    })

    await assert.rejects(() => call, 'The disk is busy')
    assert.strictEqual(await call.catch((error: unknown) => error), unstableError)
  })

  test('import the module again at the next call after a load that fails', async ({ assert }) => {
    const { unstableResources, imports } = countedResourceMap()
    const app = defineApp({
      title: 'Acme admin',
      resources: unstableResources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    await app
      .renderView(new ContextFactory().merge({ kind: 'view', user: {} }).create(), {
        resource: 'invoices',
        view: 'index',
        args: [],
      })
      .catch(() => undefined)

    const result = await app.renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'index',
        args: [],
      }
    )

    assert.deepEqual(result, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoices' }],
    })
    assert.deepEqual(imports, ['invoices', 'invoices'])
  })

  test('throw InvalidArgumentsException when a value of resources is not a function', ({
    assert,
  }) => {
    assert.throws(
      () =>
        defineApp({
          title: 'Acme admin',
          resources: { invoices: '#backlit/invoices' } as unknown as ResourceMap,
          home: { resource: 'invoices', view: 'index' },
          navigation: [],
        }),
      `Invalid defineApp options. The "resources.invoices" option must be a function that imports the resource module, such as "() => import('#backlit/invoices')"`
    )
  })

  test('throw InvalidArgumentsException when resources is not an object', ({ assert }) => {
    assert.throws(
      () =>
        defineApp({
          title: 'Acme admin',
          resources: null as unknown as ResourceMap,
          home: { resource: 'invoices', view: 'index' },
          navigation: [],
        }),
      'Invalid defineApp options. The "resources" option must be an object'
    )
  })
})
