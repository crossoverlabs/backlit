/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { RefField } from '@backlit/contract'

import { ORG_TARGET, ORG_TARGET_NODE } from '../helpers.ts'
import { TO_NODE } from '../../src/symbols.ts'
import { fields, type RefFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | ref | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .ref('org', ORG_TARGET)
      .useLabel('Organisation')
      .useCardinality('one')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'ref',
      key: 'org',
      label: 'Organisation',
      target: ORG_TARGET_NODE,
      cardinality: 'one',
    })
  })

  test('carry the target with only the required arguments', ({ assert }) => {
    assert.deepEqual(fields.ref('org', ORG_TARGET)[TO_NODE](), {
      kind: 'ref',
      key: 'org',
      label: '',
      target: ORG_TARGET_NODE,
    })
  })

  test('omit the cardinality when it was never set', ({ assert }) => {
    assert.notProperty(fields.ref('org', ORG_TARGET)[TO_NODE](), 'cardinality')
  })
})

test.group('Field | ref | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.ref('org', ORG_TARGET)).toEqualTypeOf<RefFieldBuilder<'org'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.ref('org', ORG_TARGET)[TO_NODE]()).toExtend<RefField>()
  })

  test('reject a cardinality outside the allowed union', () => {
    // @ts-expect-error 'several' is not a Cardinality
    fields.ref('org', ORG_TARGET).useCardinality('several')
  })
})

test.group('Field | ref | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.ref('org', ORG_TARGET).useLabel('Organisation').useCardinality('many')

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('give the clone its own relation target', ({ assert }) => {
    const target = { ...ORG_TARGET }
    const source = fields.ref('org', target)
    const clone = source.clone()

    // The source holds the object it was given; the clone copied it, so this
    // reaches one and not the other.
    target.displayKey = 'slug'

    assert.equal(source[TO_NODE]().target.displayKey, 'slug')
    assert.equal(clone[TO_NODE]().target.displayKey, 'name')
  })
})
