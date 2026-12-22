/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { RuntimeException } from '@poppinss/exception'
import { test } from '@japa/runner'

import { ZonesReference } from '../src/main.ts'

test.group('ZonesReference | tracking', () => {
  test('start with an empty frozen zone chain', ({ assert }) => {
    const reference = new ZonesReference()

    assert.isFalse(reference.has('invoices', 'totals'))
    assert.deepEqual(reference.toArray(), [])
    assert.isTrue(Object.isFrozen(reference.toArray()))
  })

  test('track zones in order and report membership with has', ({ assert }) => {
    const reference = new ZonesReference()

    reference.track('invoices', 'summary')
    reference.track('invoices', 'totals')

    assert.isTrue(reference.has('invoices', 'summary'))
    assert.isTrue(reference.has('invoices', 'totals'))
    assert.isFalse(reference.has('invoices', 'breakdown'))
    assert.deepEqual(reference.toArray(), ['invoices.summary', 'invoices.totals'])
    assert.isTrue(Object.isFrozen(reference.toArray()))
  })

  test('distinguish zones with the same name under different resources', ({ assert }) => {
    const reference = new ZonesReference()

    reference.track('invoices', 'summary')

    assert.isFalse(reference.has('orders', 'summary'))
    reference.track('orders', 'summary')
    assert.deepEqual(reference.toArray(), ['invoices.summary', 'orders.summary'])
  })
})

test.group('ZonesReference | cycle detection', () => {
  test('allow assertNotCircular when the zone is not tracked', ({ assert }) => {
    const reference = new ZonesReference()
    reference.track('invoices', 'summary')

    assert.doesNotThrow(() => {
      reference.assertNotCircular('invoices', 'totals')
    })
  })

  test('throw RuntimeException from assertNotCircular when the zone is already tracked', ({
    assert,
  }) => {
    const reference = new ZonesReference()
    reference.track('invoices', 'totals')

    assert.throws(
      () => reference.assertNotCircular('invoices', 'totals'),
      RuntimeException,
      'Circular zone embed detected for "invoices.totals" (invoices.totals -> invoices.totals). Remove the cycle between embedded zones'
    )
  })

  test('throw RuntimeException from track on a direct cycle without duplicating the entry', ({
    assert,
  }) => {
    const reference = new ZonesReference()
    reference.track('invoices', 'totals')

    assert.throws(
      () => reference.track('invoices', 'totals'),
      RuntimeException,
      'Circular zone embed detected for "invoices.totals" (invoices.totals -> invoices.totals). Remove the cycle between embedded zones'
    )
    assert.deepEqual(reference.toArray(), ['invoices.totals'])
  })

  test('throw RuntimeException from track on an indirect multi-level cycle with the full chain', ({
    assert,
  }) => {
    const reference = new ZonesReference()
    reference.track('invoices', 'a')
    reference.track('invoices', 'b')

    assert.throws(
      () => reference.track('invoices', 'a'),
      RuntimeException,
      'Circular zone embed detected for "invoices.a" (invoices.a -> invoices.b -> invoices.a). Remove the cycle between embedded zones'
    )
  })
})

test.group('ZonesReference | clone', () => {
  test('clone tracked zones into an independent ZonesReference instance', ({ assert }) => {
    const original = new ZonesReference()
    original.track('invoices', 'summary')
    original.track('invoices', 'totals')

    const copy = original.clone()

    assert.notStrictEqual(copy, original)
    assert.deepEqual(copy.toArray(), ['invoices.summary', 'invoices.totals'])
    assert.isTrue(copy.has('invoices', 'summary'))
    assert.isTrue(copy.has('invoices', 'totals'))
  })

  test('keep parent and sibling clones isolated when branches track additional zones', ({
    assert,
  }) => {
    const parent = new ZonesReference()
    parent.track('invoices', 'summary')

    const branchA = parent.clone()
    const branchB = parent.clone()
    branchA.track('invoices', 'branchA')
    branchA.track('invoices', 'leaf')
    branchB.track('invoices', 'branchB')
    branchB.track('invoices', 'leaf')

    assert.deepEqual(parent.toArray(), ['invoices.summary'])
    assert.deepEqual(branchA.toArray(), ['invoices.summary', 'invoices.branchA', 'invoices.leaf'])
    assert.deepEqual(branchB.toArray(), ['invoices.summary', 'invoices.branchB', 'invoices.leaf'])
  })
})
