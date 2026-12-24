/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import {
  blocks,
  defineResource,
  HttpException,
  NotFoundException,
  ValidationException,
} from '../../src/main.ts'
import { ContextFactory } from '../../src/factories/main.ts'
import packageJson from '../../package.json' with { type: 'json' }

test.group('Context helpers | success', () => {
  test('return an empty success response synchronously', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().success(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })
})

test.group('Context helpers | redirect', () => {
  test('redirect to a view with the supplied arguments', ({ assert }) => {
    const show = defineResource('invoices')
      .view('show', ['id'])
      .use(() => blocks.callout('Invoice'))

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

  test('omit args when redirecting to a parameterless view', ({ assert }) => {
    const index = defineResource('invoices')
      .view('index')
      .use(() => blocks.callout('Invoices'))

    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().redirect(index), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'index' },
    })
  })

  test('redirect to a stateful view with the supplied arguments', ({ assert }) => {
    const show = defineResource('invoices')
      .view('show', ['id'])
      .state({ page: { parse: (raw) => (typeof raw === 'string' ? Number(raw) : 1) } })
      .use(() => blocks.callout('Invoice'))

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
  test('throw NotFoundException with the default message "Not found"', ({ assert }) => {
    assert.plan(3)
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    try {
      ctx.notFound()
    } catch (error) {
      assert.instanceOf(error, NotFoundException)
      assert.equal((error as NotFoundException).status, 404)
      assert.equal((error as NotFoundException).message, 'Not found')
    }
  })

  test('throw NotFoundException with a custom message', ({ assert }) => {
    assert.plan(3)
    const ctx = new ContextFactory().merge({ kind: 'view' }).create()

    try {
      ctx.notFound('Invoice not found')
    } catch (error) {
      assert.instanceOf(error, NotFoundException)
      assert.equal((error as NotFoundException).status, 404)
      assert.equal((error as NotFoundException).message, 'Invoice not found')
    }
  })

  test('throw HttpException with default status 400 from fail', ({ assert }) => {
    assert.plan(3)
    const ctx = new ContextFactory().merge({ kind: 'action' }).create()

    try {
      ctx.fail('The invoice is locked')
    } catch (error) {
      assert.instanceOf(error, HttpException)
      assert.equal((error as HttpException).status, 400)
      assert.equal((error as HttpException).message, 'The invoice is locked')
    }
  })

  test('throw HttpException with the supplied status from fail', ({ assert }) => {
    assert.plan(3)
    const ctx = new ContextFactory().merge({ kind: 'action' }).create()

    try {
      ctx.fail('The invoice is already paid', 409)
    } catch (error) {
      assert.instanceOf(error, HttpException)
      assert.equal((error as HttpException).status, 409)
      assert.equal((error as HttpException).message, 'The invoice is already paid')
    }
  })

  test('throw ValidationException with grouped fields from validationError', ({ assert }) => {
    assert.plan(3)
    const ctx = new ContextFactory().merge({ kind: 'action' }).create()

    try {
      ctx.validationError({ email: ['The email is already taken'] })
    } catch (error) {
      assert.instanceOf(error, ValidationException)
      assert.equal((error as ValidationException).status, 422)
      assert.deepEqual((error as ValidationException).fields, {
        email: ['The email is already taken'],
      })
    }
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

  test('request an enclosing zone refresh', ({ assert }) => {
    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refreshCurrentZone(), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
      scope: 'zone',
    })
  })

  test('request a zone refresh by address with arguments', ({ assert }) => {
    const payments = defineResource('invoices')
      .zone('payments', ['id'])
      .use(() => blocks.callout('Payments'))

    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().refreshZone(payments, ['7']),
      {
        backlit: packageJson.version,
        type: 'refresh',
        status: 200,
        zones: [{ resource: 'invoices', zone: 'payments', args: ['7'] }],
      }
    )
  })

  test('request a zone refresh for a stateful zone with embedData', ({ assert }) => {
    const payments = defineResource('invoices')
      .zone('payments', ['id'])
      .embedData<{ total: number }>()
      .state({ page: { parse: (raw) => (typeof raw === 'string' ? Number(raw) : 1) } })
      .use(() => blocks.callout('Payments'))

    assert.deepEqual(
      new ContextFactory().merge({ kind: 'action' }).create().refreshZone(payments, ['7']),
      {
        backlit: packageJson.version,
        type: 'refresh',
        status: 200,
        zones: [{ resource: 'invoices', zone: 'payments', args: ['7'] }],
      }
    )
  })

  test('omit args when requesting a refresh for a parameterless zone', ({ assert }) => {
    const totals = defineResource('invoices')
      .zone('totals')
      .use(() => blocks.callout('Totals'))

    assert.deepEqual(new ContextFactory().merge({ kind: 'action' }).create().refreshZone(totals), {
      backlit: packageJson.version,
      type: 'refresh',
      status: 200,
      zones: [{ resource: 'invoices', zone: 'totals' }],
    })
  })
})
