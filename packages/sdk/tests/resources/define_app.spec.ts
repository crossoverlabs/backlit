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

import { ContextFactory } from '../../src/factories/main.ts'
import { ResourceLoadersFactory } from '../factories/resource_loaders_factory.ts'
import { App, defineApp, type AppConfig, type DefectReporter } from '../../src/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('defineApp', () => {
  const appResources = {
    invoices: () => import('../fixtures/resources/invoices.ts'),
    customers: () => import('../fixtures/resources/customers.ts'),
  }
  const appConfig = {
    title: 'Acme admin',
    resources: appResources,
    home: { resource: 'invoices', view: 'index' },
    navigation: [],
  } satisfies AppConfig<typeof appResources>

  test('return a Foundation App instance', ({ assert }) => {
    const app = defineApp(appConfig)

    assert.instanceOf(app, App)
  })

  test('return the manifest without importing any resources', ({ assert }) => {
    const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()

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
      backlit: packageJson.version,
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
    const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()
    const app = defineApp({ ...appConfig, resources })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    await resolved?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())

    assert.deepEqual(importAttempts, ['invoices'])
  })

  test('share one import across lookups for the same resource', async ({ assert }) => {
    const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()
    const app = defineApp({ ...appConfig, resources })

    const [firstView, secondView] = await Promise.all([
      app.resolve({ kind: 'view', resource: 'invoices', name: 'index', args: [] }),
      app.resolve({ kind: 'view', resource: 'invoices', name: 'index', args: [] }),
    ])
    await firstView?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())
    await secondView?.execute(new ContextFactory().merge({ kind: 'view', user: {} }).create())

    const zone = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })
    await zone?.execute(new ContextFactory().merge({ kind: 'zone', user: {} }).create())

    const action = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })
    await action?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      undefined
    )

    assert.deepEqual(importAttempts, ['invoices'])
  })

  test('render a registered view', async ({ assert }) => {
    const app = defineApp(appConfig)

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const result = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Invoices' }],
    })
  })

  test('render a registered zone', async ({ assert }) => {
    const app = defineApp(appConfig)

    const resolved = await app.resolve({
      kind: 'zone',
      resource: 'invoices',
      name: 'payments',
      args: ['7'],
    })
    const result = await resolved?.execute(
      new ContextFactory().merge({ kind: 'zone', args: ['7'], user: {} }).create()
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [
        {
          kind: 'zone',
          id: 'invoices_payments_7',
          address: { resource: 'invoices', zone: 'payments', args: ['7'] },
          slots: { content: [{ kind: 'callout', title: 'Payments of invoice 7' }] },
        },
      ],
    })
  })

  test('invoke a registered action', async ({ assert }) => {
    const app = defineApp(appConfig)

    const resolved = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'approve',
      args: ['7'],
    })
    const result = await resolved?.execute(
      new ContextFactory().merge({ kind: 'action', user: {} }).create(),
      undefined
    )

    assert.deepEqual(result, { backlit: packageJson.version, type: 'refresh', status: 200 })
  })

  test('return null for a view on the unregistered resource "{resource}"')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()
      const app = defineApp({ ...appConfig, resources })

      const resolved = await app.resolve({ kind: 'view', resource, name: 'index', args: [] })

      assert.isNull(resolved)
      assert.deepEqual(importAttempts, [])
    })

  test('return null for a zone on the unregistered resource "{resource}"')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()
      const app = defineApp({ ...appConfig, resources })

      const resolved = await app.resolve({ kind: 'zone', resource, name: 'payments', args: ['7'] })

      assert.isNull(resolved)
      assert.deepEqual(importAttempts, [])
    })

  test('return null for an action on the unregistered resource "{resource}"')
    .with([{ resource: 'payments' }, { resource: 'constructor' }, { resource: '__proto__' }])
    .run(async ({ assert }, { resource }) => {
      const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()
      const app = defineApp({ ...appConfig, resources })

      const resolved = await app.resolve({
        kind: 'action',
        resource,
        name: 'approve',
        args: ['7'],
      })

      assert.isNull(resolved)
      assert.deepEqual(importAttempts, [])
    })

  test('return null for unknown views, zones and actions on a registered resource', async ({
    assert,
  }) => {
    const app = defineApp(appConfig)

    const view = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'archive',
      args: [],
    })
    const zone = await app.resolve({ kind: 'zone', resource: 'invoices', name: 'notes', args: [] })
    const action = await app.resolve({
      kind: 'action',
      resource: 'invoices',
      name: 'void',
      args: [],
    })

    assert.deepEqual([view, zone, action], [null, null, null])
  })

  test('throw RuntimeException on first access if the resource name differs from its map key', async ({
    assert,
  }) => {
    const app = defineApp({
      title: 'Acme admin',
      resources: {
        customers: () => import('../fixtures/resources/clients.ts'),
      },
      home: { resource: 'customers', view: 'index' },
      navigation: [],
    })

    await assert.rejects(
      () => app.resolve({ kind: 'view', resource: 'customers', name: 'index', args: [] }),
      RuntimeException,
      'The module registered as "customers" defines the resource "clients". Use the same name in the resource map and defineResource()'
    )
  })

  test('throw RuntimeException on first access if the module lacks a default export', async ({
    assert,
  }) => {
    const app = defineApp({
      title: 'Acme admin',
      resources: {
        /** @ts-expect-error -- the module deliberately omits its default export */
        invoices: () => import('../fixtures/resources/no_default.ts'),
      },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    await assert.rejects(
      () => app.resolve({ kind: 'view', resource: 'invoices', name: 'index', args: [] }),
      RuntimeException,
      `The module registered as "invoices" must export a Resource as its default export. Set the default export to defineResource('invoices')`
    )
  })

  test('throw RuntimeException on first access if the default export is not a Resource', async ({
    assert,
  }) => {
    const app = defineApp({
      title: 'Acme admin',
      resources: {
        /** @ts-expect-error -- testing a non-Resource default export at runtime */
        invoices: async () => ({ default: { name: 'invoices' } }),
      },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    await assert.rejects(
      () => app.resolve({ kind: 'view', resource: 'invoices', name: 'index', args: [] }),
      RuntimeException,
      `The module registered as "invoices" must export a Resource as its default export. Set the default export to defineResource('invoices')`
    )
  })

  test('propagate the original resource import error', async ({ assert }) => {
    const importError = new Error('The disk is busy')
    const app = defineApp({
      title: 'Acme admin',
      resources: {
        invoices: () => Promise.reject(importError),
      },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })

    const resolvePromise = app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    await assert.rejects(() => resolvePromise, 'The disk is busy')
    assert.strictEqual(await resolvePromise.catch((error: unknown) => error), importError)
  })

  test('render the view on the next lookup after a failed resource import', async ({ assert }) => {
    const firstImportError = new Error('The disk is busy')
    const { resources } = new ResourceLoadersFactory({
      invoices: appResources.invoices,
    })
      .rejectFirstImport('invoices', firstImportError)
      .create()
    const app = defineApp({ ...appConfig, resources })
    await app
      .resolve({ kind: 'view', resource: 'invoices', name: 'index', args: [] })
      .catch((error: unknown) => {
        /** Ignore only the expected first-import failure from setup. */
        if (error !== firstImportError) {
          throw error
        }
      })

    const resolved = await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })
    const result = await resolved?.execute(
      new ContextFactory().merge({ kind: 'view', user: {} }).create()
    )

    assert.deepEqual(result, {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Invoices' }],
    })
  })

  test('attempt a second import on the next lookup after a failed resource import', async ({
    assert,
  }) => {
    const firstImportError = new Error('The disk is busy')
    const { resources, importAttempts } = new ResourceLoadersFactory({
      invoices: appResources.invoices,
    })
      .rejectFirstImport('invoices', firstImportError)
      .create()
    const app = defineApp({ ...appConfig, resources })
    await app
      .resolve({ kind: 'view', resource: 'invoices', name: 'index', args: [] })
      .catch((error: unknown) => {
        /** Ignore only the expected first-import failure from setup. */
        if (error !== firstImportError) {
          throw error
        }
      })

    await app.resolve({
      kind: 'view',
      resource: 'invoices',
      name: 'index',
      args: [],
    })

    assert.deepEqual(importAttempts, ['invoices', 'invoices'])
  })

  test('forward onDefect to the created Foundation App', ({ assert }) => {
    const onDefect: DefectReporter = () => {}

    const app = defineApp({ ...appConfig, onDefect })

    assert.strictEqual(app.getDefectReporter(), onDefect)
  })

  test('leave the app defect reporter undefined when onDefect is omitted', ({ assert }) => {
    const app = defineApp(appConfig)

    assert.isUndefined(app.getDefectReporter())
  })

  test('accept an unknown view name without loading the resource', ({ assert }) => {
    const { resources, importAttempts } = new ResourceLoadersFactory(appResources).create()

    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'archive' },
      navigation: [{ label: 'Customers', to: { resource: 'customers', view: 'archive' } }],
    })

    assert.deepEqual(app.getManifest()?.home, { resource: 'invoices', view: 'archive' })
    assert.deepEqual(importAttempts, [])
  })
})
