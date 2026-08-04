/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BooleanField } from '@backlit/contract'

import { TO_NODE } from '../../src/symbols.ts'
import { fields, type BooleanFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | boolean | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .boolean('verified')
      .useLabel('Verified')
      .useDisplayHint('badge')
      .useInputHint('toggle')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'boolean',
      name: 'verified',
      label: 'Verified',
      displayHint: 'badge',
      inputHint: 'toggle',
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.boolean('active')[TO_NODE](), {
      kind: 'boolean',
      name: 'active',
      label: '',
    })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.boolean('active').useLabel('Active')[TO_NODE]()

    assert.notProperty(node, 'displayHint')
    assert.notProperty(node, 'inputHint')
  })
})

test.group('Field | boolean | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('active')).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('active')[TO_NODE]()).toExtend<BooleanField>()
  })

  test('reject a display hint outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a boolean displayHint
    fields.boolean('active').useDisplayHint('bogus')
  })
})

test.group('Field | boolean | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.boolean('verified').useLabel('Verified').useDisplayHint('check')

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the clone from the source', ({ assert }) => {
    const source = fields.boolean('verified').useDisplayHint('check')
    const clone = source.clone().useDisplayHint('badge')

    assert.equal(source[TO_NODE]().displayHint, 'check')
    assert.equal(clone[TO_NODE]().displayHint, 'badge')
  })
})
