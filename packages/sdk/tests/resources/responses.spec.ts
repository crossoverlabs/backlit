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
import { contextOf, note, VERSION } from '../helpers/resources.ts'

test.group('Context helpers | success', () => {
  test('give a success response with no content', ({ assert }) => {
    assert.deepEqual(contextOf('action').success(), {
      backlit: VERSION,
      type: 'success',
      status: 200,
    })
  })

  test('give one node as the content of a success response', ({ assert }) => {
    assert.deepEqual(contextOf('view').success(note('Paid')), {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [{ kind: 'note', title: 'Paid' }],
    })
  })

  test('give a list of nodes as the content of a success response', ({ assert }) => {
    assert.deepEqual(contextOf('view').success([note('Paid'), note('Due')]), {
      backlit: VERSION,
      type: 'success',
      status: 200,
      content: [
        { kind: 'note', title: 'Paid' },
        { kind: 'note', title: 'Due' },
      ],
    })
  })
})

test.group('Context helpers | redirect', () => {
  test('give a redirect to a view with the values of its args', ({ assert }) => {
    const show = defineResource('invoices').view('show', ['id'])

    assert.deepEqual(contextOf('action').redirect(show, ['7']), {
      backlit: VERSION,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'show', args: ['7'] },
    })
  })

  test('give a redirect to a view with no params and no args', ({ assert }) => {
    const index = defineResource('invoices').view('index')

    assert.deepEqual(contextOf('action').redirect(index), {
      backlit: VERSION,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'index', args: [] },
    })
  })

  test('give a redirect to a URL', ({ assert }) => {
    assert.deepEqual(contextOf('action').redirect({ url: 'https://example.com/billing' }), {
      backlit: VERSION,
      type: 'redirect',
      status: 200,
      to: { url: 'https://example.com/billing' },
    })
  })
})

test.group('Context helpers | errors', () => {
  test('give a 404 with the message Not found by default', ({ assert }) => {
    assert.deepEqual(contextOf('view').notFound(), {
      backlit: VERSION,
      type: 'error',
      status: 404,
      message: 'Not found',
    })
  })

  test('give a 404 with the message of the call', ({ assert }) => {
    assert.deepEqual(contextOf('view').notFound('Invoice not found'), {
      backlit: VERSION,
      type: 'error',
      status: 404,
      message: 'Invoice not found',
    })
  })

  test('give an error with status 400 by default', ({ assert }) => {
    assert.deepEqual(contextOf('action').fail('The invoice is locked'), {
      backlit: VERSION,
      type: 'error',
      status: 400,
      message: 'The invoice is locked',
    })
  })

  test('give an error with the status of the call', ({ assert }) => {
    assert.deepEqual(contextOf('action').fail('The invoice is already paid', 409), {
      backlit: VERSION,
      type: 'error',
      status: 409,
      message: 'The invoice is already paid',
    })
  })
})

test.group('Context helpers | refresh', () => {
  test('give a refresh of the page', ({ assert }) => {
    assert.deepEqual(contextOf('action').refresh(), {
      backlit: VERSION,
      type: 'refresh',
      status: 200,
    })
  })

  test('give a refresh of one zone by its default ID', ({ assert }) => {
    const payments = defineResource('invoices').zone('payments', ['id'])

    assert.deepEqual(contextOf('action').refreshZone(payments, ['7']), {
      backlit: VERSION,
      type: 'refresh',
      status: 200,
      zones: ['invoices_payments_7'],
    })
  })

  test('give a refresh of a zone with no params', ({ assert }) => {
    const totals = defineResource('invoices').zone('totals')

    assert.deepEqual(contextOf('action').refreshZone(totals), {
      backlit: VERSION,
      type: 'refresh',
      status: 200,
      zones: ['invoices_totals'],
    })
  })
})
