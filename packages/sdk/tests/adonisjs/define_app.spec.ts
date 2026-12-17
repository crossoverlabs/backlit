/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { error, startAdonisJsApp, VERSION } from '../helpers/adonisjs.ts'
import { createResourceMapsWithImportLog } from '../helpers/resource_map.ts'
import { defineApp, type Context } from '../../src/main.ts'

test.group('AdonisJS adapter | defineApp', () => {
  test('serve the manifest without importing any resources', async ({ assert }) => {
    const { resources, importAttempts } = createResourceMapsWithImportLog()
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
      backlit: VERSION,
      title: 'Acme admin',
      home: { resource: 'invoices', view: 'index' },
      navigation: [{ label: 'Invoices', to: { resource: 'invoices', view: 'index' } }],
    })
    assert.deepEqual(importAttempts, [])
  })

  test('return 500 and pass the original import error to onError', async ({ assert }) => {
    const reported: unknown[] = []
    const { resourcesThatFailFirstImport, firstImportError } = createResourceMapsWithImportLog()
    const app = defineApp({
      title: 'Acme admin',
      resources: resourcesThatFailFirstImport,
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
    assert.deepEqual(await response.json(), error(500, 'Server error'))
    assert.deepEqual(reported, [firstImportError])
  })

  test('retry a failed import and render the view on the next request', async ({ assert }) => {
    const { resourcesThatFailFirstImport, importAttempts } = createResourceMapsWithImportLog()
    const app = defineApp({
      title: 'Acme admin',
      resources: resourcesThatFailFirstImport,
      home: { resource: 'invoices', view: 'index' },
      navigation: [],
    })
    const { url } = await startAdonisJsApp({ app, adapter: { onError: () => undefined } })
    await fetch(`${url}/backlit/views/invoices/index`)

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoices' }],
    })
    assert.deepEqual(importAttempts, ['invoices', 'invoices'])
  })
})
