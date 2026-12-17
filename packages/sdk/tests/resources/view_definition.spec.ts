/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { defineResource } from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import { appOf, note, VERSION } from '../helpers/resources.ts'

test.group('ViewDefinition', () => {
  test('wrap one node of the handler in a success response with content', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => note(`Invoice ${ctx.params.id}`))

    const response = await appOf(invoices).renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'show',
        args: ['7'],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Invoice 7' }],
    })
  })

  test('wrap a list of nodes of the handler in a success response with content', async ({
    assert,
  }) => {
    const invoices = defineResource('invoices')
    invoices.view('index').use(async () => [note('Paid'), note('Due')])

    const response = await appOf(invoices).renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'index',
        args: [],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [
        { kind: 'note', title: 'Paid' },
        { kind: 'note', title: 'Due' },
      ],
    })
  })

  test('give the Backlit response that the handler returns', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('show', ['id']).use((ctx) => ctx.notFound(`No invoice ${ctx.params.id}`))

    const response = await appOf(invoices).renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'show',
        args: ['9'],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'error',
      status: 404,
      message: 'No invoice 9',
    })
  })

  test('run the handler of the last .use()', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices
      .view('index')
      .use(() => note('First'))
      .use(() => note('Second'))

    const response = await appOf(invoices).renderView(
      new ContextFactory().merge({ kind: 'view', user: {} }).create(),
      {
        resource: 'invoices',
        view: 'index',
        args: [],
      }
    )

    assert.deepEqual(response, {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Second' }],
    })
  })

  test('throw RuntimeException for a view with no handler', async ({ assert }) => {
    const invoices = defineResource('invoices')
    invoices.view('index')

    await assert.rejects(
      () =>
        appOf(invoices).renderView(
          new ContextFactory().merge({ kind: 'view', user: {} }).create(),
          {
            resource: 'invoices',
            view: 'index',
            args: [],
          }
        ),
      'The view "invoices.index" has no handler. Give it one with ".use()"'
    )
  })
})
