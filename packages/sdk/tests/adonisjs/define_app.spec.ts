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
import { defineApp, type Context } from '../../src/main.ts'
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
    const { url } = await startAdonisJsApp({ app })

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
    const { url } = await startAdonisJsApp({
      app,
      adapter: {
        onError: (reportedError: unknown, _ctx: Context) => void reported.push(reportedError),
      },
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

  test('retry a failed import and render the view on the next request', async ({ assert }) => {
    const { resources, importAttempts } = new ResourceLoadersFactory({
      invoices: () => import('../fixtures/resources/invoices.ts'),
    })
      .rejectFirstImport('invoices', new Error('The disk is busy'))
      .create()

    const app = defineApp({
      title: 'Acme admin',
      resources,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const { url } = await startAdonisJsApp({ app, adapter: { onError: () => undefined } })
    const firstResponse = await fetch(`${url}/backlit/views/invoices/index`)
    assert.equal(firstResponse.status, 500)

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoices' }],
    })
    assert.deepEqual(importAttempts, ['invoices', 'invoices'])
  })
})
