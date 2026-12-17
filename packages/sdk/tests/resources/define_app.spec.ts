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
import { assertInvalidAppDefinition, createAppDefinition } from '../helpers/app_definition.ts'
import { VERSION } from '../helpers/resources.ts'
import { createResourceMapsWithImportLog } from '../helpers/resource_map.ts'
import { App, defineApp } from '../../src/main.ts'

test.group('defineApp', () => {
  test('return a Foundation App instance', ({ assert }) => {
    const { resources } = createResourceMapsWithImportLog()

    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    assert.instanceOf(app, App)
  })

  test('return the manifest without importing any resources', ({ assert }) => {
    const { resources, importAttempts } = createResourceMapsWithImportLog()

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
    assert.deepEqual(importAttempts, [])
  })

  test('import only the requested resource', async ({ assert }) => {
    const { resources, importAttempts } = createResourceMapsWithImportLog()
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

    assert.deepEqual(importAttempts, ['invoices'])
  })

  test('share one import across lookups for the same resource', async ({ assert }) => {
    const { resources, importAttempts } = createResourceMapsWithImportLog()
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

    assert.deepEqual(importAttempts, ['invoices'])
  })

  test('render a registered view', async ({ assert }) => {
    const { resources } = createResourceMapsWithImportLog()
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

  test('render a registered zone', async ({ assert }) => {
    const { resources } = createResourceMapsWithImportLog()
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

  test('invoke a registered action', async ({ assert }) => {
    const { resources } = createResourceMapsWithImportLog()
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

  test('return 404 for a view on the unregistered resource "{resource}"')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, importAttempts } = createResourceMapsWithImportLog()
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
      assert.deepEqual(importAttempts, [])
    })

  test('return 404 for a zone on the unregistered resource "{resource}"')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, importAttempts } = createResourceMapsWithImportLog()
      const app = defineApp({
        title: 'Acme admin',
        resources,
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      })

      const result = await app.renderZone(
        new ContextFactory().merge({ kind: 'zone', user: {} }).create(),
        {
          resource,
          zone: 'payments',
          args: ['7'],
        }
      )

      assert.deepEqual(result, {
        backlit: VERSION,
        type: 'error',
        status: 404,
        message: `Unknown zone "${resource}.payments"`,
      })
      assert.deepEqual(importAttempts, [])
    })

  test('return 404 for an action on the unregistered resource "{resource}"')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, importAttempts } = createResourceMapsWithImportLog()
      const app = defineApp({
        title: 'Acme admin',
        resources,
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      })

      const result = await app.invokeAction(
        new ContextFactory().merge({ kind: 'action', user: {} }).create(),
        { resource, action: 'approve', args: ['7'] },
        undefined
      )

      assert.deepEqual(result, {
        backlit: VERSION,
        type: 'error',
        status: 404,
        message: `Unknown action "${resource}.approve"`,
      })
      assert.deepEqual(importAttempts, [])
    })

  test('return 404 for unknown views, zones and actions on a registered resource', async ({
    assert,
  }) => {
    const { resources } = createResourceMapsWithImportLog()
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

  test('throw RuntimeException on first access if the resource name differs from its map key', async ({
    assert,
  }) => {
    assert.plan(2)
    const { misnamedResources } = createResourceMapsWithImportLog()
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
        'The module registered as "customers" defines the resource "clients". Use the same name in the resource map and defineResource()'
      )
    }
  })

  test('throw RuntimeException on first access if the module lacks a default export', async ({
    assert,
  }) => {
    assert.plan(2)
    const { noDefaultResources } = createResourceMapsWithImportLog()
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
        `The module registered as "invoices" has no default export. Set the default export to defineResource('invoices')`
      )
    }
  })

  test('propagate the original resource import error', async ({ assert }) => {
    const { resourcesThatFailFirstImport, firstImportError } = createResourceMapsWithImportLog()
    const app = defineApp({
      title: 'Acme admin',
      resources: resourcesThatFailFirstImport,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const renderPromise = app.renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'index',
        args: [],
      }
    )

    await assert.rejects(() => renderPromise, 'The disk is busy')
    assert.strictEqual(await renderPromise.catch((error: unknown) => error), firstImportError)
  })

  test('retry a failed resource import on the next lookup', async ({ assert }) => {
    const { resourcesThatFailFirstImport, importAttempts } = createResourceMapsWithImportLog()
    const app = defineApp({
      title: 'Acme admin',
      resources: resourcesThatFailFirstImport,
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
    assert.deepEqual(importAttempts, ['invoices', 'invoices'])
  })

  test('throw InvalidArgumentsException for a non-function resource entry', ({ assert }) => {
    assertInvalidAppDefinition(
      assert,
      createAppDefinition({ resources: { invoices: '#backlit/invoices' } }),
      `Invalid defineApp options. The "resources.invoices" option must be a function that imports the resource module, such as "() => import('#backlit/invoices')"`
    )
  })

  test('accept an unknown view name without loading the resource', ({ assert }) => {
    const { resources, importAttempts } = createResourceMapsWithImportLog()

    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'archive' },
      navigation: [{ label: 'Customers', to: { resource: 'customers', view: 'archive' } }],
    })

    assert.deepEqual(app.getManifest()?.home, { resource: 'invoices', view: 'archive' })
    assert.deepEqual(importAttempts, [])
  })

  test('throw InvalidArgumentsException when the options are {label}')
    .with([
      { label: 'null', definition: null },
      { label: 'undefined', definition: undefined },
      { label: 'an array', definition: [] },
      { label: 'a string', definition: 'Acme admin' },
    ])
    .run(({ assert }, { definition }) => {
      assertInvalidAppDefinition(
        assert,
        definition,
        'Invalid defineApp options. The options must be an object'
      )
    })

  test('throw InvalidArgumentsException when resources is {label}')
    .with([
      { label: 'null', resources: null },
      { label: 'an array', resources: [] },
      { label: 'a string', resources: '#backlit' },
    ])
    .run(({ assert }, { resources }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({ resources }),
        'Invalid defineApp options. The "resources" option must be an object'
      )
    })

  test('throw InvalidArgumentsException when title is {label}')
    .with([
      { label: 'missing', title: undefined },
      { label: 'empty', title: '' },
      { label: 'a number', title: 42 },
    ])
    .run(({ assert }, { title }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({ title }),
        'Invalid defineApp options. The "title" option must be a non-empty string'
      )
    })

  test('throw InvalidArgumentsException when home.resource is {label}')
    .with([
      { label: 'not in the map', home: { resource: 'payments', view: 'index' } },
      { label: '"constructor"', home: { resource: 'constructor', view: 'index' } },
      { label: '"__proto__"', home: { resource: '__proto__', view: 'index' } },
      { label: 'a number', home: { resource: 7, view: 'index' } },
      { label: 'missing', home: { view: 'index' } },
      { label: 'in a home that is missing', home: undefined },
    ])
    .run(({ assert }, { home }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({ home }),
        'Invalid defineApp options. The "home.resource" option must be a key of "resources"'
      )
    })

  test('throw InvalidArgumentsException when home.view is {label}')
    .with([
      { label: 'missing', view: undefined },
      { label: 'empty', view: '' },
      { label: 'a number', view: 1 },
    ])
    .run(({ assert }, { view }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({ home: { resource: 'invoices', view } }),
        'Invalid defineApp options. The "home.view" option must be a non-empty string'
      )
    })

  test('throw InvalidArgumentsException when navigation is {label}')
    .with([
      { label: 'missing', navigation: undefined },
      { label: 'an object', navigation: {} },
      { label: 'a string', navigation: 'Invoices' },
    ])
    .run(({ assert }, { navigation }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({ navigation }),
        'Invalid defineApp options. The "navigation" option must be an array'
      )
    })

  test('throw InvalidArgumentsException when the label of a navigation entry is {label}')
    .with([
      { label: 'missing', entry: { to: { resource: 'customers', view: 'index' } } },
      { label: 'empty', entry: { label: '', to: { resource: 'customers', view: 'index' } } },
      { label: 'a number', entry: { label: 3, to: { resource: 'customers', view: 'index' } } },
      { label: 'in an entry that is null', entry: null },
    ])
    .run(({ assert }, { entry }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({
          navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }, entry],
        }),
        'Invalid defineApp options. The "navigation[1].label" option must be a non-empty string'
      )
    })

  test('throw InvalidArgumentsException when the resource of a navigation entry is {label}')
    .with([
      { label: 'not in the map', to: { resource: 'payments', view: 'index' } },
      { label: '"constructor"', to: { resource: 'constructor', view: 'index' } },
      { label: '"__proto__"', to: { resource: '__proto__', view: 'index' } },
      { label: 'missing', to: { view: 'index' } },
      { label: 'in a "to" that is missing', to: undefined },
    ])
    .run(({ assert }, { to }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to },
          ],
        }),
        'Invalid defineApp options. The "navigation[1].to.resource" option must be a key of "resources"'
      )
    })

  test('throw InvalidArgumentsException when the view of a navigation entry is {label}')
    .with([
      { label: 'missing', view: undefined },
      { label: 'empty', view: '' },
      { label: 'a number', view: 1 },
    ])
    .run(({ assert }, { view }) => {
      assertInvalidAppDefinition(
        assert,
        createAppDefinition({
          navigation: [
            { label: 'Invoices', to: { resource: 'invoices', view: 'index' } },
            { label: 'Customers', to: { resource: 'customers', view } },
          ],
        }),
        'Invalid defineApp options. The "navigation[1].to.view" option must be a non-empty string'
      )
    })
})
