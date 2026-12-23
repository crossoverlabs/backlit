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
import * as z from 'zod'

import { startAdonisJsApp } from '../helpers/adonisjs.ts'
import { blocks, defineApp, defineResource, type Context, type Middleware } from '../../src/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('AdonisJS adapter | resources', () => {
  test('render the content returned by a resource view', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .public()
      .use(() => blocks.callout('Invoices'))
    const { url } = await startAdonisJsApp(
      defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      })
    )

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Invoices' }],
    })
  })

  test('return 500 and report a RuntimeException to onError for a view without a handler', async ({
    assert,
  }) => {
    const reported: { error: unknown; ctx: Context }[] = []
    const invoices = defineResource('invoices')
    invoices.view('index').public()
    const { url } = await startAdonisJsApp(
      defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      }),
      {
        onError: (reportedError, ctx) => void reported.push({ error: reportedError, ctx }),
      }
    )

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 500,
      message: 'Server error',
    })
    assert.lengthOf(reported, 1)
    assert.instanceOf(reported[0]?.error, RuntimeException)
    assert.equal(
      (reported[0]?.error as Error).message,
      'The view "invoices.index" has no handler. Register a handler with .use()'
    )
  })

  test('preserve the response middleware returns from a context helper', async ({ assert }) => {
    const invokedActions: string[] = []
    const rejectBillingRequest: Middleware = async (ctx) => ctx.fail('The billing is closed', 503)
    const invoices = defineResource('invoices')
    invoices
      .action('archive')
      .public()
      .use(() => {
        invokedActions.push('archive')
        return undefined
      })
    const { url } = await startAdonisJsApp(
      defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      }),
      { middleware: [rejectBillingRequest] }
    )

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, { method: 'POST' })

    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 503,
      message: 'The billing is closed',
    })
    assert.deepEqual(invokedActions, [])
  })

  test('convert self-handled errors thrown by an embedded zone into HTTP error replies without calling onError', async ({
    assert,
  }) => {
    const reported: unknown[] = []
    const invoices = defineResource('invoices')
    const secret = invoices.zone('secret').use(() => blocks.callout('Secret'))
    const missing = invoices
      .zone('missing')
      .public()
      .use((ctx) => ctx.notFound('Payments missing'))
    invoices
      .view('private_embed')
      .public()
      .use(() => blocks.embed(secret))
    invoices
      .view('missing_embed')
      .public()
      .use(() => [blocks.callout('Header'), blocks.embed(missing)])
    const { url } = await startAdonisJsApp(
      defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'private_embed' },
        navigation: [],
      }),
      {
        onError: (error) => {
          reported.push(error)
        },
      }
    )

    const unauthorized = await fetch(`${url}/backlit/views/invoices/private_embed`)
    const notFound = await fetch(`${url}/backlit/views/invoices/missing_embed`)

    assert.equal(unauthorized.status, 401)
    assert.deepEqual(await unauthorized.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 401,
      message: 'Sign in to see this zone',
    })
    assert.equal(notFound.status, 404)
    assert.deepEqual(await notFound.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Payments missing',
    })
    assert.deepEqual(reported, [])
  })

  test('convert action schema validation failure into HTTP 422 without calling onError', async ({
    assert,
  }) => {
    const reported: unknown[] = []
    const invoices = defineResource('invoices')
    invoices
      .action('approve', [], z.object({ note: z.string().min(3, 'Write at least 3 characters') }))
      .public()
      .use(() => undefined)
    const { url } = await startAdonisJsApp(
      defineApp({
        title: 'Test',
        resources: { invoices: async () => ({ default: invoices }) },
        home: { resource: 'invoices', view: 'index' },
        navigation: [],
      }),
      {
        onError: (error) => {
          reported.push(error)
        },
      }
    )

    const response = await fetch(`${url}/backlit/actions/invoices/approve`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ note: 'ok' }),
    })

    assert.equal(response.status, 422)
    assert.deepEqual(await response.json(), {
      backlit: packageJson.version,
      type: 'error',
      status: 422,
      message: 'Validation failed',
      fields: { note: ['Write at least 3 characters'] },
    })
    assert.deepEqual(reported, [])
  })
})
