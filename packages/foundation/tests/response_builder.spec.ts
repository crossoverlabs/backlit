/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import packageJson from '../package.json' with { type: 'json' }
import { ResponseBuilder, responseBuilder } from '../src/main.ts'

test.group('ResponseBuilder', () => {
  test('build view, zone and action success responses stamped with the package version', ({
    assert,
  }) => {
    const embedNode = {
      kind: 'embed' as const,
      id: 'totals',
      address: { resource: 'invoices', zone: 'totals', args: ['42'] },
      slots: { content: [] },
    }
    const zoneContent = [{ kind: 'callout' as const, title: 'Paid' }, embedNode]

    assert.deepEqual(responseBuilder.viewSuccess([{ kind: 'callout', title: 'Paid' }]), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: [{ kind: 'callout', title: 'Paid' }],
    })
    assert.deepEqual(responseBuilder.zoneSuccess(zoneContent), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
      content: zoneContent,
    })
    assert.deepEqual(responseBuilder.actionSuccess(), {
      backlit: packageJson.version,
      type: 'success',
      status: 200,
    })
  })

  test('omit empty args on redirectToView and refreshZones', ({ assert }) => {
    assert.deepEqual(responseBuilder.redirectToView('invoices', 'index'), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'index' },
    })
    assert.deepEqual(responseBuilder.redirectToView('invoices', 'show', ['42']), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { resource: 'invoices', view: 'show', args: ['42'] },
    })
    assert.deepEqual(responseBuilder.redirectToUrl('https://example.com'), {
      backlit: packageJson.version,
      type: 'redirect',
      status: 200,
      to: { url: 'https://example.com' },
    })
    assert.deepEqual(
      responseBuilder.refreshZones([
        { resource: 'invoices', zone: 'totals', args: [] },
        { resource: 'invoices', zone: 'payments', args: ['42'] },
      ]),
      {
        backlit: packageJson.version,
        type: 'refresh',
        status: 200,
        zones: [
          { resource: 'invoices', zone: 'totals' },
          { resource: 'invoices', zone: 'payments', args: ['42'] },
        ],
      }
    )
  })

  test('build refresh, notFound, error and validationError responses', ({ assert }) => {
    const custom = new ResponseBuilder('9.9.9')

    assert.deepEqual(custom.refresh(), { backlit: '9.9.9', type: 'refresh', status: 200 })
    assert.deepEqual(custom.refreshCurrentZone(), {
      backlit: '9.9.9',
      type: 'refresh',
      status: 200,
      scope: 'zone',
    })
    assert.deepEqual(custom.notFound(), {
      backlit: '9.9.9',
      type: 'error',
      status: 404,
      message: 'Not found',
    })
    assert.deepEqual(custom.error('Already paid', 409), {
      backlit: '9.9.9',
      type: 'error',
      status: 409,
      message: 'Already paid',
    })
    assert.deepEqual(custom.validationError({ email: ['Invalid email'] }), {
      backlit: '9.9.9',
      type: 'error',
      status: 422,
      fields: { email: ['Invalid email'] },
    })
    assert.deepEqual(custom.validationError({ email: ['Invalid email'] }, 'Validation failed'), {
      backlit: '9.9.9',
      type: 'error',
      status: 422,
      message: 'Validation failed',
      fields: { email: ['Invalid email'] },
    })
  })

  test('identify valid and invalid BacklitResponse objects with isBacklitResponse', ({
    assert,
  }) => {
    assert.isTrue(responseBuilder.isBacklitResponse(responseBuilder.actionSuccess()))
    assert.isTrue(responseBuilder.isBacklitResponse(responseBuilder.refresh()))
    assert.isTrue(responseBuilder.isBacklitResponse(responseBuilder.redirectToUrl('/home')))
    assert.isTrue(responseBuilder.isBacklitResponse(responseBuilder.notFound()))
    assert.isFalse(responseBuilder.isBacklitResponse(undefined))
    assert.isFalse(responseBuilder.isBacklitResponse(null))
    assert.isFalse(responseBuilder.isBacklitResponse([]))
    assert.isFalse(
      responseBuilder.isBacklitResponse({ backlit: '0.4.0', type: 'unknown', status: 200 })
    )
    assert.isFalse(responseBuilder.isBacklitResponse({ backlit: '0.4.0', type: 'success' }))
  })
})
