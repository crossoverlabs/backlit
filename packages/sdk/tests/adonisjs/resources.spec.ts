/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { error, startAdonisJsApp } from '../helpers/adonisjs.ts'
import { note, VERSION } from '../helpers/resources.ts'
import { ResourcesResolver } from '../helpers/resources_resolver.ts'
import { defineResource, type Context, type Middleware } from '../../src/main.ts'

test.group('AdonisJS adapter | resources', () => {
  test('render a view of a resource with its content', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .public()
      .use(() => note('Invoices'))
    const { url } = await startAdonisJsApp({ resolver: new ResourcesResolver([invoices]) })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoices' }],
    })
  })

  test('give the error response 500 and the RuntimeException of a view with no handler to onError', async ({
    assert,
  }) => {
    const reported: { error: unknown; ctx: Context }[] = []
    const invoices = defineResource('invoices')
    invoices.view('index').public()
    const { url } = await startAdonisJsApp({
      resolver: new ResourcesResolver([invoices]),
      adapter: {
        onError: (reportedError, ctx) => void reported.push({ error: reportedError, ctx }),
      },
    })

    const response = await fetch(`${url}/backlit/views/invoices/index`)

    assert.equal(response.status, 500)
    assert.deepEqual(await response.json(), error(500, 'Server error'))
    assert.lengthOf(reported, 1)
    assert.equal((reported[0]?.error as Error).name, 'RuntimeException')
    assert.equal(
      (reported[0]?.error as Error).message,
      'The view "invoices.index" has no handler. Give it one with ".use()"'
    )
  })

  test('give the response of a ctx helper that a middleware returns', async ({ assert }) => {
    const ran: string[] = []
    const closedOnSunday: Middleware = async (ctx) => ctx.fail('The billing is closed', 503)
    const invoices = defineResource('invoices')
    invoices
      .action('archive')
      .public()
      .use(() => {
        ran.push('archive')
        return undefined
      })
    const { url } = await startAdonisJsApp({
      resolver: new ResourcesResolver([invoices]),
      adapter: { middleware: [closedOnSunday] },
    })

    const response = await fetch(`${url}/backlit/actions/invoices/archive`, { method: 'POST' })

    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), {
      backlit: VERSION,
      type: 'error',
      status: 503,
      message: 'The billing is closed',
    })
    assert.deepEqual(ran, [])
  })
})
