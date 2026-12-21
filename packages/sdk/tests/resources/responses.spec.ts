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
import packageJson from '../../package.json' with { type: 'json' }

test.group('Context helpers | success', () => {
  test('return a success response without content', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().success(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('return a single node in a success response', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory()
        .merge({ kind: 'view' })
        .create()
        .success({ kind: 'note', title: 'Paid' }),
      {
        backlit: packageJson.version,
        type: 'success',
        status: 200,
        content: [{ kind: 'note', title: 'Paid' }],
      }
    )
  })

  test('return a list of nodes in a success response', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory()
        .merge({ kind: 'view' })
        .create()
        .success([
          { kind: 'note', title: 'Paid' },
          { kind: 'note', title: 'Due' },
        ]),
      {
        backlit: packageJson.version,
        type: 'success',
        status: 200,
        content: [
          { kind: 'note', title: 'Paid' },
          { kind: 'note', title: 'Due' },
        ],
      }
    )
  })
})

test.group('Context helpers | redirect', () => {
  test('redirect to a view with the supplied arguments', ({ assert }) => {
    const show = defineResource('invoices')
      .view('show', ['id'])
      .use(() => ({ kind: 'note', title: 'Invoice' }))

    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().redirect(show, ['7']),
      {
        backlit: packageJson.version,
        type: 'redirect',
        status: 200,
        to: { resource: 'invoices', view: 'show', args: ['7'] },
      }
    )
  })

  test('redirect to a parameterless view without arguments', ({ assert }) => {
    const index = defineResource('invoices')
      .view('index')
      .use(() => ({ kind: 'note', title: 'Invoices' }))

    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().redirect(index), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'index', args: [] },
    })
  })

  test('redirect to a URL', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory()
        .merge({ kind: 'action' })
        .create()
        .redirect({ url: 'https://example.com/billing' }),
      {
        backlit: packageJson.version,
        type: 'redirect',
        status: 200,
        to: { url: 'https://example.com/billing' },
      }
    )
  })
})

test.group('Context helpers | errors', () => {
  test('return 404 with the default message "Not found"', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'view' }).create().notFound(), {
      backlit: packageJson.version,
      type: 'error',
      status: 404,
      message: 'Not found',
    })
  })

  test('return 404 with a custom message', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory().merge({ kind: 'view' }).create().notFound('Invoice not found'),
      {
        backlit: packageJson.version,
        type: 'error',
        status: 404,
        message: 'Invoice not found',
      }
    )
  })

  test('default to status 400 for an error', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().fail('The invoice is locked'),
      {
        backlit: packageJson.version,
        type: 'error',
        status: 400,
        message: 'The invoice is locked',
      }
    )
  })

  test('return an error with the supplied status', ({ assert }) => {
    assert.deepEqual(
      new ContextFactory()
        .merge({ kind: 'action' })
        .create()
        .fail('The invoice is already paid', 409),
      {
        backlit: packageJson.version,
        type: 'error',
        status: 409,
        message: 'The invoice is already paid',
      }
    )
  })
})

test.group('Context helpers | refresh', () => {
  test('request a page refresh', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refresh(), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
    })
  })

  test('request a zone refresh using the default zone ID', ({ assert }) => {
    const payments = defineResource('invoices')
      .zone('payments', ['id'])
      .use(() => ({ kind: 'note', title: 'Payments' }))

    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().refreshZone(payments, ['7']),
      {
        backlit: packageJson.version,
        type: 'refresh',
        status: 200,
        zones: ['invoices_payments_7'],
      }
    )
  })

  test('request a refresh for a parameterless zone', ({ assert }) => {
    const totals = defineResource('invoices')
      .zone('totals')
      .use(() => ({ kind: 'note', title: 'Totals' }))

    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refreshZone(totals), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
      zones: ['invoices_totals'],
    })
  })
})
