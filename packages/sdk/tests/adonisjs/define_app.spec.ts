/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { startAdonisJsApp } from '../helpers/adonisjs.ts'
import { ResourceLoadersFactory } from '../factories/resource_loaders_factory.ts'
import { blocks, defineApp, defineResource, type Context, type Defect } from '../../src/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('AdonisJS adapter | defineApp', () => {
  test('serve the manifest without importing any resources', async ({ assert }) => {
    const { resources, importAttempts } = new ResourceLoadersFactory({
      invoices: () => import('../fixtures/resources/invoices.ts'),
      customers: () => import('../fixtures/resources/customers.ts'),
    }).create()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    })
    const { url } = await startAdonisJsApp(app)

    const response = await fetch(`${url}/backlit/manifest`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      title: 'Acme admin',
      home: { resource: 'invoices', view: 'index' },
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    })
    assert.deepEqual(importAttempts, [])
  })

  test('return 500 and pass the original import error to onError', async ({ assert }) => {
    const reported: unknown[] = []
    const importError = new Error('The disk is busy')
    const app = defineApp({
      title: 'Acme admin',
      resources: {
        invoices: () => Promise.reject(importError),
      },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const { url } = await startAdonisJsApp(app, {
      onError: (reportedError: unknown, _ctx: Context) => void reported.push(reportedError),
    })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 500,
      message: 'Server error',
    })
    assert.lengthOf(reported, 1)
    assert.strictEqual(reported[0], importError)
  })

  test('render the view on the next request after a failed import', async ({ assert }) => {
    const firstImportError = new Error('The disk is busy')
    const unexpectedErrors: unknown[] = []
    const { resources } = new ResourceLoadersFactory({
      invoices: () => import('../fixtures/resources/invoices.ts'),
    })
      .rejectFirstImport('invoices', firstImportError)
      .create()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const { url } = await startAdonisJsApp(app, {
      onError: (error) => {
        /** Record any unexpected error other than the setup import failure. */
        if (error !== firstImportError) {
          unexpectedErrors.push(error)
        }
      },
    })
    await fetch(`${url}/backlit/views/invoices/index`)

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.deepEqual(unexpectedErrors, [])
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Invoices' }],
    })
  })

  test('retry importing the resource on the next request after a failed import', async ({
    assert,
  }) => {
    const firstImportError = new Error('The disk is busy')
    const unexpectedErrors: unknown[] = []
    const { resources, importAttempts } = new ResourceLoadersFactory({
      invoices: () => import('../fixtures/resources/invoices.ts'),
    })
      .rejectFirstImport('invoices', firstImportError)
      .create()
    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const { url } = await startAdonisJsApp(app, {
      onError: (error) => {
        /** Record any unexpected error other than the setup import failure. */
        if (error !== firstImportError) {
          unexpectedErrors.push(error)
        }
      },
    })
    await fetch(`${url}/backlit/views/invoices/index`)

    await fetch(`${url}/backlit/views/invoices/index`)

    assert.deepEqual(unexpectedErrors, [])
    assert.deepEqual(importAttempts, ['invoices', 'invoices'])
  })

  test('deliver defects reported during a request to the onDefect callback of defineApp', async ({
    assert,
  }) => {
    const reported: { defect: Defect; kind: string; resource: string; name: string }[] = []
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .public()
      .use((ctx) => {
        ctx.reportDefect('Unknown tone "brand"')
        return blocks.callout('Invoices')
      })
    const app = defineApp({
      title: 'Acme admin',
      resources: { invoices: async () => ({ default: invoices }) },
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
      onDefect: (defect, ctx) => {
        reported.push({ defect, kind: ctx.kind, resource: ctx.resource, name: ctx.name })
      },
    })
    const { url } = await startAdonisJsApp(app)

    await fetch(`${url}/backlit/views/invoices/index`)

    assert.deepEqual(reported, [
      {
        defect: { message: 'Unknown tone "brand"' },
        kind: 'view',
        resource: 'invoices',
        name: 'index',
      },
    ])
  })
})
