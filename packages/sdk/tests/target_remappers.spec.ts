/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { LinkTarget, LookupTarget } from '@backlit/contract'

import { remapLinkTarget, remapLookupTarget } from '../src/target_remappers/main.ts'

const LINK: LinkTarget = {
  kind: 'link',
  resource: 'orders',
  view: 'detail',
  argsKeys: ['shop', 'id'],
}

const LOOKUP: LookupTarget = {
  kind: 'lookup',
  resource: 'customers',
  name: 'picker',
  display: ['name'],
  pick: 'id',
}

test.group('Target remapper | link', () => {
  test('project only the keys the target needs', ({ assert }) => {
    const result = remapLinkTarget(LINK, { shop: 'acme', id: 42, name: 'Order 42' }, () => {})

    assert.deepEqual(result, { shop: 'acme', id: 42 })
  })

  test('preserve an empty argument for the renderer to judge', ({ assert }) => {
    const result = remapLinkTarget(LINK, { shop: 'acme', id: null }, () => {})

    assert.deepEqual(result, { shop: 'acme', id: null })
  })

  test('report and omit a target when one argument key is missing', ({ assert }) => {
    let reason: string | undefined
    const result = remapLinkTarget(LINK, { shop: 'acme' }, (reported) => {
      reason = reported
      return undefined
    })

    assert.isUndefined(result)
    assert.include(reason!, 'id')
  })
})

test.group('Target remapper | lookup', () => {
  test('pass a stored scalar through', ({ assert }) => {
    assert.equal(
      remapLookupTarget(LOOKUP, 'cus_1', 'name', () => {}),
      'cus_1'
    )
  })

  test('pass a selected-option pair through', ({ assert }) => {
    const option = { value: 'cus_1', label: 'Ada' }

    assert.strictEqual(
      remapLookupTarget(LOOKUP, option, 'name', () => {}),
      option
    )
  })

  test('project a fetched record to its stored value and label', ({ assert }) => {
    const result = remapLookupTarget(
      LOOKUP,
      { id: 'cus_1', name: 'Ada', email: 'ada@example.com' },
      'name',
      () => {}
    )

    assert.deepEqual(result, { value: 'cus_1', label: 'Ada' })
  })

  test('report a record missing the target pick', ({ assert }) => {
    let reason: string | undefined
    const result = remapLookupTarget(LOOKUP, { name: 'Ada' }, 'name', (reported) => {
      reason = reported
      return undefined
    })

    assert.isUndefined(result)
    assert.include(reason!, 'id')
  })
})
